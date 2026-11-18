// API Client for FastAPI Hybrid RAG Backend

export const getApiBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    const savedUrl = localStorage.getItem("rag_backend_url");
    if (savedUrl) return savedUrl.replace(/\/+$/, "");
  }
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");
};

export const setApiBaseUrl = (url: string): void => {
  if (typeof window !== "undefined") {
    localStorage.setItem("rag_backend_url", url.replace(/\/+$/, ""));
  }
};

export interface HealthResponse {
  status: string;
  chroma_connected: boolean;
  embedding_model: string;
  embedding_model_loaded: boolean;
  total_indexed_chunks: number;
  openai_configured: boolean;
  groq_configured?: boolean;
  primary_llm_provider?: string;
  fallback_llm_provider?: string;
}

export interface ConfigResponse {
  api_title: string;
  api_version: string;
  primary_llm_provider?: string;
  fallback_llm_provider?: string;
  groq_model?: string;
  groq_api_key_configured?: boolean;
  openai_model: string;
  openai_api_key_configured: boolean;
  embedding_model: string;
  chroma_path: string;
  chroma_collection: string;
  supported_file_types: string[];
  default_top_k: number;
  default_rrf_k: number;
  default_chunk_size: number;
  default_chunk_overlap: number;
  jev_decision_enabled?: boolean;
  typesafe_api_configured?: boolean;
}

export interface SearchResultItem {
  id: string;
  text: string;
  source: string;
  chunk: number | string;
  rrf_score?: number | null;
  semantic_rank?: number | string | null;
  bm25_rank?: number | string | null;
  similarity_score?: number | null;
  distance?: number | null;
  bm25_score?: number | null;
}

export interface SearchResponse {
  query: string;
  search_type: string;
  total_results: number;
  results: SearchResultItem[];
}

export interface JevPreRetrievalDecision {
  needs_retrieval: boolean;
  retrieval_probability: number;
  strategy: string;
  confidence: number;
  reasoning: string;
  fast_response?: string | null;
  latency_ms: number;
  engine: string;
}

export interface JevPostRetrievalDecision {
  is_answerable: boolean;
  answerability_probability: number;
  relevance_score: number;
  relevance_legend: string;
  pruned_chunks_count: number;
  estimated_tokens_saved: number;
  should_proceed_to_llm: boolean;
  fast_rejection_answer?: string | null;
  latency_ms: number;
  engine: string;
}

export interface JevPipelineDecision {
  pre_retrieval: JevPreRetrievalDecision;
  post_retrieval?: JevPostRetrievalDecision | null;
  total_decision_latency_ms: number;
  total_tokens_saved: number;
  decision_mode: string;
}

export interface RAGResponse {
  question: string;
  answer: string;
  evidence: SearchResultItem[];
  sources: string[];
  model_used: string;
  context_used: string;
  jev_decision?: JevPipelineDecision | null;
}

export interface FileIndexingStatus {
  filename: string;
  chunks_count: number;
  status: string;
  message: string;
}

export interface UploadFilesResponse {
  status: string;
  total_files: number;
  total_chunks_indexed: number;
  files: FileIndexingStatus[];
  errors: string[];
  suggested_questions?: string[];
}

export interface SuggestedQuestionsResponse {
  questions: string[];
  total: number;
  source: string;
}

export interface DocumentSummary {
  source: string;
  chunk_count: number;
}

export interface CollectionStatsResponse {
  collection_name: string;
  total_chunks: number;
  unique_sources_count: number;
  documents: DocumentSummary[];
  sources: string[];
}

export interface DocumentChunkDetail {
  id: string;
  chunk_number?: number;
  source: string;
  text: string;
}

export interface DocumentChunksResponse {
  source: string;
  total_chunks: number;
  chunks: DocumentChunkDetail[];
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorMsg = `HTTP Error ${res.status}: ${res.statusText}`;
    try {
      const errJson = await res.json();
      if (errJson.detail) {
        errorMsg = typeof errJson.detail === "string" ? errJson.detail : JSON.stringify(errJson.detail);
      }
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }
  return res.json();
}

