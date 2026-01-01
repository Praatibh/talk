"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, ChevronRight, Activity, GitCompare } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { searchPatents, type PatentResult } from "@/lib/intelligence";

// Helper to extract key entities/terms from a summary
function extractKeyTerms(text: string): Set<string> {
  if (!text) return new Set();
  // Extract capitalized multi-word terms and technology keywords
  const words = text.match(/[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g) || [];
  const techTerms = text.match(/\b(?:AI|ML|IoT|API|SDK|SaaS|patent|technology|innovation|algorithm|machine learning|artificial intelligence|blockchain|quantum|semiconductor|neural|autonomous)\b/gi) || [];
  return new Set([...words, ...techTerms].map(w => w.toLowerCase()));
}

// Helper to find unique terms in one set that aren't in another
function findUniqueTerms(a: Set<string>, b: Set<string>): string[] {
  return Array.from(a).filter(term => !b.has(term));
}

export default function ComparisonView() {
  const [queryA, setQueryA] = useState("");
  const [queryB, setQueryB] = useState("");
  const [resultA, setResultA] = useState<PatentResult | null>(null);
  const [resultB, setResultB] = useState<PatentResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showDiffView, setShowDiffView] = useState(false);
  const [summaryModal, setSummaryModal] = useState<{ open: boolean; content: string; url: string }>({ open: false, content: '', url: '' });
  const [analysisModal, setAnalysisModal] = useState<{ open: boolean; content: string; url: string }>({ open: false, content: '', url: '' });
  const [extractionModal, setExtractionModal] = useState<{ open: boolean; content: string; url: string }>({ open: false, content: '', url: '' });

  // Compute diff analysis
  const diffAnalysis = useMemo(() => {
    if (!resultA?.summary || !resultB?.summary) return null;

    const termsA = extractKeyTerms(resultA.summary);
    const termsB = extractKeyTerms(resultB.summary);

    const uniqueToA = findUniqueTerms(termsA, termsB);
    const uniqueToB = findUniqueTerms(termsB, termsA);
    const common = Array.from(termsA).filter(term => termsB.has(term));

    // Compare key players
    const playersA = new Set(resultA.keyPlayers?.map(p => p.name.toLowerCase()) || []);
    const playersB = new Set(resultB.keyPlayers?.map(p => p.name.toLowerCase()) || []);
    const uniquePlayersA = findUniqueTerms(playersA, playersB);
    const uniquePlayersB = findUniqueTerms(playersB, playersA);
    const commonPlayers = Array.from(playersA).filter(p => playersB.has(p));

    return {
      uniqueToA: uniqueToA.slice(0, 10),
      uniqueToB: uniqueToB.slice(0, 10),
      common: common.slice(0, 10),
      uniquePlayersA,
      uniquePlayersB,
      commonPlayers,
    };
  }, [resultA, resultB]);

  const handleCompare = async () => {
    if (!queryA.trim() || !queryB.trim()) return;

    setIsLoading(true);
    setResultA(null);
    setResultB(null);

    try {
      const [dataA, dataB] = await Promise.all([
        searchPatents(queryA, false, {start: '', end: ''}, ''),
        searchPatents(queryB, false, {start: '', end: ''}, ''),
      ]);
      setResultA(dataA);
      setResultB(dataB);
    } catch (error) {
      console.error("Comparison Search Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSummarize = async (url: string) => {
    setSummaryModal({ open: true, content: 'Summarizing...', url });
    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.summary) {
        setSummaryModal({ open: true, content: data.summary, url });
      } else {
        setSummaryModal({ open: true, content: 'Failed to summarize.', url });
      }
    } catch (error) {
      console.error("Summarization failed", error);
      setSummaryModal({ open: true, content: 'Failed to summarize.', url });
    }
  };

  const handleAnalyzeClaims = async (url: string) => {
    setAnalysisModal({ open: true, content: 'Analyzing claims...', url });
    try {
      const response = await fetch('/api/analyze-claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.analysis) {
        setAnalysisModal({ open: true, content: data.analysis, url });
      } else {
        setAnalysisModal({ open: true, content: 'Failed to analyze claims.', url });
      }
    } catch (error) {
      console.error("Claim analysis failed", error);
      setAnalysisModal({ open: true, content: 'Failed to analyze claims.', url });
    }
  };

  const handleExtractData = async (url: string) => {
    setExtractionModal({ open: true, content: 'Extracting data...', url });
    try {
      const response = await fetch('/api/extract-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.extractedData) {
        setExtractionModal({ open: true, content: data.extractedData, url });
      } else {
        setExtractionModal({ open: true, content: 'Failed to extract data.', url });
      }
    } catch (error) {
      console.error("Data extraction failed", error);
      setExtractionModal({ open: true, content: 'Failed to extract data.', url });
    }
  };

  return (
    <>
      <main className="flex-1 flex flex-col p-4 gap-4 overflow-hidden min-h-0">
        <div className="shrink-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={(e) => { e.preventDefault(); handleCompare(); }} className="flex items-center border border-bloomberg-amber bg-black/50 backdrop-blur-sm p-3 gap-3">
              <ChevronRight className="text-bloomberg-amber" />
              <input
                type="text"
                value={queryA}
                onChange={(e) => setQueryA(e.target.value)}
                placeholder="First query..."
                className="flex-1 bg-transparent border-none outline-none placeholder:text-bloomberg-amber/30 text-lg"
              />
            </form>
            <form onSubmit={(e) => { e.preventDefault(); handleCompare(); }} className="flex items-center border border-bloomberg-amber bg-black/50 backdrop-blur-sm p-3 gap-3">
              <ChevronRight className="text-bloomberg-amber" />
              <input
                type="text"
                value={queryB}
                onChange={(e) => setQueryB(e.target.value)}
                placeholder="Second query..."
                className="flex-1 bg-transparent border-none outline-none placeholder:text-bloomberg-amber/30 text-lg"
              />
            </form>
          </div>
          <div className="flex justify-center gap-4 mt-4">
            <button
              onClick={handleCompare}
              disabled={isLoading}
              className="hover:bg-bloomberg-amber hover:text-black px-8 py-2 border border-bloomberg-amber transition-colors disabled:opacity-50 text-lg hover-lift"
            >
              {isLoading ? "Comparing..." : "Compare"}
            </button>
            {resultA && resultB && (
              <button
                onClick={() => setShowDiffView(!showDiffView)}
                className={`flex items-center gap-2 px-4 py-2 border transition-colors ${showDiffView ? 'bg-bloomberg-cyan text-black border-bloomberg-cyan' : 'border-bloomberg-cyan text-bloomberg-cyan hover:bg-bloomberg-cyan/10'}`}
              >
                <GitCompare size={18} />
                {showDiffView ? 'Hide Diff' : 'Show Diff'}
              </button>
            )}
          </div>
        </div>

        {/* Diff Analysis Panel */}
        {showDiffView && diffAnalysis && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="border border-bloomberg-cyan p-4 shrink-0"
          >
            <h3 className="text-lg font-bold text-bloomberg-cyan mb-4 flex items-center gap-2">
              <GitCompare size={20} /> Comparison Analysis
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Unique to Query A */}
              <div className="border border-bloomberg-amber/30 p-3">
                <h4 className="text-sm font-bold text-bloomberg-amber mb-2">Unique to "{queryA}"</h4>
                <div className="flex flex-wrap gap-1">
                  {diffAnalysis.uniqueToA.length > 0 ? (
                    diffAnalysis.uniqueToA.map((term, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-bloomberg-amber/20 rounded">{term}</span>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No unique terms found</span>
                  )}
                </div>
                {diffAnalysis.uniquePlayersA.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-bloomberg-amber/20">
                    <span className="text-xs text-muted-foreground">Unique players: </span>
                    {diffAnalysis.uniquePlayersA.map((p, i) => (
                      <span key={i} className="text-xs text-bloomberg-amber">{p}{i < diffAnalysis.uniquePlayersA.length - 1 ? ', ' : ''}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Common */}
              <div className="border border-bloomberg-green/30 p-3">
                <h4 className="text-sm font-bold text-bloomberg-green mb-2">Common Elements</h4>
                <div className="flex flex-wrap gap-1">
                  {diffAnalysis.common.length > 0 ? (
                    diffAnalysis.common.map((term, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-bloomberg-green/20 rounded">{term}</span>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No common terms found</span>
                  )}
                </div>
                {diffAnalysis.commonPlayers.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-bloomberg-green/20">
                    <span className="text-xs text-muted-foreground">Shared players: </span>
                    {diffAnalysis.commonPlayers.map((p, i) => (
                      <span key={i} className="text-xs text-bloomberg-green">{p}{i < diffAnalysis.commonPlayers.length - 1 ? ', ' : ''}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Unique to Query B */}
              <div className="border border-bloomberg-cyan/30 p-3">
                <h4 className="text-sm font-bold text-bloomberg-cyan mb-2">Unique to "{queryB}"</h4>
                <div className="flex flex-wrap gap-1">
                  {diffAnalysis.uniqueToB.length > 0 ? (
                    diffAnalysis.uniqueToB.map((term, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-bloomberg-cyan/20 rounded">{term}</span>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No unique terms found</span>
                  )}
                </div>
                {diffAnalysis.uniquePlayersB.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-bloomberg-cyan/20">
                    <span className="text-xs text-muted-foreground">Unique players: </span>
                    {diffAnalysis.uniquePlayersB.map((p, i) => (
                      <span key={i} className="text-xs text-bloomberg-cyan">{p}{i < diffAnalysis.uniquePlayersB.length - 1 ? ', ' : ''}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-hidden min-h-0">
          <div className="border border-bloomberg-amber p-4 overflow-y-auto custom-scrollbar">
            {isLoading && (
              <div className="space-y-6 py-4">
                <div className="space-y-3">
                  <div className="skeleton h-6 w-48"></div>
                  <div className="skeleton h-4 w-full"></div>
                  <div className="skeleton h-4 w-5/6"></div>
                  <div className="skeleton h-4 w-4/6"></div>
                </div>
              </div>
            )}
            {resultA && <ResultColumn result={resultA} onSummarize={handleSummarize} onAnalyzeClaims={handleAnalyzeClaims} onExtractData={handleExtractData} />}
            {!isLoading && !resultA && (
              <div className="text-center text-muted-foreground py-10 opacity-50">Enter a query above</div>
            )}
          </div>
          <div className="border border-bloomberg-amber p-4 overflow-y-auto custom-scrollbar">
            {isLoading && (
              <div className="space-y-6 py-4">
                <div className="space-y-3">
                  <div className="skeleton h-6 w-48"></div>
                  <div className="skeleton h-4 w-full"></div>
                  <div className="skeleton h-4 w-5/6"></div>
                  <div className="skeleton h-4 w-4/6"></div>
                </div>
              </div>
            )}
            {resultB && <ResultColumn result={resultB} onSummarize={handleSummarize} onAnalyzeClaims={handleAnalyzeClaims} onExtractData={handleExtractData} />}
            {!isLoading && !resultB && (
              <div className="text-center text-muted-foreground py-10 opacity-50">Enter a query above</div>
            )}
          </div>
        </div>
      </main>
      <Dialog open={summaryModal.open} onOpenChange={(open) => setSummaryModal({ ...summaryModal, open })}>
        <DialogContent className="bg-black border-bloomberg-amber text-bloomberg-amber">
          <DialogHeader>
            <DialogTitle>Summary of {summaryModal.url}</DialogTitle>
          </DialogHeader>
          <div className="prose prose-sm max-w-none text-bloomberg-amber">
            {summaryModal.content}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={analysisModal.open} onOpenChange={(open) => setAnalysisModal({ ...analysisModal, open })}>
        <DialogContent className="bg-black border-bloomberg-amber text-bloomberg-amber">
          <DialogHeader>
            <DialogTitle>Claim Analysis of {analysisModal.url}</DialogTitle>
          </DialogHeader>
          <div className="prose prose-sm max-w-none text-bloomberg-amber">
            {analysisModal.content}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={extractionModal.open} onOpenChange={(open) => setExtractionModal({ ...extractionModal, open })}>
        <DialogContent className="bg-black border-bloomberg-amber text-bloomberg-amber">
          <DialogHeader>
            <DialogTitle>Data Extraction from {extractionModal.url}</DialogTitle>
          </DialogHeader>
          <div className="prose prose-sm max-w-none text-bloomberg-amber">
            {extractionModal.content}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ResultColumn({ result, onSummarize, onAnalyzeClaims, onExtractData }: { result: PatentResult, onSummarize: (url: string) => void, onAnalyzeClaims: (url: string) => void, onExtractData: (url: string) => void }) {
  const formatSummary = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|__.*?__|\s*\[.*?\]\(.*?\))/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i}>{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('__') && part.endsWith('__')) {
        return <u key={i}>{part.slice(2, -2)}</u>;
      }
      const linkMatch = part.match(/\s*\[(.*?)\]\((.*?)\)/);
      if (linkMatch) {
        const text = linkMatch[1];
        const url = linkMatch[2];
        return (
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-bloomberg-cyan hover:underline" key={i}>
            {text}
          </a>
        );
      }
      return part;
    });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h2 className="text-lg font-bold border-b border-bloomberg-amber mb-4 pb-2">Intelligence Summary</h2>
        <div className="whitespace-pre-wrap leading-relaxed text-sm">
          {result.summary && formatSummary(result.summary)}
        </div>
      </div>

      <div className="border-t border-bloomberg-amber/30 pt-4">
        <h3 className="text-sm font-bold mb-3 border-b border-bloomberg-amber pb-2 flex items-center gap-2">
          <Activity size={14} /> Metrics
        </h3>
        <div className="space-y-3">
          {(result?.keyData || []).map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{item.label}</span>
              <span className={item.value === "HIGH" ? "text-bloomberg-red font-bold" : "text-bloomberg-green font-bold"}>{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {result.sources && result.sources.length > 0 && (
        <div className="border-t border-bloomberg-amber/30 pt-4">
          <h3 className="text-sm font-bold mb-3 border-b border-bloomberg-amber pb-2 flex items-center gap-2">
            <Search size={14} /> Source Documents
          </h3>
          <div className="space-y-3">
            {result.sources.map((source, i) => (
              <div key={i} className="p-3 border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10 transition-colors hover-lift">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block cursor-pointer"
                >
                  <div className="text-xs text-bloomberg-cyan mb-1 truncate">{source.url}</div>
                  <div className="text-sm font-bold mb-1">{source.title}</div>
                  <div className="text-xs text-muted-foreground line-clamp-2">{source.snippet}</div>
                </a>
                <div className="flex gap-3 mt-2 pt-2 border-t border-bloomberg-amber/20">
                  <button onClick={() => onSummarize(source.url)} className="text-xs hover:underline text-bloomberg-cyan">Summarize</button>
                  {source.type === 'patent' && <button onClick={() => onAnalyzeClaims(source.url)} className="text-xs hover:underline text-bloomberg-cyan">Analyze Claims</button>}
                  {source.type === 'article' && <button onClick={() => onExtractData(source.url)} className="text-xs hover:underline text-bloomberg-cyan">Extract Data</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.citations && result.citations.length > 0 && (
        <div className="border-t border-bloomberg-amber/30 pt-4">
          <h3 className="text-sm font-bold text-muted-foreground mb-2">Cited References</h3>
          <ul className="space-y-2 text-sm">
            {result.citations.map((cite, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-bloomberg-cyan">[{cite.id}]</span>
                <span>{cite.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </motion.div>
  );
}
