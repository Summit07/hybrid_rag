"use client";

import { useState } from "react";
import { Search, Compass, Zap, Hash, Database, Sliders, AlertCircle } from "lucide-react";
import { api, SearchResultItem } from "@/lib/api";

export function SearchExplorer() {
  const [query, setQuery] = useState("");
  const [activeMode, setActiveMode] = useState<"hybrid" | "semantic" | "bm25">("hybrid");
  const [topK, setTopK] = useState(5);
  const [rrfK, setRrfK] = useState(60);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [lastQuery, setLastQuery] = useState("");

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    try {
      let res;
      if (activeMode === "hybrid") {
        res = await api.hybridSearch(query.trim(), topK, rrfK);
      } else if (activeMode === "semantic") {
        res = await api.semanticSearch(query.trim(), topK);
      } else {
        res = await api.bm25Search(query.trim(), topK);
      }
      setResults(res.results);
      setLastQuery(query.trim());
    } catch (err: any) {
      setError(err?.message || "Search failed. Verify backend connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-indigo-500/10 border border-violet-200/50 dark:border-violet-900/40 backdrop-blur-md">
        <div className="max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 text-xs font-semibold mb-3 border border-violet-200 dark:border-violet-800">
            <Compass className="w-3.5 h-3.5" />
            <span>Search & Retrieval Comparison</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Compare Search Algorithms
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Directly test how <strong>BM25 keyword search</strong> catches exact technical tokens, how <strong>dense vector semantic search</strong> understands contextual intent, and how <strong>RRF fusion</strong> blends both for superior accuracy.
          </p>
        </div>
      </div>

      {/* Query Bar */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 sm:p-7 backdrop-blur-xl shadow-xl shadow-slate-200/20 dark:shadow-black/20 space-y-4">
        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveMode("hybrid")}
            className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeMode === "hybrid"
                ? "bg-white dark:bg-violet-600 text-violet-700 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Zap className="w-4 h-4 text-violet-500 dark:text-white" />
            <span>Hybrid RRF</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode("semantic")}
            className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeMode === "semantic"
                ? "bg-white dark:bg-emerald-600 text-emerald-700 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Database className="w-4 h-4 text-emerald-500 dark:text-white" />
            <span>Semantic Vector</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode("bm25")}
            className={`flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeMode === "bm25"
                ? "bg-white dark:bg-amber-600 text-amber-700 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Hash className="w-4 h-4 text-amber-500 dark:text-white" />
            <span>BM25 Keyword</span>
          </button>
        </div>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                activeMode === "bm25"
                  ? "Enter exact terms, e.g. JWT_SECRET_KEY, ChromaDB, course names..."
                  : "Enter natural language question or keywords..."
              }
              className="w-full pl-4 pr-28 py-3.5 rounded-2xl text-sm sm:text-base border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 shadow-inner"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="absolute right-2 top-2 bottom-2 px-4 rounded-xl font-semibold text-xs sm:text-sm text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 shadow-md shadow-violet-500/25 flex items-center space-x-1.5 transition-all"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Search</span>
                  <Search className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {/* Quick controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-slate-600 dark:text-slate-400">Top Results:</span>
                <select
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                  className="px-2.5 py-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value={3}>3</option>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                </select>
              </div>

              {activeMode === "hybrid" && (
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">RRF k:</span>
                  <select
                    value={rrfK}
                    onChange={(e) => setRrfK(Number(e.target.value))}
                    className="px-2.5 py-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value={20}>20</option>
                    <option value={40}>40</option>
                    <option value={60}>60</option>
                    <option value={80}>80</option>
                  </select>
                </div>
              )}
            </div>

            <div className="text-slate-500 dark:text-slate-400 italic">
              Endpoint: <code className="font-mono text-violet-500">/api/v1/search/{activeMode}</code>
            </div>
          </div>
        </form>
      </div>

      {/* Error Card */}
      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-bold">Search Error</h4>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Results List */}
      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Retrieved Chunks for: &ldquo;<span className="text-violet-600 dark:text-violet-400">{lastQuery}</span>&rdquo;
            </h3>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {results.length} Chunks
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {results.map((item, idx) => (
              <div
                key={item.id || idx}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-5 backdrop-blur-md shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-bold text-xs flex items-center justify-center">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {item.source}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                      chunk {item.chunk}
                    </span>
                  </div>

                  {/* Badges depending on search mode */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                    {item.rrf_score !== undefined && item.rrf_score !== null && (
                      <span className="px-2.5 py-1 rounded-lg bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 font-bold border border-violet-200 dark:border-violet-900">
                        RRF: {item.rrf_score.toFixed(6)}
                      </span>
                    )}
                    {item.similarity_score !== undefined && item.similarity_score !== null && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-900">
                        Similarity: {(item.similarity_score * 100).toFixed(1)}%
                      </span>
                    )}
                    {item.bm25_score !== undefined && item.bm25_score !== null && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-900">
                        BM25 Score: {item.bm25_score.toFixed(3)}
                      </span>
                    )}
                    {item.semantic_rank && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        Semantic #{item.semantic_rank}
                      </span>
                    )}
                    {item.bm25_rank && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        BM25 #{item.bm25_rank}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-sans bg-slate-50/60 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

