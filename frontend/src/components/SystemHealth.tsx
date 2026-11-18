"use client";

import { useState, useEffect } from "react";
import {
  Activity,
  CheckCircle2,
  XCircle,
  Database,
  Cpu,
  Key,
  Layers,
  Settings,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Terminal,
  Zap,
} from "lucide-react";
import { api, HealthResponse, ConfigResponse, getApiBaseUrl } from "@/lib/api";

export function SystemHealth() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  const fetchSystemData = async () => {
    setLoading(true);
    try {
      const [h, c] = await Promise.all([api.getHealth(), api.getConfig()]);
      setHealth(h);
      setConfig(c);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemData();
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const sampleCurl = `curl -X POST "${getApiBaseUrl()}/api/v1/rag/ask" \\
  -H "Content-Type: application/json" \\
  -d '{
    "question": "What is JWT_SECRET_KEY used for?",
    "search_type": "hybrid",
    "top_k": 5
  }'`;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-violet-500/10 border border-blue-200/50 dark:border-blue-900/40 backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 text-xs font-semibold mb-3 border border-blue-200 dark:border-blue-800">
              <Activity className="w-3.5 h-3.5" />
              <span>Real-Time Diagnostics</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              System Health & Architecture Specs
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Verify vector database connectivity, embedding model initialization, OpenAI credential status, and active chunking parameters.
            </p>
          </div>

          <button
            onClick={fetchSystemData}
            disabled={loading}
            className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-sm flex items-center space-x-2 text-xs font-bold self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Re-check</span>
          </button>
        </div>
      </div>

      {/* 5 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* ChromaDB Status */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 backdrop-blur-xl shadow-lg shadow-slate-200/10 dark:shadow-black/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">ChromaDB Store</span>
            <Database className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 flex items-center space-x-2">
            {health?.chroma_connected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-500" />
            )}
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {health?.chroma_connected ? "Connected" : "Disconnected"}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono truncate">
            Collection: {config?.chroma_collection || "hybrid_rag_demo"}
          </p>
        </div>

        {/* Embedding Model */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 backdrop-blur-xl shadow-lg shadow-slate-200/10 dark:shadow-black/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Embedding Engine</span>
            <Cpu className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-3 flex items-center space-x-2">
            {health?.embedding_model_loaded ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            )}
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {health?.embedding_model_loaded ? "Loaded" : "Lazy Standby"}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono truncate">
            all-MiniLM-L6-v2
          </p>
        </div>

        {/* Total Chunks Indexed */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 backdrop-blur-xl shadow-lg shadow-slate-200/10 dark:shadow-black/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Indexed Chunks</span>
            <Layers className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {health?.total_indexed_chunks ?? 0}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            Across all uploaded docs
          </p>
        </div>

        {/* Groq Credentials (Primary) */}
        <div className="rounded-3xl border border-indigo-200/80 dark:border-indigo-800/80 bg-gradient-to-br from-indigo-50/50 to-purple-50/50 dark:from-indigo-950/30 dark:to-purple-950/30 p-5 backdrop-blur-xl shadow-lg shadow-indigo-200/10 dark:shadow-indigo-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> Groq (Primary)
            </span>
            <Key className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3 flex items-center space-x-2">
            {health?.groq_configured ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <XCircle className="w-5 h-5 text-amber-500" />
            )}
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {health?.groq_configured ? "Active" : "Unset in .env"}
            </span>
          </div>
          <p className="text-[11px] text-indigo-600/80 dark:text-indigo-300/80 mt-1 font-mono truncate">
            {config?.groq_model || "llama-3.3-70b-versatile"}
          </p>
        </div>

        {/* OpenAI Credentials (Fallback) */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 backdrop-blur-xl shadow-lg shadow-slate-200/10 dark:shadow-black/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">OpenAI (Fallback)</span>
            <Key className="w-4 h-4 text-pink-500" />
          </div>
          <div className="mt-3 flex items-center space-x-2">
            {health?.openai_configured ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <XCircle className="w-5 h-5 text-amber-500" />
            )}
            <span className="text-base font-bold text-slate-900 dark:text-white">
              {health?.openai_configured ? "Configured" : "Missing / Fallback"}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono truncate">
            {config?.openai_model || "gpt-4.1-mini"}
          </p>
        </div>
      </div>

      {/* Configuration Detail Table */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-slate-200/20 dark:shadow-black/20 space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center space-x-2">
          <Settings className="w-4 h-4 text-indigo-500" />
          <span>Active Configuration Parameters</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] uppercase bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 rounded-l-xl">Parameter</th>
                <th className="px-4 py-2.5">Value</th>
                <th className="px-4 py-2.5 rounded-r-xl">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">API Title</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.api_title}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">OpenAPI Documentation title</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">Primary LLM Provider</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400 uppercase font-bold">{config?.primary_llm_provider || "groq"}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Primary high-speed inference engine (from .env)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">Groq Model</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.groq_model || "llama-3.3-70b-versatile"}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">LPU ultra-fast primary model</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">Fallback LLM Provider</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400 uppercase font-bold">{config?.fallback_llm_provider || "openai"}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Automatic fallback provider if primary fails</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">OpenAI Model</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.openai_model}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Secondary fallback LLM</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">Embedding Model</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.embedding_model}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Sentence Transformers dense vector model</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">ChromaDB Path</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.chroma_path}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Local persistent vector storage folder</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">Default Top-K</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.default_top_k}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Number of fused chunks passed to context</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">RRF Constant (k)</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">{config?.default_rrf_k}</td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Smoothing constant for 1 / (k + rank)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">Chunk Size / Overlap</td>
                <td className="px-4 py-3 text-indigo-600 dark:text-indigo-400">
                  {config?.default_chunk_size} / {config?.default_chunk_overlap}
                </td>
                <td className="px-4 py-3 font-sans text-slate-500 dark:text-slate-400">Characters per chunk with overlap margin</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Swagger & cURL Quick Snippet */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-slate-200/20 dark:shadow-black/20 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-violet-500" />
            <span>Developer cURL Quick Test</span>
          </h3>

          <div className="flex items-center space-x-2">
            <a
              href={`${getApiBaseUrl()}/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center space-x-1"
            >
              <span>Open Swagger UI</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={() => copyToClipboard(sampleCurl, "curl")}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center space-x-1"
            >
              {copied === "curl" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copy cURL</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre className="p-4 rounded-2xl bg-slate-900 text-slate-200 text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed">
          {sampleCurl}
        </pre>
      </div>
    </div>
  );
}

