from typing import List, Dict, Any, Optional
from collections import Counter
from backend.services.ingestion import load_file, chunk_text
from backend.services.question_generator import QuestionGeneratorService

class DocumentService:
    @staticmethod
    def index_files(
        files: List[Any],  # UploadFile objects
        embedding_model,
        collection,
        retriever,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> Dict[str, Any]:
        """
        Extract text from uploaded files, chunk, embed, upsert to ChromaDB,
        and rebuild the retriever's BM25 index.
        """
        file_results = []
        total_chunks = 0
        errors = []
        all_suggested_questions: List[str] = []

        for uploaded in files:
            filename = getattr(uploaded, "filename", "unnamed")
            try:
                # Support both FastAPI UploadFile (has .read()) and stream/bytes
                if hasattr(uploaded, "file") and hasattr(uploaded.file, "read"):
                    content_bytes = uploaded.file.read()
                elif hasattr(uploaded, "read"):
                    res = uploaded.read()
                    content_bytes = res if isinstance(res, bytes) else res.encode("utf-8")
                else:
                    content_bytes = bytes(uploaded)

                text = load_file(filename, content_bytes)
                chunks = chunk_text(text, chunk_size=chunk_size, overlap=overlap)
                
                if not chunks:
                    errors.append(f"No readable text or chunks could be extracted from '{filename}'")
                    file_results.append({
                        "filename": filename,
                        "chunks_count": 0,
                        "status": "warning",
                        "message": "No readable text found"
                    })
                    continue

                ids = [f"{filename}::{i}" for i in range(len(chunks))]
                metadatas = [{"source": filename, "chunk": i + 1} for i in range(len(chunks))]
                vectors = embedding_model.encode(chunks, normalize_embeddings=True).tolist()

                collection.upsert(
                    ids=ids,
                    documents=chunks,
                    embeddings=vectors,
                    metadatas=metadatas
                )
                total_chunks += len(chunks)
                file_results.append({
                    "filename": filename,
                    "chunks_count": len(chunks),
                    "status": "success",
                    "message": f"Successfully indexed {len(chunks)} chunks"
                })

                # Dynamically generate up to 5 questions related to this indexed document
                doc_questions = QuestionGeneratorService.generate_questions_for_text(
                    text, filename, max_questions=5
                )
                QuestionGeneratorService.save_questions(filename, doc_questions)
                for q in doc_questions:
                    if q not in all_suggested_questions:
                        all_suggested_questions.append(q)
            except Exception as exc:
                err_msg = f"Failed to index '{filename}': {str(exc)}"
                errors.append(err_msg)
                file_results.append({
                    "filename": filename,
                    "chunks_count": 0,
                    "status": "error",
                    "message": str(exc)
                })

        # Rebuild BM25 index with updated collection contents
        retriever.rebuild_from_chroma(collection)

        return {
            "status": "completed" if not errors else "completed_with_errors",
            "total_files": len(files),
            "total_chunks_indexed": total_chunks,
            "files": file_results,
            "errors": errors,
            "suggested_questions": all_suggested_questions[:5],
        }

    @staticmethod
    def index_text(
        text: str,
        source_name: str,
        embedding_model,
        collection,
        retriever,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> Dict[str, Any]:
        """
        Directly chunk and index raw text string into ChromaDB.
        """
        clean_text = text.strip()
        if not clean_text:
            raise ValueError("Input text cannot be empty.")

        chunks = chunk_text(clean_text, chunk_size=chunk_size, overlap=overlap)
        if not chunks:
            raise ValueError("Could not create any chunks from the provided text.")

        ids = [f"{source_name}::{i}" for i in range(len(chunks))]
        metadatas = [{"source": source_name, "chunk": i + 1} for i in range(len(chunks))]
        vectors = embedding_model.encode(chunks, normalize_embeddings=True).tolist()

        collection.upsert(
            ids=ids,
            documents=chunks,
            embeddings=vectors,
            metadatas=metadatas
        )

        retriever.rebuild_from_chroma(collection)

        # Dynamically generate up to 5 questions related to this text
        suggested_questions = QuestionGeneratorService.generate_questions_for_text(
            clean_text, source_name, max_questions=5
        )
        QuestionGeneratorService.save_questions(source_name, suggested_questions)

        return {
            "status": "success",
            "source": source_name,
            "chunks_indexed": len(chunks),
            "message": f"Successfully indexed {len(chunks)} chunks for source '{source_name}'",
            "suggested_questions": suggested_questions[:5],
        }

    @staticmethod
    def list_documents(collection) -> Dict[str, Any]:
        """
        List all indexed documents, chunk counts, and collection statistics.
        """
        data = collection.get(include=["metadatas"])
        metadatas = data.get("metadatas", []) or []
        total_chunks = len(metadatas)

        sources = [m.get("source", "Unknown") for m in metadatas if isinstance(m, dict)]
        source_counts = dict(Counter(sources))

        documents_summary = [
            {"source": src, "chunk_count": count}
            for src, count in sorted(source_counts.items(), key=lambda x: x[0])
        ]

        return {
            "collection_name": collection.name,
            "total_chunks": total_chunks,
            "unique_sources_count": len(source_counts),
            "documents": documents_summary,
            "sources": list(source_counts.keys())
        }

    @staticmethod
    def get_document_chunks(source_name: str, collection) -> Dict[str, Any]:
        """
        Retrieve all chunks and metadata for a specific document source.
        """
        data = collection.get(
            where={"source": source_name},
            include=["documents", "metadatas"]
        )
        ids = data.get("ids", []) or []
        docs = data.get("documents", []) or []
        metas = data.get("metadatas", []) or []

        chunks = []
        for doc_id, doc, meta in zip(ids, docs, metas):
            chunks.append({
                "id": doc_id,
                "chunk_number": meta.get("chunk") if isinstance(meta, dict) else None,
                "source": source_name,
                "text": doc,
            })

        # Sort by chunk number
        chunks.sort(key=lambda c: c["chunk_number"] if isinstance(c["chunk_number"], int) else 0)

        return {
            "source": source_name,
            "total_chunks": len(chunks),
            "chunks": chunks
        }

    @staticmethod
    def delete_document(source_name: str, collection, retriever) -> Dict[str, Any]:
        """
        Delete all chunks belonging to a specific source from ChromaDB and rebuild retriever.
        """
        # Get count before deletion
        data = collection.get(where={"source": source_name})
        ids_to_delete = data.get("ids", []) or []

        if not ids_to_delete:
            return {
                "status": "not_found",
                "source": source_name,
                "chunks_deleted": 0,
                "message": f"No chunks found for source '{source_name}'"
            }

        collection.delete(ids=ids_to_delete)
        retriever.rebuild_from_chroma(collection)
        QuestionGeneratorService.remove_source(source_name)

        return {
            "status": "success",
            "source": source_name,
            "chunks_deleted": len(ids_to_delete),
            "message": f"Successfully deleted {len(ids_to_delete)} chunks from source '{source_name}'"
        }

    @staticmethod
    def reset_collection(collection, chroma_client, retriever) -> Dict[str, Any]:
        """
        Delete all items in the collection and clear the retriever index.
        """
        coll_name = collection.name
        chroma_client.delete_collection(name=coll_name)
        new_collection = chroma_client.get_or_create_collection(
            name=coll_name,
            metadata={"hnsw:space": "cosine"}
        )
        retriever.rebuild_from_chroma(new_collection)
        QuestionGeneratorService.clear_all()

        return {
            "status": "success",
            "message": f"Collection '{coll_name}' has been successfully reset. All documents and index cleared.",
            "new_collection": new_collection
        }

