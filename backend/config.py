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
    API_VERSION: str = "1.0.0"
    API_DESCRIPTION: str = """
# Hybrid RAG API

Welcome to the **Hybrid RAG Assistant API**!

This API integrates:
- **BM25 Keyword Search**: Exact match search for technical terms (e.g., `JWT_SECRET_KEY`, identifiers, codes).
- **Dense Semantic Vector Search (ChromaDB)**: Meaning-based vector retrieval using Sentence Transformers (`all-MiniLM-L6-v2`).
- **Reciprocal Rank Fusion (RRF)**: Merges sparse BM25 and dense semantic rankings to produce balanced top-k evidence.
- **OpenAI LLM Generation**: Synthesizes verified answers with verifiable `[Source N]` citations from retrieved context.

---

### Key Capabilities:
- 📄 **Document Indexing**: Upload and index `.pdf`, `.docx`, `.txt`, `.csv`, `.xlsx` files or raw text.
- 🔍 **Multi-Mode Search**: Test BM25 keyword search, semantic vector search, or hybrid RRF search independently.
- 🤖 **RAG Q&A**: Ask natural language questions and receive cited answers with retrieved evidence.
- 📊 **Index Management**: Inspect indexed chunks, view document sources, and reset/delete collections.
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

    # Model & Storage Configuration
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4.1-mini").strip()
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2").strip()
    CHROMA_PATH: str = os.getenv("CHROMA_PATH", DEFAULT_CHROMA_PATH).strip()
    CHROMA_COLLECTION: str = os.getenv("CHROMA_COLLECTION", "hybrid_rag_demo").strip()
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "hybrid_rag_secret_jwt_key_change_in_production_2026").strip()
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

