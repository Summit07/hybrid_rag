from fastapi import APIRouter, Depends, HTTPException, status
from backend.models.schemas import (
    HybridSearchRequest,
    SemanticSearchRequest,
    BM25SearchRequest,
    SearchResponse,
)
from backend.dependencies import (
    get_embedding_model,
    get_collection,
    get_retriever,
)
from backend.services.hybrid_search import HybridRetriever

router = APIRouter(prefix="/search", tags=["Search & Retrieval"])

@router.post(
    "/hybrid",
    response_model=SearchResponse,
    summary="Hybrid Search (BM25 + Semantic + RRF)",
    description=(
        "Executes both dense semantic vector search (ChromaDB) and sparse keyword search (BM25), "
        "then merges and ranks results using Reciprocal Rank Fusion (RRF: `score = 1 / (k + rank)`). "
        "Returns balanced evidence with both semantic and keyword ranking details."
    ),
)
def hybrid_search(
    payload: HybridSearchRequest,
    embedding_model=Depends(get_embedding_model),
    collection=Depends(get_collection),
    retriever: HybridRetriever = Depends(get_retriever),
):
    try:
        results = retriever.search(
            query=payload.query,
            embedding_model=embedding_model,
            collection=collection,
            top_k=payload.top_k,
            rrf_k=payload.rrf_k,
        )
        return SearchResponse(
            query=payload.query,
            search_type="hybrid",
            total_results=len(results),
            results=results,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Hybrid search failed: {exc}"
        )

@router.post(
    "/semantic",
    response_model=SearchResponse,
    summary="Semantic Vector Search",
    description="Encodes the query using Sentence Transformers and retrieves nearest chunks using cosine similarity in ChromaDB.",
)
def semantic_search(
    payload: SemanticSearchRequest,
    embedding_model=Depends(get_embedding_model),
    collection=Depends(get_collection),
    retriever: HybridRetriever = Depends(get_retriever),
):
    try:
        results = retriever.search_semantic(
            query=payload.query,
            embedding_model=embedding_model,
            collection=collection,
            top_k=payload.top_k,
        )
        return SearchResponse(
            query=payload.query,
            search_type="semantic",
            total_results=len(results),
            results=results,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Semantic search failed: {exc}"
        )

@router.post(
    "/bm25",
    response_model=SearchResponse,
    summary="BM25 Keyword Search",
    description="Tokenizes query preserving technical identifiers (like JWT_SECRET_KEY) and scores corpus using BM25Okapi.",
)
def bm25_search(
    payload: BM25SearchRequest,
    retriever: HybridRetriever = Depends(get_retriever),
):
    try:
        results = retriever.search_bm25(
            query=payload.query,
            top_k=payload.top_k,
        )
        return SearchResponse(
            query=payload.query,
            search_type="bm25",
            total_results=len(results),
            results=results,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"BM25 search failed: {exc}"
        )

