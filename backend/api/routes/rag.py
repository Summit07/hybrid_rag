from fastapi import APIRouter, Depends, HTTPException, status
from backend.models.schemas import RAGRequest, RAGResponse
from backend.dependencies import (
    get_embedding_model,
    get_collection,
    get_retriever,
    get_rag_service,
)
from backend.services.hybrid_search import HybridRetriever
from backend.services.rag_service import RAGService

router = APIRouter(prefix="/rag", tags=["RAG & Question Answering"])

@router.post(
    "/ask",
    response_model=RAGResponse,
    summary="Ask a question with Hybrid RAG & LLM synthesis",
    description=(
        "Retrieves relevant chunks using the chosen retrieval method ('hybrid', 'semantic', or 'bm25'), "
        "assembles evidence into an untrusted context block with `[Source N]` tags, "
        "and prompts OpenAI to generate a grounded, cited answer."
    ),
)
def ask_question(
    payload: RAGRequest,
    embedding_model=Depends(get_embedding_model),
    collection=Depends(get_collection),
    retriever: HybridRetriever = Depends(get_retriever),
    rag_service: RAGService = Depends(get_rag_service),
):
    try:
        result = rag_service.answer_question(
            question=payload.question,
            retriever=retriever,
            embedding_model=embedding_model,
            collection=collection,
            top_k=payload.top_k,
            rrf_k=payload.rrf_k,
            search_type=payload.search_type,
            model=payload.model,
            temperature=payload.temperature,
            system_prompt=payload.system_prompt,
        )
        return RAGResponse(
            question=result["question"],
            answer=result["answer"],
            evidence=result["evidence"],
            sources=result["sources"],
            model_used=result["model_used"],
            context_used=result["context_used"],
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc)
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"RAG processing failed: {exc}"
        )

