"""
Ingestion module for loading documents and creating chunks.
Re-exported from backend.services.ingestion for backward compatibility with app.py.
"""
from backend.services.ingestion import (
    load_file,
    chunk_text,
    SUPPORTED_EXTENSIONS,
)

__all__ = ["load_file", "chunk_text", "SUPPORTED_EXTENSIONS"]
