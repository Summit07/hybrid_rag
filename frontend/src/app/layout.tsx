import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Hybrid RAG Assistant",
  description:
    "Production-grade Hybrid RAG interface combining BM25 keyword search, ChromaDB vector semantic search, and OpenAI synthesis.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans min-h-screen antialiased transition-colors duration-300">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* Ambient Gradient Background Glows */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
            <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/15 dark:bg-indigo-600/10 rounded-full blur-3xl" />
            <div className="absolute top-1/3 -right-40 w-96 h-96 bg-pink-500/10 dark:bg-pink-600/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-violet-500/15 dark:bg-violet-600/10 rounded-full blur-3xl" />
          </div>

          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
              {children}
            </main>
            <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p>
                  © {new Date().getFullYear()} Hybrid RAG Assistant.
                </p>
                <div className="flex items-center space-x-3 font-mono text-[11px]">
                  <span>FastAPI</span>
                  <span>•</span>
                  <span>ChromaDB</span>
                  <span>•</span>
                  <span>BM25 Okapi</span>
                  <span>•</span>
                  <span>RRF</span>
                  <span>•</span>
                  <span>Next.js</span>
                </div>
              </div>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
