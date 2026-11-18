from fastapi import APIRouter, Depends
from backend.config import settings
from backend.models.schemas import HealthResponse, ConfigResponse
from backend.dependencies import get_collection, get_retriever, ServiceContainer

router = APIRouter(tags=["System & Health"])

@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check API and vector store health",
    description="Returns operational status for ChromaDB, SentenceTransformer embedding engine, and configured LLM providers (Groq primary and OpenAI fallback).",
)
def health_check(
    collection=Depends(get_collection),
):
    chroma_ok = False
    total_chunks = 0
    try:
        total_chunks = collection.count()
        chroma_ok = True
    except Exception:
        chroma_ok = False

    embedding_loaded = ServiceContainer._embedding_model is not None
    openai_ok = bool(settings.OPENAI_API_KEY and settings.OPENAI_API_KEY != "your_openai_api_key_here")
    groq_ok = bool(settings.GROQ_API_KEY and settings.GROQ_API_KEY != "your_groq_api_key_here")

    return HealthResponse(
        status="ok" if chroma_ok else "degraded",
        chroma_connected=chroma_ok,
        embedding_model=settings.EMBEDDING_MODEL,
        embedding_model_loaded=embedding_loaded,
        total_indexed_chunks=total_chunks,
        openai_configured=openai_ok,
        groq_configured=groq_ok,
        primary_llm_provider=settings.PRIMARY_LLM_PROVIDER,
        fallback_llm_provider=settings.FALLBACK_LLM_PROVIDER,
    )

@router.get(
    "/config",
    response_model=ConfigResponse,
    summary="Get current server configuration",
    description="Returns active server configuration for primary (Groq) and fallback (OpenAI) LLM providers, ChromaDB persistence path, chunking parameters, Jev decision settings, and supported file extensions.",
)
def get_configuration():
    openai_ok = bool(settings.OPENAI_API_KEY and settings.OPENAI_API_KEY != "your_openai_api_key_here")
    groq_ok = bool(settings.GROQ_API_KEY and settings.GROQ_API_KEY != "your_groq_api_key_here")
    typesafe_ok = bool(settings.TYPESAFE_API_KEY and settings.TYPESAFE_API_KEY != "your_typesafe_api_key_here")
    return ConfigResponse(
        api_title=settings.API_TITLE,
        api_version=settings.API_VERSION,
        primary_llm_provider=settings.PRIMARY_LLM_PROVIDER,
        fallback_llm_provider=settings.FALLBACK_LLM_PROVIDER,
        groq_model=settings.GROQ_MODEL,
        groq_api_key_configured=groq_ok,
        openai_model=settings.OPENAI_MODEL,
        openai_api_key_configured=openai_ok,
        embedding_model=settings.EMBEDDING_MODEL,
        chroma_path=settings.CHROMA_PATH,
        chroma_collection=settings.CHROMA_COLLECTION,
        supported_file_types=settings.SUPPORTED_EXTENSIONS,
        default_top_k=settings.DEFAULT_TOP_K,
        default_rrf_k=settings.DEFAULT_RRF_K,
        default_chunk_size=settings.DEFAULT_CHUNK_SIZE,
        default_chunk_overlap=settings.DEFAULT_CHUNK_OVERLAP,
        jev_decision_enabled=settings.ENABLE_JEV_DECISION,
        typesafe_api_configured=typesafe_ok,
    )

