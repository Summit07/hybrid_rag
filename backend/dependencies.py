import threading
from typing import Optional, Any

try:
    from sentence_transformers import SentenceTransformer
except ImportError:
    SentenceTransformer = None

try:
    import chromadb
except ImportError:
    chromadb = None

from backend.config import settings
from backend.services.hybrid_search import HybridRetriever
from backend.services.document_service import DocumentService
from backend.services.rag_service import RAGService

class ServiceContainer:
    _lock = threading.RLock()
    _embedding_model: Optional[Any] = None
    _chroma_client: Optional[Any] = None
    _collection: Optional[Any] = None
    _retriever: Optional[HybridRetriever] = None

    @classmethod
    def get_embedding_model(cls):
        if SentenceTransformer is None:
            raise RuntimeError(
                "sentence-transformers is not installed. Run: pip install -r requirements.txt"
            )
        if cls._embedding_model is None:
            with cls._lock:
                if cls._embedding_model is None:
                    try:
                        # Load from local cache instantly without network retry delay
                        cls._embedding_model = SentenceTransformer(
                            settings.EMBEDDING_MODEL, local_files_only=True
                        )
                    except Exception:
                        # Fallback to download if not yet cached
                        cls._embedding_model = SentenceTransformer(settings.EMBEDDING_MODEL)
        return cls._embedding_model

    @classmethod
    def get_chroma_client(cls):
        if chromadb is None:
            raise RuntimeError(
                "chromadb is not installed. Run: pip install -r requirements.txt"
            )
        if cls._chroma_client is None:
            with cls._lock:
                if cls._chroma_client is None:
                    try:
                        from chromadb.config import Settings as ChromaSettings
                        chroma_settings = ChromaSettings(anonymized_telemetry=False)
                        cls._chroma_client = chromadb.PersistentClient(
                            path=settings.CHROMA_PATH, settings=chroma_settings
                        )
                    except Exception:
                        cls._chroma_client = chromadb.PersistentClient(path=settings.CHROMA_PATH)
        return cls._chroma_client

    @classmethod
    def get_collection(cls):
        if cls._collection is None:
            with cls._lock:
                if cls._collection is None:
                    client = cls.get_chroma_client()
                    cls._collection = client.get_or_create_collection(
                        name=settings.CHROMA_COLLECTION,
                        metadata={"hnsw:space": "cosine"}
                    )
        return cls._collection

    @classmethod
    def reset_collection_instance(cls, new_collection):
        with cls._lock:
            cls._collection = new_collection

    @classmethod
    def get_retriever(cls) -> HybridRetriever:
        if cls._retriever is None:
            with cls._lock:
                if cls._retriever is None:
                    retriever = HybridRetriever(rrf_k=settings.DEFAULT_RRF_K)
                    collection = cls.get_collection()
                    retriever.rebuild_from_chroma(collection)
                    cls._retriever = retriever
        return cls._retriever

# Dependency providers for FastAPI routes
def get_embedding_model():
    return ServiceContainer.get_embedding_model()

def get_chroma_client():
    return ServiceContainer.get_chroma_client()

def get_collection():
    return ServiceContainer.get_collection()

def get_retriever() -> HybridRetriever:
    return ServiceContainer.get_retriever()

def get_document_service() -> DocumentService:
    return DocumentService()

def get_rag_service() -> RAGService:
    return RAGService()
