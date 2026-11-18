"use client";

import { useState, useEffect, useRef } from "react";
import {
  UploadCloud,
  FileText,
  Trash2,
  Eye,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCode,
  Layers,
  Database,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import {
  api,
  CollectionStatsResponse,
  UploadFilesResponse,
  DocumentChunksResponse,
} from "@/lib/api";

export function DocumentManager() {
  const [stats, setStats] = useState<CollectionStatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"upload" | "text">("upload");

  // File Upload State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [chunkSize, setChunkSize] = useState(900);
  const [chunkOverlap, setChunkOverlap] = useState(150);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadFilesResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Raw Text Ingestion State
  const [rawText, setRawText] = useState("");
  const [sourceName, setSourceName] = useState("custom_knowledge.txt");
  const [indexingText, setIndexingText] = useState(false);
  const [textSuccess, setTextSuccess] = useState<string | null>(null);
  const [textQuestions, setTextQuestions] = useState<string[]>([]);

  // Chunk Modal Inspection
  const [inspectSource, setInspectSource] = useState<string | null>(null);
  const [inspectData, setInspectData] = useState<DocumentChunksResponse | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(false);

  // Reset Collection Dialog
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetting, setResetting] = useState(false);

  const fetchStats = async () => {
    setLoadingStats(true);
    setError(null);
    try {
      const data = await api.listDocuments();
      setStats(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load document catalog.");
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) return;

    setUploading(true);
    setUploadResult(null);
    setError(null);
    try {
      const result = await api.uploadFiles(selectedFiles, chunkSize, chunkOverlap);
      setUploadResult(result);
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchStats();
    } catch (err: any) {
      setError(err?.message || "File upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleIndexText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;

    setIndexingText(true);
    setTextSuccess(null);
    setTextQuestions([]);
    setError(null);
    try {
      const result = await api.indexText({
        text: rawText.trim(),
        sourceName: sourceName.trim() || "snippet.txt",
        chunkSize,
        chunkOverlap,
      });
      setTextSuccess(result.message);
      if ((result as any).suggested_questions) {
        setTextQuestions((result as any).suggested_questions);
      }
      setRawText("");
      fetchStats();
    } catch (err: any) {
      setError(err?.message || "Failed to index raw text.");
    } finally {
      setIndexingText(false);
    }
  };

  const handleInspect = async (source: string) => {
    setInspectSource(source);
    setLoadingInspect(true);
    try {
      const data = await api.getDocumentChunks(source);
      setInspectData(data);
    } catch (err: any) {
      setError(err?.message || "Could not retrieve document chunks.");
      setInspectSource(null);
    } finally {
      setLoadingInspect(false);
    }
  };

  const handleDelete = async (source: string) => {
    if (!confirm(`Are you sure you want to delete all chunks from "${source}"?`)) return;
    try {
      await api.deleteDocument(source);
      fetchStats();
    } catch (err: any) {
      alert(`Delete failed: ${err?.message}`);
    }
  };

  const handleResetCollection = async () => {
    setResetting(true);
    try {
      await api.resetCollection();
      setShowResetDialog(false);
      fetchStats();
    } catch (err: any) {
      alert(`Reset failed: ${err?.message}`);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-200/50 dark:border-emerald-900/40 backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-3 border border-emerald-200 dark:border-emerald-800">
              <Database className="w-3.5 h-3.5" />
              <span>ChromaDB Vector Store & BM25 Corpus</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Document Ingestion & Catalog
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Upload multiple files (<code className="px-1 py-0.5 rounded bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-mono text-xs">.pdf</code>, <code className="px-1 py-0.5 rounded bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-mono text-xs">.docx</code>, <code className="px-1 py-0.5 rounded bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-mono text-xs">.txt</code>, <code className="px-1 py-0.5 rounded bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-mono text-xs">.csv</code>, <code className="px-1 py-0.5 rounded bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-mono text-xs">.xlsx</code>) or raw text snippets to create searchable embeddings and BM25 tokens.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={fetchStats}
              disabled={loadingStats}
              className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-sm"
              title="Refresh Collection Stats"
            >
              <RefreshCw className={`w-4 h-4 ${loadingStats ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => setShowResetDialog(true)}
              className="px-3 py-2 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Collection</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ingestion Panels (File Upload vs Raw Text) */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 sm:p-7 backdrop-blur-xl shadow-xl shadow-slate-200/20 dark:shadow-black/20 space-y-5">
        <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveSubTab("upload")}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeSubTab === "upload"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Documents</span>
          </button>
          <button
            onClick={() => setActiveSubTab("text")}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeSubTab === "text"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>Index Raw Text</span>
          </button>
        </div>

        {/* Sub-tab 1: File Upload */}
        {activeSubTab === "upload" && (
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400 rounded-3xl p-8 text-center bg-slate-50/50 dark:bg-slate-800/30 transition-all">
              <input
                ref={fileInputRef}
                type="file"
                id="file-upload"
                multiple
                accept=".pdf,.docx,.txt,.csv,.xlsx"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center justify-center space-y-2"
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-md">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  Click to select or drag and drop files here
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Supported formats: PDF, DOCX, TXT, CSV, XLSX
                </span>
              </label>

              {selectedFiles.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-2 justify-center">
                  {selectedFiles.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{f.name}</span>
                      <span className="text-[10px] text-slate-400">({(f.size / 1024).toFixed(1)} KB)</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Chunk Size Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Chunk Size (characters): <span className="text-emerald-500">{chunkSize}</span>
                </label>
                <input
                  type="number"
                  min="100"
                  max="3000"
                  step="50"
                  value={chunkSize}
                  onChange={(e) => setChunkSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Chunk Overlap (characters): <span className="text-emerald-500">{chunkOverlap}</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  step="25"
                  value={chunkOverlap}
                  onChange={(e) => setChunkOverlap(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading || selectedFiles.length === 0}
                className="px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 shadow-md shadow-emerald-500/25 flex items-center space-x-2 transition-all"
              >
                {uploading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing & Indexing...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>Index {selectedFiles.length} File{selectedFiles.length === 1 ? "" : "s"}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Sub-tab 2: Raw Text Ingestion */}
        {activeSubTab === "text" && (
          <form onSubmit={handleIndexText} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Source Identifier / Title
              </label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g. manual_notes.txt"
                className="w-full px-4 py-2.5 rounded-xl text-xs sm:text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Text Content to Chunk & Index
              </label>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={6}
                placeholder="Paste knowledge articles, technical instructions, code documentation, or FAQ answers here..."
                className="w-full px-4 py-3 rounded-2xl text-xs sm:text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white leading-relaxed"
                required
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={indexingText || !rawText.trim()}
                className="px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 shadow-md shadow-emerald-500/25 flex items-center space-x-2 transition-all"
              >
                {indexingText ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Chunking & Indexing...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>Index Raw Snippet</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Upload Result Alert */}
        {uploadResult && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs space-y-2">
            <div className="font-bold flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Indexing Complete: Upserted {uploadResult.total_chunks_indexed} total chunks</span>
            </div>
            <div className="space-y-1">
              {uploadResult.files.map((f, i) => (
                <div key={i} className="flex justify-between items-center text-[11px] font-mono">
                  <span>{f.filename}</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    +{f.chunks_count} chunks
                  </span>
                </div>
              ))}
            </div>

            {/* Dynamically Generated Suggested Questions from Indexing */}
            {uploadResult.suggested_questions && uploadResult.suggested_questions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-emerald-200 dark:border-emerald-800">
                <span className="font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Dynamically Created Preset Questions ({uploadResult.suggested_questions.length}):</span>
                </span>
                <ul className="space-y-1">
                  {uploadResult.suggested_questions.map((q, idx) => (
                    <li key={idx} className="text-xs text-emerald-900 dark:text-emerald-100 flex items-start space-x-1.5 font-sans">
                      <span className="font-mono font-bold text-emerald-500">{idx + 1}.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Text Success Alert */}
        {textSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold space-y-2">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              <span>{textSuccess}</span>
            </div>
            {textQuestions.length > 0 && (
              <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800/80 font-normal">
                <span className="font-bold flex items-center gap-1.5 mb-1.5 text-emerald-900 dark:text-emerald-100">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Dynamically Created Preset Questions ({textQuestions.length}):</span>
                </span>
                <ul className="space-y-1">
                  {textQuestions.map((q, idx) => (
                    <li key={idx} className="flex items-start space-x-1.5 text-emerald-900 dark:text-emerald-100">
                      <span className="font-mono font-bold text-emerald-500">{idx + 1}.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Indexed Documents Catalog */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 sm:p-7 backdrop-blur-xl shadow-xl shadow-slate-200/20 dark:shadow-black/20 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center space-x-2">
            <Layers className="w-4 h-4 text-emerald-500" />
            <span>Indexed Documents Catalog</span>
          </h3>

          {stats && (
            <div className="flex items-center space-x-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                {stats.unique_sources_count} files
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold">
                {stats.total_chunks} chunks
              </span>
            </div>
          )}
        </div>

        {stats && stats.documents.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">
            No documents indexed yet. Upload sample files from <code className="font-mono">sample_files/</code> above to start querying!
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {stats?.documents.map((doc, idx) => (
              <div
                key={idx}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-3 rounded-xl transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {doc.source}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {doc.chunk_count} chunk{doc.chunk_count === 1 ? "" : "s"} indexed
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleInspect(doc.source)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-semibold flex items-center space-x-1"
                    title="View Document Chunks"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Inspect</span>
                  </button>
                  <button
                    onClick={() => handleDelete(doc.source)}
                    className="p-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 text-xs font-semibold"
                    title="Delete Document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Chunks Inspection Drawer / Modal */}
      {inspectSource && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 w-full max-w-3xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>{inspectSource}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {inspectData?.total_chunks || 0} chunks extracted
                </p>
              </div>
              <button
                onClick={() => setInspectSource(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 py-4 flex-1">
              {loadingInspect ? (
                <div className="p-8 text-center">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-500" />
                  <p className="text-xs text-slate-500 mt-2">Loading chunks...</p>
                </div>
              ) : (
                inspectData?.chunks.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 text-xs space-y-2"
                  >
                    <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 font-mono">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        Chunk #{c.chunk_number}
                      </span>
                      <span className="text-[10px]">{c.id}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
                      {c.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Dialog */}
      {showResetDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-3xl shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center space-x-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 flex-shrink-0" />
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Reset Vector Collection?
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This action will permanently delete all indexed chunks from ChromaDB and clear the BM25 keyword index. You will need to re-index your documents.
            </p>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetDialog(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetCollection}
                disabled={resetting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all flex items-center space-x-1.5"
              >
                {resetting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

