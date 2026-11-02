from collections import defaultdict
import re
from typing import List, Dict, Any, Optional

try:
    from rank_bm25 import BM25Okapi
except ImportError:
    BM25Okapi = None

def tokenize(text: str) -> List[str]:
    """
    Tokenize text preserving underscores and hyphens in identifiers (e.g. JWT_SECRET_KEY).
    """
    return re.findall(r"[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*", text.lower())

class HybridRetriever:
    def __init__(self, rrf_k: int = 60):
        self.rrf_k = rrf_k
        self.ids: List[str] = []
        self.documents: List[str] = []
        self.metadatas: List[Dict[str, Any]] = []
        self.bm25: Optional[BM25Okapi] = None

    def rebuild_from_chroma(self, collection):
        """
        Refresh documents and BM25 index from current ChromaDB collection state.
        """
        data = collection.get(include=["documents", "metadatas"])
        self.ids = data.get("ids", []) or []
        self.documents = data.get("documents", []) or []
        self.metadatas = data.get("metadatas", []) or []
        tokenized = [tokenize(doc) for doc in self.documents]
        self.bm25 = BM25Okapi(tokenized) if tokenized and any(tokenized) else None

    def search_semantic(
        self, query: str, embedding_model, collection, top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Perform dense vector search in ChromaDB using embedding similarity (cosine).
        """
        if not query.strip():
            return []
        
        count = collection.count()
        if count == 0:
            return []
        
        n_results = min(top_k, count)
        vector = embedding_model.encode([query], normalize_embeddings=True).tolist()[0]
        found = collection.query(
            query_embeddings=[vector],
            n_results=n_results,
            include=["documents", "metadatas", "distances"],
        )

        results = []
        ids = found.get("ids", [[]])[0]
        docs = found.get("documents", [[]])[0]
        metas = found.get("metadatas", [[]])[0]
        distances = found.get("distances", [[]])[0]

        for rank, (doc_id, doc, meta, dist) in enumerate(zip(ids, docs, metas, distances), 1):
            metadata = meta or {}
            # Cosine similarity roughly (1 - distance) when normalized
            similarity = round(1.0 - dist, 4) if dist is not None else None
            results.append({
                "id": doc_id,
                "text": doc,
                "source": metadata.get("source", "Unknown source"),
                "chunk": metadata.get("chunk", "?"),
                "semantic_rank": rank,
                "distance": round(dist, 5) if dist is not None else None,
                "similarity_score": similarity,
                "bm25_rank": None,
                "rrf_score": None,
            })
        return results

    def search_bm25(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Perform keyword search using BM25Okapi.
        """
        if not self.documents or not query.strip() or self.bm25 is None:
            return []

        tokens = tokenize(query)
        if not tokens:
            return []

        scores = self.bm25.get_scores(tokens)
        order = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)

        results = []
        rank = 1
        for idx in order:
            if scores[idx] <= 0:
                continue
            doc_id = self.ids[idx]
            meta = self.metadatas[idx] if idx < len(self.metadatas) else {}
            results.append({
                "id": doc_id,
                "text": self.documents[idx],
                "source": meta.get("source", "Unknown source"),
                "chunk": meta.get("chunk", "?"),
                "bm25_score": round(float(scores[idx]), 4),
                "bm25_rank": rank,
                "semantic_rank": None,
                "rrf_score": None,
            })
            rank += 1
            if len(results) >= top_k:
                break
        return results

    def search(
        self,
        query: str,
        embedding_model,
        collection,
        top_k: int = 5,
        rrf_k: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Perform Hybrid Search by fusing BM25 keyword search with ChromaDB dense vector search
        using Reciprocal Rank Fusion (RRF).
        """
        if not self.documents or not query.strip():
            return []

        k_const = rrf_k if rrf_k is not None else self.rrf_k
        candidate_count = min(max(top_k * 3, 10), len(self.documents))

        # 1. Semantic Search
        vector = embedding_model.encode([query], normalize_embeddings=True).tolist()[0]
        found = collection.query(
            query_embeddings=[vector],
            n_results=candidate_count,
            include=["documents", "metadatas", "distances"],
        )
        semantic_ranks, payloads = {}, {}
        ids = found.get("ids", [[]])[0]
        docs = found.get("documents", [[]])[0]
        metas = found.get("metadatas", [[]])[0]
        for rank, (doc_id, doc, meta) in enumerate(zip(ids, docs, metas), 1):
            semantic_ranks[doc_id] = rank
            payloads[doc_id] = {"text": doc, "metadata": meta or {}}

        # 2. BM25 Search
        bm25_ranks = {}
        if self.bm25:
            tokens = tokenize(query)
            if tokens:
                scores = self.bm25.get_scores(tokens)
                order = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)
                for rank, idx in enumerate(order[:candidate_count], 1):
                    if scores[idx] <= 0:
                        continue
                    doc_id = self.ids[idx]
                    bm25_ranks[doc_id] = rank
                    payloads.setdefault(
                        doc_id,
                        {
                            "text": self.documents[idx],
                            "metadata": self.metadatas[idx] if idx < len(self.metadatas) else {},
                        },
                    )

        # 3. Reciprocal Rank Fusion (RRF)
        fused = defaultdict(float)
        for doc_id, rank in semantic_ranks.items():
            fused[doc_id] += 1 / (k_const + rank)
        for doc_id, rank in bm25_ranks.items():
            fused[doc_id] += 1 / (k_const + rank)

        # 4. Construct sorted results
        results = []
        for doc_id in sorted(fused, key=fused.get, reverse=True)[:top_k]:
            item = payloads[doc_id]
            meta = item["metadata"]
            results.append({
                "id": doc_id,
                "text": item["text"],
                "source": meta.get("source", "Unknown source"),
                "chunk": meta.get("chunk", "?"),
                "rrf_score": round(fused[doc_id], 6),
                "semantic_rank": semantic_ranks.get(doc_id, "—"),
                "bm25_rank": bm25_ranks.get(doc_id, "—"),
            })
        return results
