"""
Hybrid search module implementing keyword search, vector search, and RRF fusion.
Re-exported from backend.services.hybrid_search for backward compatibility with app.py.
"""
from backend.services.hybrid_search import (
    tokenize,
    HybridRetriever,
)

__all__ = ["tokenize", "HybridRetriever"]
