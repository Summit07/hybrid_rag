# Hybrid RAG with Jev Fast Decision Engine (FastAPI + Next.js)

A production-grade, full-stack application for **Hybrid Retrieval-Augmented Generation (Hybrid RAG)** accelerated by **Jev (TypeSafe AI System One decision model)**.

This system integrates:
1. **Jev Fast Decision Engine**: Sub-second pre-retrieval routing and post-retrieval passage gating using Jev's typed primitives (`Choice`, `Score`, `Noul`) to minimize token cost and eliminate unnecessary LLM latency.
2. **ChromaDB Semantic Vector Search**: Dense vector retrieval using Sentence Transformers (`all-MiniLM-L6-v2`).
3. **BM25 Keyword Search**: Exact-term keyword retrieval preserving underscores and technical identifiers (e.g. `JWT_SECRET_KEY`).
4. **Reciprocal Rank Fusion (RRF)**: Merges dense and sparse rankings to produce balanced top-k evidence.
5. **OpenAI LLM Synthesis**: Generates grounded answers with strict `[Source N]` citations only when validated by Jev.
6. **Modern Next.js Frontend**: Aesthetic dark/light mode interface built with Next.js 14, Tailwind CSS, Lucide icons, and `next-themes`.

---

## ⚡ How Jev Enhances Hybrid RAG

In traditional RAG pipelines, heavy generative LLMs are invoked for every single interaction—including greetings, trivial questions, or questions where the retrieved documents contain zero answers—resulting in high token bills, hallucinations, and 2–4 seconds of latency.

**Jev introduces a fast "System One" decision layer:**
- **Pre-Retrieval Routing (Jev Choice & Noul)**:
  - Detects conversational queries and greetings, answering directly without touching ChromaDB or calling an expensive LLM.
  - Automatically routes queries with exact technical tokens (e.g. `JWT_SECRET_KEY`) to BM25 keyword search, saving embedding inference time.
  - Routes conceptual queries to Semantic vector search or Hybrid RRF.
- **Passage Gating & Answerability (Jev Score & Noul)**:
  - Evaluates whether retrieved document chunks actually contain facts to answer the question.
  - **Fast-Exit on Missing Evidence**: If the documents lack the answer (e.g., asking for course pricing when the catalog has no price data), Jev aborts the LLM call immediately, saving **100% of LLM generation tokens** and **~2–3 seconds of latency**.
  - **Context Pruning**: Filters out noisy chunks so the LLM receives only high-utility evidence, cutting prompt token costs by 60–75%.

---

## 📁 Full-Stack Architecture

```text
hybrid_rag/
├── frontend/                    # Next.js 14 Web Application
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css      # Tailwind & theme variables, modern scrollbar, gradient glows
│   │   │   ├── layout.tsx       # Root layout with ThemeProvider, ambient glows, navbar & footer
│   │   │   └── page.tsx         # Tabbed dashboard (RAG, Search, Documents, System Health)
│   │   ├── components/
│   │   │   ├── Navbar.tsx       # Live backend status, Swagger link, URL settings, theme toggle
│   │   │   ├── ThemeToggle.tsx  # Smooth Dark/Light mode switch using next-themes
│   │   │   ├── RagAssistant.tsx # Interactive Q&A, preset chips, citations & evidence cards
│   │   │   ├── SearchExplorer.tsx # Compare Hybrid RRF vs Semantic Vector vs BM25 Keyword
│   │   │   ├── DocumentManager.tsx # Drag & drop file upload, raw text indexing, chunk inspector
│   │   │   ├── SystemHealth.tsx # Real-time vector store diagnostics & cURL snippets
│   │   │   └── ThemeProvider.tsx # next-themes wrapper
│   │   └── lib/
│   │       └── api.ts           # Typed API client connecting to all FastAPI endpoints
│   ├── package.json
│   ├── tailwind.config.ts
│   └── tsconfig.json
├── backend/                     # Modular FastAPI Backend
│   ├── main.py                  # FastAPI entrypoint, CORS, Swagger tags, lifespan warmup
│   ├── config.py                # Environment and app configuration
│   ├── dependencies.py          # Dependency injection container (embeddings, ChromaDB, retriever)
│   ├── ingestion.py             # Re-exports for backward compatibility with app.py
│   ├── hybrid_search.py         # Re-exports for backward compatibility with app.py
│   ├── api/
│   │   ├── router.py            # Master /api/v1 router
│   │   └── routes/
│   │       ├── health.py        # System health & configuration endpoints
│   │       ├── documents.py     # Document uploading, raw text indexing, listing, deleting
│   │       ├── search.py        # Hybrid (RRF), Semantic, and BM25 search endpoints
│   │       └── rag.py           # RAG question answering with OpenAI
│   ├── models/
│   │   └── schemas.py           # Pydantic schemas with rich Swagger examples
│   └── services/
│       ├── ingestion.py         # Document parser (.pdf, .docx, .txt, .csv, .xlsx) & chunker
│       ├── hybrid_search.py     # HybridRetriever class with BM25, Chroma semantic, & RRF
│       ├── document_service.py  # Business logic for document indexing and collection operations
│       └── rag_service.py       # Orchestration for context formation & OpenAI answer generation
├── sample_files/                # Sample PDF, DOCX, TXT, CSV, and XLSX files for indexing
├── chroma_db/                   # Persistent ChromaDB vector store
├── questions.txt                # Sample evaluation questions
└── requirements.txt             # Python dependencies (FastAPI, Uvicorn, ChromaDB, etc.)
```

---

## 🚀 Getting Started

### 1. Start the Backend (FastAPI)

```bash
# Install Python dependencies
pip install -r requirements.txt

# Run the FastAPI server (Port 8000)
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

- **Interactive Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc Documentation**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

### 2. Start the Frontend (Next.js)

```bash
cd frontend

# Install Node dependencies (if not already installed)
npm install

# Run the Next.js dev server (Port 3000)
npm run dev
```

Open your browser to: **[http://localhost:3000](http://localhost:3000)**

---

## 🎨 Frontend Features & User Experience

- **🌗 Dark & Light Theme**: Seamless toggling with `next-themes` and persistent user preference.
- **✨ Vibrant Gradient UI**: Indigo, violet, and emerald accents with glassmorphism card surfaces.
- **🤖 RAG Assistant Tab**:
  - Natural language Q&A with real-time streaming/loading indicators.
  - Interactive preset chips from `questions.txt`.
  - Retrieval controls (slider for `top_k`, `rrf_k`, and LLM `temperature`).
  - Grounded answer display with one-click copy and referenced source badges.
  - Interactive evidence cards showing chunk text, RRF scores, semantic rank, and BM25 rank.
- **🔍 Search Explorer Tab**:
  - Compare search methods side-by-side: **Hybrid RRF**, **Semantic Vector**, or **BM25 Keyword**.
  - Immediate view of similarity scores, distance, or BM25Okapi scoring.
- **📄 Document Manager Tab**:
  - Drag-and-drop file uploader supporting `.pdf`, `.docx`, `.txt`, `.csv`, `.xlsx`.
  - Raw text indexing tab for manual knowledge entry.
  - Catalog table showing indexed files, chunk counts, inspect chunk drawer, and per-file delete.
  - Collection reset with confirmation safeguard.
- **⚙️ System Health & Diagnostics Tab**:
  - Live metric cards (ChromaDB connection, Embedding model state, Indexed chunk count, OpenAI key status).
  - Active configuration inspector.
  - One-click copyable cURL snippets for developers.
