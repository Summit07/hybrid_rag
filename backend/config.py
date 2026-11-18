import os
import sys
from pathlib import Path
from typing import List, Any
from dotenv import load_dotenv

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Load .env file from project root or backend folder
env_candidates = [
    PROJECT_ROOT / ".env",
    Path.cwd() / ".env",
    PROJECT_ROOT / "backend" / ".env",
]
for env_file in env_candidates:
    if env_file.is_file():
        load_dotenv(dotenv_path=env_file, override=False)

class Settings:
    # Project Paths
    BASE_DIR: Path = PROJECT_ROOT
    DEFAULT_CHROMA_PATH: str = str(PROJECT_ROOT / "chroma_db")

    # API Configuration
    API_TITLE: str = "Hybrid RAG API"
    API_VERSION: str = "1.2.0"
    API_DESCRIPTION: str = """
# Hybrid RAG & Fast Decision API

Welcome to the **Production Hybrid RAG & Fast Decision-Making API**!

This API couples enterprise-grade hybrid retrieval with **Jev Fast Decision Routing (TypeSafe AI System One)** and **Dual-Tier LLM Synthesis (Groq LPU Primary + OpenAI Fallback)**.

---

### Core Architecture Components:

1. **Jev Fast Decision Engine (TypeSafe AI System One)**:
   - **Stage 1 (Pre-Retrieval Routing)**: Evaluates query intent using Jev Choice and Noul primitives. Bypasses retrieval entirely for conversational chit-chat (saving ~1,200 tokens and 100% vector compute), or routes directly to BM25 keyword search for technical identifiers (e.g. `JWT_SECRET_KEY`) or semantic search for conceptual questions.
   - **Stage 2 (Post-Retrieval Gating)**: Evaluates answerability and relevance scores (0 to 2). Prunes low-utility chunks and fast-exits if evidence is missing, preventing hallucination and unnecessary LLM generation costs.

2. **Hybrid Search & Fusion**:
   - **BM25 Keyword Search**: Exact match search for technical terms, identifiers, and exact phrases.
   - **Dense Semantic Vector Search (ChromaDB)**: Meaning-based vector retrieval using Sentence Transformers (`all-MiniLM-L6-v2`).
   - **Reciprocal Rank Fusion (RRF)**: Merges sparse BM25 and dense semantic rankings using formula `score = 1 / (k + rank)`.

3. **Dual-Tier High-Availability Generative LLM**:
   - **Primary Provider (Groq LPU)**: Ultra-fast generation using `llama-3.3-70b-versatile` (or `mixtral-8x7b-32768`).
   - **Fallback Provider (OpenAI)**: Automatic failover to `gpt-4.1-mini` if Groq encounters rate limits, timeouts, or quota limits.
   - **Strict Grounding**: Synthesizes verified answers with verifiable `[Source N]` citations from retrieved context.

4. **Document Ingestion & Index Management**:
   - Ingest multi-format documents: `.pdf`, `.docx`, `.txt`, `.csv`, `.xlsx` or raw text snippets.
   - Configurable chunk size and overlap.
   - Collection statistics, chunk inspection, and document deletion.
"""

    # Server Configuration
    HOST: str = os.getenv("API_HOST", "0.0.0.0")
    PORT: int = int(os.getenv("API_PORT", "8000"))
    DEBUG: bool = os.getenv("DEBUG", "false").lower() in ("true", "1", "yes")
    CORS_ORIGINS: List[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "*").split(",")
        if origin.strip()
    ]

    # LLM Providers Configuration (Groq as Primary, OpenAI as Fallback)
    PRIMARY_LLM_PROVIDER: str = os.getenv("PRIMARY_LLM_PROVIDER", "groq").strip().lower()
    FALLBACK_LLM_PROVIDER: str = os.getenv("FALLBACK_LLM_PROVIDER", "openai").strip().lower()

    # Groq (Primary High-Speed LLM)
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "").strip()
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()

    # OpenAI (Fallback LLM)
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4.1-mini").strip()

    # Vector & Storage Configuration (Strictly anchored to project root outside backend folder)
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2").strip()
    
    # Always resolve CHROMA_PATH to the shared directory at project root (outside backend folder)
    _raw_chroma: str = os.getenv("CHROMA_PATH", "").strip()
    if not _raw_chroma or _raw_chroma in ("./chroma_db", "chroma_db", "./backend/chroma_db", "backend/chroma_db"):
        CHROMA_PATH: str = str((PROJECT_ROOT / "chroma_db").resolve())
    else:
        _p = Path(_raw_chroma)
        CHROMA_PATH: str = str((_p if _p.is_absolute() else (PROJECT_ROOT / _p)).resolve())

    CHROMA_COLLECTION: str = os.getenv("CHROMA_COLLECTION", "hybrid_rag_demo").strip()
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "vpro_hybrid_rag_secret_jwt_key_change_in_production_2026").strip()

    # RAG & Chunking Defaults
    DEFAULT_TOP_K: int = int(os.getenv("DEFAULT_TOP_K", "5"))
    DEFAULT_RRF_K: int = int(os.getenv("DEFAULT_RRF_K", "60"))
    DEFAULT_CHUNK_SIZE: int = int(os.getenv("DEFAULT_CHUNK_SIZE", "900"))
    DEFAULT_CHUNK_OVERLAP: int = int(os.getenv("DEFAULT_CHUNK_OVERLAP", "150"))

    # Supported File Extensions
    SUPPORTED_EXTENSIONS: List[str] = [".pdf", ".docx", ".txt", ".csv", ".xlsx"]

    # Jev Fast Decision Engine Configuration (TypeSafe AI System One)
    TYPESAFE_API_KEY: str = os.getenv("TYPESAFE_API_KEY", "").strip()
    TYPESAFE_BASE_URL: str = os.getenv("TYPESAFE_BASE_URL", "https://api.typesafe.ai").strip()
    ENABLE_JEV_DECISION: bool = os.getenv("ENABLE_JEV_DECISION", "true").lower() in ("true", "1", "yes")
    JEV_ANSWERABILITY_THRESHOLD: float = float(os.getenv("JEV_ANSWERABILITY_THRESHOLD", "0.45"))

settings = Settings()

def get_env(key: str, default: Any = None) -> Any:
    """
    Fetch an environment variable dynamically, ensuring .env is loaded.
    Usage:
        from backend.config import get_env
        api_key = get_env("OPENAI_API_KEY")
    """
    return os.getenv(key, default)

