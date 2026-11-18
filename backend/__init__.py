"""
Backend package for Hybrid RAG Assistant.
Provides document ingestion, semantic search, BM25 keyword search,
Reciprocal Rank Fusion (RRF), and LLM question answering with FastAPI & Swagger.
"""
import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

__version__ = "1.0.0"

from backend.config import settings, get_env

__all__ = ["settings", "get_env", "__version__"]

