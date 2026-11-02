"use client";

import { useState, useEffect } from "react";
import { ThemeToggle } from "./ThemeToggle";
import {
  Sparkles,
  Server,
  ExternalLink,
  Settings,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { api, getApiBaseUrl, setApiBaseUrl, HealthResponse } from "@/lib/api";

export function Navbar() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loadingHealth, setLoadingHealth] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [customUrl, setCustomUrl] = useState<string>("");

  const fetchHealth = async () => {
    setLoadingHealth(true);
    try {
      const data = await api.getHealth();
      setHealth(data);
    } catch {
      setHealth(null);
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    setCustomUrl(getApiBaseUrl());
    fetchHealth();
    const interval = setInterval(fetchHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (customUrl.trim()) {
      setApiBaseUrl(customUrl.trim());
      setIsSettingsOpen(false);
      fetchHealth();
    }
  };

  const isOnline = health !== null && health.status === "ok";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
                RAG Skills
              </span>
              <span className="text-xs px-2 py-0.5 font-semibold rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Hybrid RAG
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              BM25 Keyword + ChromaDB Vector + RRF
            </p>
          </div>
        </div>

        {/* Right Action Bar */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Server status pill */}
          <button
            onClick={fetchHealth}
            title={
              isOnline
                ? `Online: ${health?.total_indexed_chunks} chunks indexed`
                : "Offline: Click to re-check backend connection"
            }
            className={`hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              isOnline
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
            }`}
          >
            {loadingHealth ? (
              <RefreshCw className="w-3 h-3 animate-spin text-slate-500" />
            ) : isOnline ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-rose-500" />
            )}
            <span>{isOnline ? "Backend Live" : "Disconnected"}</span>
            {isOnline && health && (
              <span className="opacity-75 font-mono">({health.total_indexed_chunks} chunks)</span>
            )}
          </button>

          {/* Swagger UI link */}
          <a
            href={`${getApiBaseUrl()}/docs`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 dark:hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-sm"
          >
            <Server className="w-3.5 h-3.5" />
            <span>Swagger API</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          {/* Settings modal trigger */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:border-indigo-500 transition-all shadow-sm"
            title="Backend Endpoint Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Dark / Light Toggle */}
          <ThemeToggle />
        </div>
      </div>

      {/* Backend Settings Dialog */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Server className="w-5 h-5 text-indigo-500" />
              <span>FastAPI Backend URL</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure the host URL for the FastAPI backend powering this interface.
            </p>

            <form onSubmit={handleSaveUrl} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  API Base Endpoint
                </label>
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-500/25 transition-all"
                >
                  Save & Connect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}

