from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Query, HTTPException, status
from backend.models.schemas import (
    UploadFilesResponse,
    IndexTextRequest,
    IndexTextResponse,
    CollectionStatsResponse,
    DocumentChunksResponse,
    DeleteDocumentResponse,
    ResetCollectionResponse,
    SuggestedQuestionsResponse,
)
from backend.dependencies import (
    get_embedding_model,
    get_collection,
    get_chroma_client,
    get_retriever,
    get_document_service,
    ServiceContainer,
)
from backend.services.document_service import DocumentService
from backend.services.hybrid_search import HybridRetriever
from backend.services.question_generator import QuestionGeneratorService
from backend.config import settings

router = APIRouter(prefix="/documents", tags=["Documents & Indexing"])

@router.post(
    "/upload",
    response_model=UploadFilesResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and index documents",
    description=(
        "Upload one or more documents (.pdf, .docx, .txt, .csv, .xlsx). "
        "The server extracts text, splits it into chunks, generates dense vector embeddings, "
        "upserts chunks into ChromaDB, and rebuilds the BM25 keyword index."
    ),
)
async def upload_documents(
    files: List[UploadFile] = File(
        ...,
        description="One or more files to index (.pdf, .docx, .txt, .csv, .xlsx)"
    ),
    chunk_size: int = Query(
        settings.DEFAULT_CHUNK_SIZE,
        ge=50,
        le=5000,
        description="Max character size per chunk"
    ),
    chunk_overlap: int = Query(
        settings.DEFAULT_CHUNK_OVERLAP,
        ge=0,
        le=1000,
        description="Character overlap between consecutive chunks"
    ),
    embedding_model=Depends(get_embedding_model),
    collection=Depends(get_collection),
    retriever: HybridRetriever = Depends(get_retriever),
    doc_service: DocumentService = Depends(get_document_service),
):
    if not files:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No files uploaded.")

    if chunk_overlap >= chunk_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="chunk_overlap must be smaller than chunk_size."
        )

    result = doc_service.index_files(
        files=files,
        embedding_model=embedding_model,
        collection=collection,
        retriever=retriever,
        chunk_size=chunk_size,
        overlap=chunk_overlap,
    )
    return result

@router.post(
    "/index-text",
    response_model=IndexTextResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Index raw text snippet directly",
    description="Allows indexing raw text directly without uploading a file, useful for manual entries or webhooks.",
)
def index_raw_text(
    payload: IndexTextRequest,
    embedding_model=Depends(get_embedding_model),
    collection=Depends(get_collection),
    retriever: HybridRetriever = Depends(get_retriever),
    doc_service: DocumentService = Depends(get_document_service),
):
    try:
        result = doc_service.index_text(
            text=payload.text,
            source_name=payload.source_name,
            embedding_model=embedding_model,
            collection=collection,
            retriever=retriever,
            chunk_size=payload.chunk_size,
            overlap=payload.chunk_overlap,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to index text: {exc}")

@router.get(
    "",
    response_model=CollectionStatsResponse,
    summary="List all indexed documents & collection statistics",
    description="Returns a summary of all indexed source files, total chunk counts, and collection name.",
)
def list_indexed_documents(
    collection=Depends(get_collection),
    doc_service: DocumentService = Depends(get_document_service),
):
    try:
        return doc_service.list_documents(collection)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to list documents: {exc}")

@router.get(
    "/suggested-questions",
    response_model=SuggestedQuestionsResponse,
    summary="Get dynamically generated preset questions (up to 5)",
    description=(
        "Returns up to 5 suggested questions dynamically generated at document indexing time "
        "based on the indexed content. If a specific source is specified, returns questions for that document."
    ),
)
def get_suggested_questions(
    source: Optional[str] = Query(None, description="Optional document source name filter"),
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

@router.get(
    "/{source_name}",
    response_model=DocumentChunksResponse,
    summary="Get all chunks for a specific document source",
    description="Retrieve all chunks, their text, and chunk indices for a specific document filename.",
)
def get_document_chunks(
    source_name: str,
    collection=Depends(get_collection),
    doc_service: DocumentService = Depends(get_document_service),
):
    result = doc_service.get_document_chunks(source_name, collection)
    if result["total_chunks"] == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No chunks found for source '{source_name}'"
        )
    return result

@router.delete(
    "/{source_name}",
    response_model=DeleteDocumentResponse,
    summary="Delete a specific document from index",
    description="Removes all chunks associated with this file source from ChromaDB and rebuilds the BM25 index.",
)
def delete_document(
    source_name: str,
    collection=Depends(get_collection),
    retriever: HybridRetriever = Depends(get_retriever),
    doc_service: DocumentService = Depends(get_document_service),
):
    result = doc_service.delete_document(source_name, collection, retriever)
    if result["status"] == "not_found":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{source_name}' was not found in the index."
        )
    return result

@router.delete(
    "",
    response_model=ResetCollectionResponse,
    summary="Reset / clear entire vector collection and index",
    description="Deletes all indexed documents and chunks, clearing ChromaDB and the BM25 retriever.",
)
def reset_collection(
    collection=Depends(get_collection),
    chroma_client=Depends(get_chroma_client),
    retriever: HybridRetriever = Depends(get_retriever),
    doc_service: DocumentService = Depends(get_document_service),
):
    try:
        result = doc_service.reset_collection(collection, chroma_client, retriever)
        ServiceContainer.reset_collection_instance(result["new_collection"])
        return {
            "status": result["status"],
            "message": result["message"]
        }
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to reset collection: {exc}")