export const api = {
  // Health & Config
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/health`, { cache: "no-store" });
    return handleResponse<HealthResponse>(res);
  },

  async getConfig(): Promise<ConfigResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/config`, { cache: "no-store" });
    return handleResponse<ConfigResponse>(res);
  },

  // Search
  async hybridSearch(query: string, topK = 5, rrfK = 60): Promise<SearchResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/search/hybrid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, top_k: topK, rrf_k: rrfK }),
    });
    return handleResponse<SearchResponse>(res);
  },

  async semanticSearch(query: string, topK = 5): Promise<SearchResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/search/semantic`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, top_k: topK }),
    });
    return handleResponse<SearchResponse>(res);
  },

  async bm25Search(query: string, topK = 5): Promise<SearchResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/search/bm25`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, top_k: topK }),
    });
    return handleResponse<SearchResponse>(res);
  },

  // RAG Question Answering
  async askQuestion(params: {
    question: string;
    topK?: number;
    rrfK?: number;
    searchType?: "auto" | "hybrid" | "semantic" | "bm25";
    enableJev?: boolean;
    temperature?: number;
    model?: string;
    llmProvider?: "auto" | "groq" | "openai";
    systemPrompt?: string;
  }): Promise<RAGResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/rag/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: params.question,
        top_k: params.topK ?? 5,
        rrf_k: params.rrfK ?? 60,
        search_type: params.searchType ?? "auto",
        enable_jev: params.enableJev ?? true,
        temperature: params.temperature ?? 0.2,
        model: params.model || undefined,
        llm_provider: params.llmProvider || undefined,
        system_prompt: params.systemPrompt || undefined,
      }),
    });
    return handleResponse<RAGResponse>(res);
  },

  async evaluateJev(question: string): Promise<{ question: string; decision: JevPipelineDecision }> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/rag/decide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    return handleResponse(res);
  },

  async getSuggestedQuestions(source?: string): Promise<SuggestedQuestionsResponse> {
    const url = new URL(`${getApiBaseUrl()}/api/v1/documents/suggested-questions`);
    if (source) url.searchParams.append("source", source);
    const res = await fetch(url.toString(), { cache: "no-store" });
    return handleResponse<SuggestedQuestionsResponse>(res);
  },

  // Document Management
  async uploadFiles(
    files: File[],
    chunkSize = 900,
    chunkOverlap = 150
  ): Promise<UploadFilesResponse> {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const url = new URL(`${getApiBaseUrl()}/api/v1/documents/upload`);
    url.searchParams.append("chunk_size", chunkSize.toString());
    url.searchParams.append("chunk_overlap", chunkOverlap.toString());

    const res = await fetch(url.toString(), {
      method: "POST",
      body: formData,
    });
    return handleResponse<UploadFilesResponse>(res);
  },

  async indexText(params: {
    text: string;
    sourceName: string;
    chunkSize?: number;
    chunkOverlap?: number;
  }): Promise<{ status: string; source: string; chunks_indexed: number; message: string }> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/documents/index-text`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: params.text,
        source_name: params.sourceName,
        chunk_size: params.chunkSize ?? 900,
        chunk_overlap: params.chunkOverlap ?? 150,
      }),
    });
    return handleResponse(res);
  },

  async listDocuments(): Promise<CollectionStatsResponse> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/documents`, { cache: "no-store" });
    return handleResponse<CollectionStatsResponse>(res);
  },

  async getDocumentChunks(sourceName: string): Promise<DocumentChunksResponse> {
    const encoded = encodeURIComponent(sourceName);
    const res = await fetch(`${getApiBaseUrl()}/api/v1/documents/${encoded}`, { cache: "no-store" });
    return handleResponse<DocumentChunksResponse>(res);
  },

  async deleteDocument(sourceName: string): Promise<{ status: string; message: string }> {
    const encoded = encodeURIComponent(sourceName);
    const res = await fetch(`${getApiBaseUrl()}/api/v1/documents/${encoded}`, {
      method: "DELETE",
    });
    return handleResponse(res);
  },

  async resetCollection(): Promise<{ status: string; message: string }> {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/documents`, {
      method: "DELETE",
    });
    return handleResponse(res);
  },
};
