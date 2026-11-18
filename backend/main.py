import sys
from pathlib import Path

# Add project root directory to sys.path so 'backend' is always importable
# regardless of whether the server is started from root or inside the backend folder
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
import uvicorn

from backend.config import settings
from backend.api.router import api_v1_router
from backend.api.routes.health import router as root_health_router
from backend.dependencies import ServiceContainer

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("hybrid_rag_backend")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan events: initialize resources (Embedding Model, ChromaDB, BM25)
    on startup, and perform graceful cleanup on shutdown.
    """
    logger.info("Initializing Hybrid RAG services on startup...")
    try:
        # Pre-warm Chroma collection and retriever
        collection = ServiceContainer.get_collection()
        retriever = ServiceContainer.get_retriever()
        count = collection.count()
        logger.info(f"Connected to ChromaDB at '{settings.CHROMA_PATH}'. Collection '{settings.CHROMA_COLLECTION}' has {count} indexed chunks.")
        
        # Pre-load embedding model if available
        logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}...")
        ServiceContainer.get_embedding_model()
        logger.info("Embedding model loaded successfully.")
        logger.info("🚀 Hybrid RAG backend is ready! Access Swagger UI at http://localhost:8000/docs")
    except Exception as exc:
        logger.warning(f"Startup warmup encountered an issue (will retry lazily on request): {exc}")
    
    yield

    logger.info("Shutting down Hybrid RAG backend...")

# OpenAPI Tag Metadata for Swagger UI Organization
tags_metadata = [
    {
        "name": "System & Health",
        "description": "Health checks, vector store status, LLM credentials (Groq primary & OpenAI fallback), and active configuration.",
    },
    {
        "name": "Documents & Indexing",
        "description": (
            "Upload files (.pdf, .docx, .txt, .csv, .xlsx), index raw text snippets, "
            "inspect indexed chunks, and manage or reset the vector index."
        ),
    },
    {
        "name": "Search & Retrieval",
        "description": (
            "Execute and compare retrieval methods: BM25 keyword search, ChromaDB dense semantic vector search, "
            "and Reciprocal Rank Fusion (RRF) hybrid search."
        ),
    },
    {
        "name": "Jev Fast Decision Engine",
        "description": (
            "TypeSafe AI System One decision primitives: fast pre-retrieval routing (Choice & Noul) "
            "to bypass retrieval for greetings or select optimal search strategies in < 1ms, "
            "and post-retrieval passage gating (Score & Noul) to prune low-utility chunks."
        ),
    },
    {
        "name": "RAG & Question Answering",
        "description": (
            "End-to-end RAG question answering pipeline: Jev fast routing -> hybrid context retrieval -> "
            "Jev passage gating -> dual-tier generative LLM (Groq LPU primary with automatic OpenAI fallback)."
        ),
    },
]

app = FastAPI(
    title=settings.API_TITLE,
    version=settings.API_VERSION,
    description=settings.API_DESCRIPTION,
    openapi_tags=tags_metadata,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
      
    contact={
        "name": "Hybrid RAG Platform Engineering",
        "url": "http://localhost:8000/docs",
    },
    license_info={
        "name": "MIT License",
    },
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if settings.CORS_ORIGINS != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount root health check and versioned v1 router
app.include_router(root_health_router)
app.include_router(api_v1_router)

@app.get("/", include_in_schema=False)
def root():
    """
    Redirect root to Swagger documentation UI.
    """
    return RedirectResponse(url="/docs")

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True,
    )

