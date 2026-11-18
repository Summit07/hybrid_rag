from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from backend.models.schemas import (
    RAGRequest,
    RAGResponse,
    JevDecisionRequest,
    JevDecisionResponse,
    JevPipelineDecisionSchema,
    SuggestedQuestionsResponse,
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
from backend.services.question_generator import QuestionGeneratorService

router = APIRouter(prefix="/rag", tags=["RAG & Question Answering"])

@router.post(
    "/ask",
    response_model=RAGResponse,
    summary="End-to-End RAG Q&A with Jev Decision Routing & Groq/OpenAI LLM Synthesis",
    description="""
Executes the full intelligent Hybrid RAG pipeline with **Jev Fast Decision-Making** and **Dual-Tier LLM Synthesis**:

1. **Jev Pre-Retrieval Routing (Choice & Noul)**:
   - Evaluates query intent in < 1ms.
   - **Bypass**: Conversational queries / greetings immediately return a fast friendly response, saving ~1,200 prompt tokens and ~2 seconds of LLM latency.
   - **Keyword Route**: Questions with exact identifiers (e.g. `JWT_SECRET_KEY`) route to BM25 keyword search.
   - **Semantic Route**: Conceptual queries route directly to dense embeddings in ChromaDB.
   - **Hybrid Route**: Domain questions use balanced Reciprocal Rank Fusion.

2. **Targeted Evidence Retrieval**:
   - Gathers top-k chunks from ChromaDB and BM25 index.

3. **Jev Post-Retrieval Gating (Score & Noul)**:
   - Assesses context answerability and relevance score (0 = irrelevant, 1 = partial, 2 = high).
   - **Fast-Exit**: If context lacks required facts, aborts LLM synthesis to prevent hallucination and save tokens.
   - **Pruning**: Strips low-utility chunks, keeping only high-signal evidence for the prompt context.

4. **Dual-Tier High-Availability Generative LLM**:
   - **Primary**: **Groq LPU** (`llama-3.3-70b-versatile`) for ultra-low latency generation.
   - **Fallback**: **OpenAI** (`gpt-4.1-mini`) with automatic failover if Groq is rate-limited, unreachable, or unconfigured.
   - Grounded strictly in retrieved chunks with `[Source N]` citations.
""",
    responses={
        200: {"description": "Grounded answer synthesized with source citations and Jev decision metadata."},
        400: {"description": "Validation error (e.g. empty question)."},
        500: {"description": "Pipeline execution or retrieval failure."},
    },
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
            llm_provider=payload.llm_provider,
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
    tags=["Jev Fast Decision Engine", "RAG & Question Answering"],
    summary="Evaluate query with Jev fast decision model (TypeSafe AI System One)",
    description="""
Executes fast Jev decision primitives (**TypeSafe AI System One**) without calling ChromaDB or the generative LLM:
- **Jev Choice**: Classifies optimal retrieval strategy (`hybrid`, `keyword`, `semantic`, or `bypass`).
- **Jev Noul**: Computes calibrated probability that query requires document retrieval.
- **Latency**: Sub-millisecond local execution (< 1ms).
- **Token Savings**: Identifies queries that can bypass retrieval and LLM synthesis entirely (~1,200 tokens saved).
""",
    responses={
        200: {"description": "Jev pre-retrieval routing decision with strategy, confidence, and latency."},
        500: {"description": "Decision model evaluation error."},
    },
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

@router.get(
    "/suggested-questions",
    response_model=SuggestedQuestionsResponse,
    summary="Get dynamically generated preset questions (up to 5)",
    description=(
        "Returns up to 5 suggested questions dynamically created at document indexing time "
        "based on the indexed document content. Automatically refreshes as documents are uploaded."
    ),
)
def get_suggested_rag_questions(
    source: Optional[str] = Query(None, description="Optional document source filter"),
    collection=Depends(get_collection),
):
    questions = QuestionGeneratorService.get_questions(
        source_name=source, limit=5, collection=collection
    )
    return SuggestedQuestionsResponse(
        questions=questions,
        total=len(questions),
        source=source or "all",
    )
