"use client";

import { useState, useEffect } from "react";
import {
  Send,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  BookOpen,
  FileText,
  Sliders,
  AlertCircle,
  HelpCircle,
  Zap,
  Gauge,
  Coins,
  Cpu,
  RefreshCw,
} from "lucide-react";
import { api, RAGResponse, SearchResultItem } from "@/lib/api";

const DEFAULT_PRESET_QUESTIONS = [
  "What is JWT_SECRET_KEY used for?",
  "Explain how BM25 and semantic search work together.",
  "Which course has the highest number of enrolled students?",
  "What is the price of the Hybrid RAG Workshop?",
  "Hello, what can you do?",
];

export function RagAssistant() {
  const [question, setQuestion] = useState("");
  const [searchType, setSearchType] = useState<"auto" | "hybrid" | "semantic" | "bm25">("auto");
  const [enableJev, setEnableJev] = useState(true);
  const [topK, setTopK] = useState(5);
  const [rrfK, setRrfK] = useState(60);
  const [temperature, setTemperature] = useState(0.2);
  const [llmProvider, setLlmProvider] = useState<"auto" | "groq" | "openai">("auto");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showRawContext, setShowRawContext] = useState(false);
  const [showJevDetails, setShowJevDetails] = useState(false);

  // Dynamic Preset Questions (Generated at document indexing time)
  const [presetQuestions, setPresetQuestions] = useState<string[]>(DEFAULT_PRESET_QUESTIONS);
  const [loadingPresets, setLoadingPresets] = useState(false);
  const [isDynamicPresets, setIsDynamicPresets] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<RAGResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const loadSuggestedQuestions = async () => {
    setLoadingPresets(true);
    try {
      const data = await api.getSuggestedQuestions();
      if (data.questions && data.questions.length > 0) {
        setPresetQuestions(data.questions.slice(0, 5));
        setIsDynamicPresets(true);
      }
    } catch {
      // Retain fallback presets
    } finally {
      setLoadingPresets(false);
    }
  };

  useEffect(() => {
    loadSuggestedQuestions();
  }, []);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const data = await api.askQuestion({
        question: question.trim(),
        topK,
        rrfK,
        searchType,
        enableJev,
        temperature,
        llmProvider,
      });
      setResponse(data);
    } catch (err: any) {
      setError(err?.message || "Failed to process question. Ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (response?.answer) {
      navigator.clipboard.writeText(response.answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro Card */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-pink-500/10 border border-indigo-200/50 dark:border-indigo-900/40 backdrop-blur-md">
        <div className="max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-3 border border-indigo-200 dark:border-indigo-800">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Answer Synthesis</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Ask Questions Across Your Documents
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Retrieves authoritative evidence via ChromaDB semantic search and BM25 keyword matching, fuses them with RRF, and prompts OpenAI to synthesize citations as <code className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-slate-800 font-mono text-indigo-600 dark:text-indigo-400">[Source N]</code>.
          </p>
        </div>
      </div>

      {/* Query Form */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 p-5 sm:p-7 backdrop-blur-xl shadow-xl shadow-slate-200/20 dark:shadow-black/20">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What is JWT_SECRET_KEY used for?"
              className="w-full pl-4 pr-28 py-3.5 rounded-2xl text-sm sm:text-base border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 transition-all shadow-inner"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="absolute right-2 top-2 bottom-2 px-4 rounded-xl font-semibold text-xs sm:text-sm text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-500/25 flex items-center space-x-1.5 transition-all"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Ask</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {/* Dynamic Preset Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center space-x-1.5 font-medium mr-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Suggested ({isDynamicPresets ? "from indexed docs" : "presets"}):</span>
              <button
                type="button"
                onClick={loadSuggestedQuestions}
                disabled={loadingPresets}
                title="Refresh suggested questions from indexed documents"
                className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${loadingPresets ? "animate-spin text-indigo-500" : ""}`} />
              </button>
            </div>
            {presetQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setQuestion(q)}
                className="text-xs px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:border-indigo-300 dark:hover:border-indigo-700 text-slate-700 dark:text-slate-200 transition-all font-medium text-left shadow-sm"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Retrieval Controls */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800/60">
            {/* Search Type Selector */}
            <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: "auto", label: "Auto (Jev Fast)", icon: Zap },
                  { id: "hybrid", label: "Hybrid RRF", icon: Layers },
                  { id: "semantic", label: "Semantic", icon: Sparkles },
                  { id: "bm25", label: "BM25", icon: FileText },
                ] as const
              ).map((mode) => {
                const IconComponent = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSearchType(mode.id)}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      searchType === mode.id
                        ? "bg-white dark:bg-indigo-600 text-indigo-700 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center space-x-2">
              {/* Jev Decision Toggle */}
              <button
                type="button"
                onClick={() => setEnableJev(!enableJev)}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  enableJev
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500"
                }`}
                title="Toggle Jev Fast Decision Engine (TypeSafe AI System One) for fast routing and passage gating"
              >
                <Zap className={`w-3.5 h-3.5 ${enableJev ? "text-amber-500 animate-pulse" : "text-slate-400"}`} />
                <span>Jev Decision: {enableJev ? "ON" : "OFF"}</span>
              </button>

              {/* Advanced toggle */}
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-xs font-semibold flex items-center space-x-1.5 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Settings</span>
                {showAdvanced ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Advanced Sliders */}
          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-3 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <span>Top-K Chunks</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                    {topK}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <span>RRF Constant (k)</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                    {rrfK}
                  </span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="100"
                  step="5"
                  value={rrfK}
                  onChange={(e) => setRrfK(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <span>Temperature</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                    {temperature}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <span>LLM Provider</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold uppercase">
                    {llmProvider}
                  </span>
                </div>
                <select
                  value={llmProvider}
                  onChange={(e) => setLlmProvider(e.target.value as any)}
                  className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
                >
                  <option value="auto">Auto (Groq 1st, OpenAI Fallback)</option>
                  <option value="groq">Groq (Primary Llama 3.3)</option>
                  <option value="openai">OpenAI (Fallback GPT-4.1)</option>
                </select>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-bold">Request Failed</h4>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Answer & Evidence Display */}
      {response && (
        <div className="space-y-6 animate-in fade-in-50 duration-300">
          {/* Jev Fast Decision Report Card */}
          {response.jev_decision && (
            <div className="rounded-3xl border border-amber-200/80 dark:border-amber-900/60 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 p-5 backdrop-blur-xl shadow-lg shadow-amber-500/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/30">
                    <Zap className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                      <span>Jev Fast Decision Engine</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-mono font-semibold">
                        TypeSafe AI System One
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Evaluated query intent, routing, and passage gating in sub-second latency before LLM execution
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowJevDetails(!showJevDetails)}
                  className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline flex items-center space-x-1"
                >
                  <span>{showJevDetails ? "Hide Decision Details" : "View Decision Logic"}</span>
                  {showJevDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* Jev Decision Badges Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-xs">
                {/* Routing Strategy */}
                <div className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold flex items-center space-x-1.5">
                  <span className="text-slate-400">Strategy:</span>
                  <span className="capitalize text-indigo-600 dark:text-indigo-400 font-bold">
                    {response.jev_decision.pre_retrieval.strategy}
                  </span>
                </div>

                {/* Decision Latency */}
                <div className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center space-x-1.5">
                  <Gauge className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{response.jev_decision.total_decision_latency_ms.toFixed(2)}ms</span>
                </div>

                {/* Tokens & Cost Saved */}
                {response.jev_decision.total_tokens_saved > 0 && (
                  <div className="px-2.5 py-1 rounded-xl bg-emerald-100/70 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-bold flex items-center space-x-1.5">
                    <Coins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>~{response.jev_decision.total_tokens_saved} Tokens Saved</span>
                  </div>
                )}

                {/* Post-retrieval Relevance / Answerability */}
                {response.jev_decision.post_retrieval && (
                  <div className={`px-2.5 py-1 rounded-xl font-semibold border flex items-center space-x-1.5 ${
                    response.jev_decision.post_retrieval.is_answerable
                      ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                      : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
                  }`}>
                    <span>Relevance Score: Level {response.jev_decision.post_retrieval.relevance_score}</span>
                  </div>
                )}

                {/* Engine Mode */}
                <div className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 font-sans ml-auto">
                  Engine: {response.jev_decision.decision_mode}
                </div>
              </div>

              {/* Expandable Decision Rationale Drawer */}
              {showJevDetails && (
                <div className="mt-2 p-3.5 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-amber-200/60 dark:border-amber-900/60 text-xs space-y-2">
                  <div className="text-slate-700 dark:text-slate-300">
                    <span className="font-bold text-amber-700 dark:text-amber-400">Pre-Retrieval Rationale (Choice & Noul): </span>
                    {response.jev_decision.pre_retrieval.reasoning}
                  </div>
                  {response.jev_decision.post_retrieval && (
                    <div className="text-slate-700 dark:text-slate-300">
                      <span className="font-bold text-amber-700 dark:text-amber-400">Post-Retrieval Gating (Score & Noul): </span>
                      {response.jev_decision.post_retrieval.relevance_legend}
                      {response.jev_decision.post_retrieval.pruned_chunks_count > 0 && (
                        <span className="ml-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          (Pruned {response.jev_decision.post_retrieval.pruned_chunks_count} noisy chunk(s) to optimize context window).
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Main Answer Card */}
          <div className="rounded-3xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-b from-white dark:from-slate-900 to-indigo-50/30 dark:to-slate-950/40 p-6 sm:p-8 backdrop-blur-xl shadow-xl shadow-indigo-500/10">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Grounded AI Answer
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Model: <span className="font-mono text-indigo-500">{response.model_used}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={handleCopy}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition-all shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Answer</span>
                  </>
                )}
              </button>
            </div>

            {/* Answer Content */}
            <div className="mt-5 text-slate-800 dark:text-slate-100 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
              {response.answer}
            </div>

            {/* Sources list */}
            {response.sources.length > 0 && (
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Referenced Sources:</span>
                </span>
                {response.sources.map((src, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-100/70 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80"
                  >
                    <FileText className="w-3 h-3" />
                    <span>{src}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Retrieved Evidence Chunks */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Layers className="w-4 h-4 text-indigo-500" />
                <span>Retrieved Evidence ({response.evidence.length} chunks)</span>
              </h3>

              <button
                onClick={() => setShowRawContext(!showRawContext)}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
              >
                {showRawContext ? "Hide Raw Context Prompt" : "View Raw Context Prompt"}
              </button>
            </div>

            {showRawContext && (
              <div className="p-4 rounded-2xl bg-slate-900 text-slate-200 text-xs font-mono overflow-x-auto whitespace-pre-wrap border border-slate-800 max-h-60">
                {response.context_used}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3">
              {response.evidence.map((item, idx) => (
                <EvidenceCard key={item.id || idx} item={item} index={idx + 1} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EvidenceCard({ item, index }: { item: SearchResultItem; index: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-4 sm:p-5 backdrop-blur-md transition-all hover:border-indigo-400 dark:hover:border-indigo-600 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center space-x-2">
          <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
            {index}
          </span>
          <span className="font-semibold text-xs sm:text-sm text-slate-800 dark:text-slate-200">
            {item.source}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
            chunk {item.chunk}
          </span>
        </div>

        {/* Ranking Badges */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          {item.rrf_score !== undefined && item.rrf_score !== null && (
            <span className="px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 font-semibold border border-violet-200 dark:border-violet-900">
              RRF: {item.rrf_score.toFixed(5)}
            </span>
          )}
          {item.semantic_rank && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
              Semantic #{item.semantic_rank}
            </span>
          )}
          {item.bm25_rank && (
            <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
              BM25 #{item.bm25_rank}
            </span>
          )}
        </div>
      </div>

      <div
        className={`text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-sans mt-2 ${
          !expanded ? "line-clamp-3" : ""
        }`}
      >
        {item.text}
      </div>

      {item.text.length > 200 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {expanded ? "Show less" : "Show full chunk"}
        </button>
      )}
    </div>
  );
}

