from fastapi import APIRouter, Depends, HTTPException, status
from backend.models.schemas import (
    RAGRequest,
    RAGResponse,
    JevDecisionRequest,
    JevDecisionResponse,
    JevPipelineDecisionSchema,
)
from backend.dependencies import (
    get_embedding_model,
    get_collection,
    get_retriever,
    get_rag_service,
)
from backend.services.hybrid_search import HybridRetriever
from backend.services.rag_service import RAGService
from backend.services.jev_decision import JevDecisionService

router = APIRouter(prefix="/rag", tags=["RAG & Question Answering"])

@router.post(
    "/ask",
    response_model=RAGResponse,
    summary="Ask a question with Jev fast decision-making & LLM synthesis",
    description=(
        "Executes a fast Jev decision pipeline: "
        "1. Jev Pre-Retrieval (Choice & Noul): Routes query to 'hybrid', 'keyword', 'semantic', or 'bypass' (for chitchat). "
        "2. Retrieval: Gathers targeted evidence chunks. "
        "3. Jev Post-Retrieval (Score & Noul): Evaluates answerability and prunes low-utility chunks. Aborts early if unanswerable to save LLM tokens. "
        "4. Generative LLM: Synthesizes cited answer only if approved by Jev."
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
            enable_jev=payload.enable_jev,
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
            jev_decision=result.get("jev_decision"),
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

@router.post(
    "/decide",
    response_model=JevDecisionResponse,
    summary="Evaluate query with Jev fast decision model (TypeSafe AI System One)",
    description=(
        "Runs Jev decision primitives without calling the generative LLM. "
        "Returns routing strategy (Choice), retrieval necessity (Noul), and confidence metrics."
    ),
)
def evaluate_jev_decision(payload: JevDecisionRequest):
    try:
        pre_decision = JevDecisionService.decide_pre_retrieval(payload.question)
        decision_schema = JevPipelineDecisionSchema(
            pre_retrieval=pre_decision.model_dump(),
            post_retrieval=None,
            total_decision_latency_ms=pre_decision.latency_ms,
            total_tokens_saved=1200 if not pre_decision.needs_retrieval else 0,
            decision_mode=pre_decision.engine,
        )
        return JevDecisionResponse(
            question=payload.question,
            decision=decision_schema,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Jev decision evaluation failed: {exc}"
        )
