"use client";

import { useState } from "react";
import { Sparkles, Compass, FolderUp, Activity } from "lucide-react";
import { RagAssistant } from "@/components/RagAssistant";
import { SearchExplorer } from "@/components/SearchExplorer";
import { DocumentManager } from "@/components/DocumentManager";
import { SystemHealth } from "@/components/SystemHealth";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"rag" | "search" | "documents" | "system">("rag");

  return (
    <div className="space-y-8">
      {/* Navigation Pills Bar */}
      <div className="flex justify-center">
        <div className="inline-flex p-1.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 backdrop-blur-xl shadow-lg shadow-slate-200/20 dark:shadow-black/20">
          <button
            onClick={() => setActiveTab("rag")}
            className={`flex items-center space-x-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === "rag"
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>RAG Assistant</span>
          </button>

          <button
            onClick={() => setActiveTab("search")}
            className={`flex items-center space-x-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === "search"
                ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/25"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Search Explorer</span>
          </button>

          <button
            onClick={() => setActiveTab("documents")}
            className={`flex items-center space-x-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === "documents"
                ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <FolderUp className="w-4 h-4" />
            <span>Document Manager</span>
          </button>

          <button
            onClick={() => setActiveTab("system")}
            className={`flex items-center space-x-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              activeTab === "system"
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>System Health</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="transition-all duration-300">
        {activeTab === "rag" && <RagAssistant />}
        {activeTab === "search" && <SearchExplorer />}
        {activeTab === "documents" && <DocumentManager />}
        {activeTab === "system" && <SystemHealth />}
      </div>
    </div>
  );
}

