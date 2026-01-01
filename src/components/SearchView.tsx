"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { Search, Radio, Activity, ChevronRight, Copy, Download, Bookmark, BookmarkCheck, PanelLeftClose, PanelLeft, Share2, Check } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { searchPatents, type PatentResult } from "@/lib/intelligence";
import dynamic from 'next/dynamic';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

const KnowledgeGraph = dynamic(() => import('@/components/KnowledgeGraph'), {
  ssr: false,
  loading: () => <p className="text-center opacity-50">Loading graph...</p>,
});

// Storage keys
const STORAGE_KEYS = {
  HISTORY: 'patent-search-history',
  BOOKMARKS: 'patent-search-bookmarks',
};

// Bookmark type
interface SavedSearch {
  id: string;
  query: string;
  deepSearch: boolean;
  dateRange: { start: string; end: string };
  patentOffice: string;
  savedAt: string;
}

// Loading steps for progress indicator
const LOADING_STEPS = [
  'Analyzing query...',
  'Searching patent databases...',
  'Processing results...',
  'Generating intelligence summary...',
  'Building knowledge graph...',
  'Finalizing report...',
];

// Common search suggestions
const SEARCH_SUGGESTIONS = [
  'artificial intelligence',
  'machine learning',
  'blockchain',
  'autonomous vehicles',
  'renewable energy',
  'quantum computing',
  'biotechnology',
  'semiconductor',
  'Apple Inc',
  'Google LLC',
  'Microsoft',
  'Tesla',
  'IBM',
  'Samsung',
  'CRISPR',
  '5G technology',
  'electric vehicles',
  'solar energy',
];

export default function SearchView() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState<PatentResult | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [bookmarks, setBookmarks] = useState<SavedSearch[]>([]);
  const [hoveredCitation, setHoveredCitation] = useState<string | null>(null);
  const [clickedCitation, setClickedCitation] = useState<string | null>(null);
  const [showShareMessage, setShowShareMessage] = useState(false);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [deepSearch, setDeepSearch] = useState(false);
  const [advancedSearchVisible, setAdvancedSearchVisible] = useState(false);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [patentOffice, setPatentOffice] = useState('');
  const [view, setView] = useState<'summary' | 'graph' | 'trends' | 'swot' | 'keyPlayers' | 'whiteSpace' | 'landscape' | 'valuation'>('summary');
  const [summaryModal, setSummaryModal] = useState<{ open: boolean; content: string; url: string }>({ open: false, content: '', url: '' });
  const [analysisModal, setAnalysisModal] = useState<{ open: boolean; content: string; url: string }>({ open: false, content: '', url: '' });
  const [extractionModal, setExtractionModal] = useState<{ open: boolean; content: string; url: string }>({ open: false, content: '', url: '' });
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Load history and bookmarks from localStorage on mount
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (savedHistory) setHistory(JSON.parse(savedHistory));

      const savedBookmarks = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (savedBookmarks) setBookmarks(JSON.parse(savedBookmarks));
    } catch (e) {
      console.error('Failed to load from localStorage:', e);
    }
  }, []);

  // Save history to localStorage when it changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save history:', e);
    }
  }, [history]);

  // Save bookmarks to localStorage when they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
    } catch (e) {
      console.error('Failed to save bookmarks:', e);
    }
  }, [bookmarks]);

  // Filter suggestions based on query
  useEffect(() => {
    if (query.length >= 2) {
      const matches = SEARCH_SUGGESTIONS.filter(s =>
        s.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5);
      // Also include history matches
      const historyMatches = history.filter(h =>
        h.toLowerCase().includes(query.toLowerCase()) && !matches.includes(h)
      ).slice(0, 3);
      setFilteredSuggestions([...matches, ...historyMatches]);
    } else {
      setFilteredSuggestions([]);
    }
  }, [query, history]);

  // Loading step simulator
  useEffect(() => {
    if (isLoading) {
      setLoadingStep(0);
      const interval = setInterval(() => {
        setLoadingStep(prev => {
          if (prev < LOADING_STEPS.length - 1) return prev + 1;
          return prev;
        });
      }, 1500);
      return () => clearInterval(interval);
    }
  }, [isLoading]);

  const handleSearch = useCallback(async (e?: React.FormEvent, overrideQuery?: string) => {
    if (e) e.preventDefault();
    const searchQuery = overrideQuery || query;
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setShowSuggestions(false);
    setHistory(prev => {
      const newHistory = [searchQuery, ...prev.filter(h => h !== searchQuery)].slice(0, 10);
      return newHistory;
    });

    try {
      const data = await searchPatents(searchQuery, deepSearch, dateRange, patentOffice);
      setResult(data);
    } catch (error) {
      console.error("Search Error:", error);
    } finally {
      setIsLoading(false);
    }
  }, [query, deepSearch, dateRange, patentOffice]);

  // Load search from URL params on mount (must be after handleSearch is defined)
  const [urlParamsLoaded, setUrlParamsLoaded] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    const deep = params.get('deep') === 'true';
    const office = params.get('office') || '';
    const dateStart = params.get('dateStart') || '';
    const dateEnd = params.get('dateEnd') || '';

    if (q) {
      setQuery(q);
      setDeepSearch(deep);
      setPatentOffice(office);
      setDateRange({ start: dateStart, end: dateEnd });
      setUrlParamsLoaded(true);
    }
  }, []);

  // Auto-search when URL params are loaded
  useEffect(() => {
    if (urlParamsLoaded && query) {
      handleSearch(undefined, query);
      setUrlParamsLoaded(false);
    }
  }, [urlParamsLoaded, query, handleSearch]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
      if ((e.altKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        setAdvancedSearchVisible(prev => !prev);
      }
      if ((e.altKey || e.metaKey) && e.key === 'g') {
        e.preventDefault();
        if (result?.knowledgeGraph) {
          setView(prev => prev === 'summary' ? 'graph' : 'summary');
        }
      }
      if (e.key === 'Escape') {
        setShowSuggestions(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [result, handleSearch]);

  // Generate shareable URL
  const generateShareableUrl = useCallback(() => {
    const params = new URLSearchParams();
    params.set('q', query);
    if (deepSearch) params.set('deep', 'true');
    if (patentOffice) params.set('office', patentOffice);
    if (dateRange.start) params.set('dateStart', dateRange.start);
    if (dateRange.end) params.set('dateEnd', dateRange.end);
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }, [query, deepSearch, patentOffice, dateRange]);

  // Copy shareable URL
  const handleShareUrl = () => {
    const url = generateShareableUrl();
    navigator.clipboard.writeText(url);
    setShowShareMessage(true);
    setTimeout(() => setShowShareMessage(false), 2000);
  };

  // Bookmark current search
  const handleBookmark = () => {
    if (!query.trim()) return;

    const existingIndex = bookmarks.findIndex(b => b.query === query);
    if (existingIndex >= 0) {
      // Remove bookmark
      setBookmarks(prev => prev.filter((_, i) => i !== existingIndex));
    } else {
      // Add bookmark
      const newBookmark: SavedSearch = {
        id: Date.now().toString(),
        query,
        deepSearch,
        dateRange,
        patentOffice,
        savedAt: new Date().toISOString(),
      };
      setBookmarks(prev => [newBookmark, ...prev].slice(0, 20));
    }
  };

  // Load a bookmark
  const loadBookmark = (bookmark: SavedSearch) => {
    setQuery(bookmark.query);
    setDeepSearch(bookmark.deepSearch);
    setDateRange(bookmark.dateRange);
    setPatentOffice(bookmark.patentOffice);
    setShowBookmarks(false);
  };

  // Check if current search is bookmarked
  const isBookmarked = bookmarks.some(b => b.query === query);

  // Copy section to clipboard
  const copySection = (sectionName: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedSection(sectionName);
    setTimeout(() => setCopiedSection(null), 2000);
  };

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

  const handleShare = () => {
    if (result?.summary) {
      navigator.clipboard.writeText(result.summary);
      setShowShareMessage(true);
      setTimeout(() => setShowShareMessage(false), 2000);
    }
  };

  const handleDownload = () => {
    if (result?.summary) {
      const blob = new Blob([result.summary], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'intelligence-summary.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleDownloadBibtex = () => {
    if (result?.bibtex) {
      const blob = new Blob([result.bibtex], { type: 'application/x-bibtex' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'citations.bib';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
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

  // Export full report as PDF (all sections)
  const handleExportFullReportPdf = async () => {
    if (!result) return;

    const jsPDF = (await import('jspdf')).default;
    const pdf = new jsPDF();
    let yPos = 20;
    const pageHeight = pdf.internal.pageSize.height;
    const margin = 20;
    const lineHeight = 7;

    const addText = (text: string, fontSize = 12, isBold = false) => {
      pdf.setFontSize(fontSize);
      if (isBold) pdf.setFont('helvetica', 'bold');
      else pdf.setFont('helvetica', 'normal');

      const lines = pdf.splitTextToSize(text, pdf.internal.pageSize.width - 2 * margin);
      for (const line of lines) {
        if (yPos > pageHeight - margin) {
          pdf.addPage();
          yPos = margin;
        }
        pdf.text(line, margin, yPos);
        yPos += lineHeight;
      }
    };

    const addSection = (title: string, content: string) => {
      yPos += 5;
      addText(title, 14, true);
      yPos += 3;
      addText(content, 10);
      yPos += 10;
    };

    // Title
    addText(`Patent Intelligence Report: ${query}`, 18, true);
    addText(`Generated: ${new Date().toLocaleString()}`, 10);
    yPos += 10;

    // Summary
    if (result.summary) {
      addSection('Executive Summary', result.summary);
    }

    // SWOT
    if (result.swot) {
      addSection('SWOT Analysis', '');
      addText('Strengths:', 12, true);
      result.swot.strengths.forEach(s => addText(`• ${s}`, 10));
      yPos += 5;
      addText('Weaknesses:', 12, true);
      result.swot.weaknesses.forEach(w => addText(`• ${w}`, 10));
      yPos += 5;
      addText('Opportunities:', 12, true);
      result.swot.opportunities.forEach(o => addText(`• ${o}`, 10));
      yPos += 5;
      addText('Threats:', 12, true);
      result.swot.threats.forEach(t => addText(`• ${t}`, 10));
    }

    // Key Players
    if (result.keyPlayers && result.keyPlayers.length > 0) {
      addSection('Key Players', '');
      result.keyPlayers.forEach(player => {
        addText(`${player.name} (${player.type})`, 11, true);
        addText(player.profile, 10);
        addText(`Patent Count: ${player.patentCount}`, 10);
        yPos += 5;
      });
    }

    // White Space
    if (result.whiteSpaceAnalysis) {
      addSection('White Space Analysis', result.whiteSpaceAnalysis);
    }

    // Valuation
    if (result.patentValuation) {
      addSection('Patent Valuation', `${result.patentValuation.valuation}\n\n${result.patentValuation.justification}`);
    }

    // Citations
    if (result.citations && result.citations.length > 0) {
      addSection('Citations', result.citations.map(c => `[${c.id}] ${c.text}`).join('\n'));
    }

    pdf.save(`patent-report-${query.replace(/\s+/g, '-')}.pdf`);
  };

  // Export full report as Word
  const handleExportFullReportWord = async () => {
    if (!result) return;

    const children: Paragraph[] = [];

    // Title
    children.push(new Paragraph({
      children: [new TextRun({ text: `Patent Intelligence Report: ${query}`, bold: true, size: 32 })],
      heading: HeadingLevel.TITLE,
    }));
    children.push(new Paragraph({
      children: [new TextRun({ text: `Generated: ${new Date().toLocaleString()}`, size: 20 })],
    }));
    children.push(new Paragraph({ text: '' }));

    // Summary
    if (result.summary) {
      children.push(new Paragraph({
        children: [new TextRun({ text: 'Executive Summary', bold: true, size: 28 })],
        heading: HeadingLevel.HEADING_1,
      }));
      children.push(new Paragraph({ children: [new TextRun(result.summary)] }));
      children.push(new Paragraph({ text: '' }));
    }

    // SWOT
    if (result.swot) {
      children.push(new Paragraph({
        children: [new TextRun({ text: 'SWOT Analysis', bold: true, size: 28 })],
        heading: HeadingLevel.HEADING_1,
      }));

      children.push(new Paragraph({ children: [new TextRun({ text: 'Strengths', bold: true })] }));
      result.swot.strengths.forEach(s => children.push(new Paragraph({ text: `• ${s}` })));

      children.push(new Paragraph({ children: [new TextRun({ text: 'Weaknesses', bold: true })] }));
      result.swot.weaknesses.forEach(w => children.push(new Paragraph({ text: `• ${w}` })));

      children.push(new Paragraph({ children: [new TextRun({ text: 'Opportunities', bold: true })] }));
      result.swot.opportunities.forEach(o => children.push(new Paragraph({ text: `• ${o}` })));

      children.push(new Paragraph({ children: [new TextRun({ text: 'Threats', bold: true })] }));
      result.swot.threats.forEach(t => children.push(new Paragraph({ text: `• ${t}` })));
      children.push(new Paragraph({ text: '' }));
    }

    // Key Players
    if (result.keyPlayers && result.keyPlayers.length > 0) {
      children.push(new Paragraph({
        children: [new TextRun({ text: 'Key Players', bold: true, size: 28 })],
        heading: HeadingLevel.HEADING_1,
      }));
      result.keyPlayers.forEach(player => {
        children.push(new Paragraph({ children: [new TextRun({ text: `${player.name} (${player.type})`, bold: true })] }));
        children.push(new Paragraph({ text: player.profile }));
        children.push(new Paragraph({ text: `Patent Count: ${player.patentCount}` }));
        children.push(new Paragraph({ text: '' }));
      });
    }

    // White Space
    if (result.whiteSpaceAnalysis) {
      children.push(new Paragraph({
        children: [new TextRun({ text: 'White Space Analysis', bold: true, size: 28 })],
        heading: HeadingLevel.HEADING_1,
      }));
      children.push(new Paragraph({ text: result.whiteSpaceAnalysis }));
      children.push(new Paragraph({ text: '' }));
    }

    // Valuation
    if (result.patentValuation) {
      children.push(new Paragraph({
        children: [new TextRun({ text: 'Patent Valuation', bold: true, size: 28 })],
        heading: HeadingLevel.HEADING_1,
      }));
      children.push(new Paragraph({ children: [new TextRun({ text: result.patentValuation.valuation, bold: true, size: 24 })] }));
      children.push(new Paragraph({ text: result.patentValuation.justification }));
    }

    const doc = new Document({ sections: [{ children }] });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patent-report-${query.replace(/\s+/g, '-')}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportAsPdf = async () => {
    const input = document.getElementById('results-view');
    if (input) {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;
      const canvas = await html2canvas(input);
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF();
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('research-report.pdf');
    }
  };

  const handleExportAsWord = () => {
    if (result) {
      const doc = new Document({
        sections: [{
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: "Intelligence Summary",
                  bold: true,
                  size: 28,
                }),
              ],
            }),
            new Paragraph({
              children: [new TextRun(result.summary)],
            }),
          ],
        }],
      });

      Packer.toBlob(doc).then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'research-report.docx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }
  };

  const filteredKeyPlayers = selectedEntity ? result?.keyPlayers?.filter(p => p.name === selectedEntity) : result?.keyPlayers;
  const filteredTrendData = selectedEntity ? result?.trendData : result?.trendData; // This needs more work

  return (
    <>
      <main className="flex-1 flex flex-col p-4 gap-4 overflow-hidden min-h-0">
        <div className="relative group shrink-0">
          <form onSubmit={handleSearch} className="flex items-center border border-bloomberg-amber bg-black/50 backdrop-blur-sm p-3 gap-3 flex-wrap">
            <ChevronRight className="text-bloomberg-amber animate-pulse" />
            <div className="flex-1 relative min-w-[200px]">
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Enter patent query, technology sector, or company code..."
                className="w-full bg-transparent border-none outline-none placeholder:text-bloomberg-amber/30 text-lg"
                autoFocus
              />
              {/* Search suggestions dropdown */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-black border border-bloomberg-amber/50 z-50 max-h-48 overflow-y-auto">
                  {filteredSuggestions.map((suggestion, i) => (
                    <button
                      key={i}
                      type="button"
                      className="block w-full text-left px-3 py-2 text-sm hover:bg-bloomberg-amber/10 transition-colors"
                      onMouseDown={() => { setQuery(suggestion); setShowSuggestions(false); }}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs pr-4">
              <input
                type="checkbox"
                id="deep-search"
                checked={deepSearch}
                onChange={(e) => setDeepSearch(e.target.checked)}
                className="form-checkbox bg-black border-bloomberg-amber text-bloomberg-amber focus:ring-bloomberg-amber"
              />
              <label htmlFor="deep-search" className="cursor-pointer">Deep Search</label>
            </div>
            {/* Bookmark button */}
            <button
              type="button"
              onClick={handleBookmark}
              className="p-1.5 hover:bg-bloomberg-amber/10 transition-colors"
              title={isBookmarked ? "Remove bookmark" : "Bookmark this search"}
            >
              {isBookmarked ? <BookmarkCheck size={18} className="text-bloomberg-amber" /> : <Bookmark size={18} className="text-bloomberg-amber/60" />}
            </button>
            {/* Share URL button */}
            <button
              type="button"
              onClick={handleShareUrl}
              className="p-1.5 hover:bg-bloomberg-amber/10 transition-colors"
              title="Copy shareable URL"
            >
              {showShareMessage ? <Check size={18} className="text-bloomberg-green" /> : <Share2 size={18} className="text-bloomberg-amber/60" />}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="hover:bg-bloomberg-amber hover:text-black px-4 py-1.5 border border-bloomberg-amber transition-colors disabled:opacity-50 hover-lift"
            >
              {isLoading ? "Searching..." : "Search"}
            </button>
          </form>

          {/* History and Bookmarks row */}
          <div className="flex justify-between items-start mt-2 gap-4 flex-wrap">
            <div className="flex gap-3 text-xs opacity-60 flex-wrap items-center">
              {history.length > 0 && (
                <>
                  <span className="text-muted-foreground">History:</span>
                  {history.slice(0, 5).map((h, i) => (
                    <button key={i} onClick={() => { setQuery(h); }} className="hover:underline hover:text-bloomberg-amber">[{h}]</button>
                  ))}
                </>
              )}
              {bookmarks.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setShowBookmarks(!showBookmarks)}
                    className="flex items-center gap-1 hover:text-bloomberg-amber"
                  >
                    <Bookmark size={12} /> Saved ({bookmarks.length})
                  </button>
                  {showBookmarks && (
                    <div className="absolute top-full left-0 mt-1 bg-black border border-bloomberg-amber/50 z-50 min-w-[200px] max-h-48 overflow-y-auto">
                      {bookmarks.map((b) => (
                        <button
                          key={b.id}
                          className="block w-full text-left px-3 py-2 text-sm hover:bg-bloomberg-amber/10 transition-colors"
                          onClick={() => loadBookmark(b)}
                        >
                          <div className="font-medium">{b.query}</div>
                          <div className="text-xs text-muted-foreground">{new Date(b.savedAt).toLocaleDateString()}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={() => setAdvancedSearchVisible(!advancedSearchVisible)}
              className="text-xs hover:underline text-bloomberg-amber/60"
            >
              {advancedSearchVisible ? 'Hide Advanced Filters' : 'Show Advanced Filters'}
            </button>
          </div>

          {advancedSearchVisible && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-4 border border-bloomberg-amber/30 mt-2"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block mb-1 text-muted-foreground text-xs">Date Range</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                      className="bg-black border border-bloomberg-amber/50 p-2 w-full focus:ring-bloomberg-amber"
                    />
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                      className="bg-black border border-bloomberg-amber/50 p-2 w-full focus:ring-bloomberg-amber"
                    />
                  </div>
                </div>
                <div>
                  <label className="block mb-1 text-muted-foreground text-xs">Patent Office</label>
                  <select
                    value={patentOffice}
                    onChange={(e) => setPatentOffice(e.target.value)}
                    className="bg-black border border-bloomberg-amber/50 p-2 w-full focus:ring-bloomberg-amber"
                  >
                    <option value="">All Offices</option>
                    <option value="USPTO">USPTO (United States)</option>
                    <option value="EPO">EPO (Europe)</option>
                    <option value="WIPO">WIPO (World)</option>
                    <option value="CNIPA">CNIPA (China)</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div className="flex-1 flex flex-col lg:flex-row gap-4 overflow-hidden min-h-0">
          <div id="results-view" className={`border border-bloomberg-amber p-4 overflow-y-auto custom-scrollbar relative transition-all ${sidebarCollapsed ? 'flex-1' : 'flex-[2]'}`}>
            {/* Export toolbar */}
            <div className="absolute top-0 right-0 p-2 flex gap-2 opacity-60 hover:opacity-100 items-center transition-opacity">
              <button onClick={handleShare} className="hover:text-bloomberg-amber" aria-label="Copy summary">
                <Copy size={16} />
              </button>
              <button onClick={handleDownload} className="hover:text-bloomberg-amber" aria-label="Download summary">
                <Download size={16} />
              </button>
              <span className="text-xs text-muted-foreground">|</span>
              <button onClick={handleExportAsPdf} className="text-xs hover:underline">PDF</button>
              <button onClick={handleExportAsWord} className="text-xs hover:underline">Word</button>
              <span className="text-xs text-muted-foreground">|</span>
              <button onClick={handleExportFullReportPdf} className="text-xs hover:underline text-bloomberg-cyan">Full PDF</button>
              <button onClick={handleExportFullReportWord} className="text-xs hover:underline text-bloomberg-cyan">Full Word</button>
            </div>

            {!result && !isLoading && (
              <div className="h-full flex flex-col items-center justify-center opacity-30 text-center gap-4 py-16">
                <Radio size={64} className="animate-pulse" />
                <div className="max-w-md space-y-2">
                  <p className="text-lg">Ready for Search</p>
                  <p className="text-sm text-muted-foreground">Enter a query above to begin patent intelligence retrieval</p>
                </div>
              </div>
            )}

            {isLoading && (
              <div className="space-y-6 py-8">
                {/* Loading progress indicator */}
                <div className="max-w-md mx-auto">
                  <div className="space-y-4">
                    {LOADING_STEPS.map((step, i) => (
                      <div key={i} className={`flex items-center gap-3 transition-opacity ${i <= loadingStep ? 'opacity-100' : 'opacity-30'}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border ${i < loadingStep ? 'bg-bloomberg-green border-bloomberg-green text-black' : i === loadingStep ? 'border-bloomberg-amber animate-pulse' : 'border-bloomberg-amber/30'}`}>
                          {i < loadingStep ? '✓' : i + 1}
                        </div>
                        <span className={`text-sm ${i === loadingStep ? 'text-bloomberg-amber' : ''}`}>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Skeleton for preview */}
                <div className="space-y-3 pt-4 border-t border-bloomberg-amber/20 mt-8">
                  <div className="skeleton h-4 w-full"></div>
                  <div className="skeleton h-4 w-5/6"></div>
                  <div className="skeleton h-4 w-4/6"></div>
                </div>
              </div>
            )}

            {result && !isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div>
                  {/* View tabs - simplified with better wrapping */}
                  <div className="flex flex-wrap gap-2 border-b border-bloomberg-amber mb-4 pb-3">
                    <button
                      onClick={() => setView('summary')}
                      className={`px-3 py-1.5 text-sm transition-colors ${view === 'summary' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      Summary
                    </button>
                    <button
                      onClick={() => setView('graph')}
                      disabled={!result?.knowledgeGraph}
                      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${view === 'graph' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      Graph
                    </button>
                    <button
                      onClick={() => setView('trends')}
                      disabled={!result?.trendData}
                      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${view === 'trends' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      Trends
                    </button>
                    <button
                      onClick={() => setView('swot')}
                      disabled={!result?.swot}
                      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${view === 'swot' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      SWOT
                    </button>
                    <button
                      onClick={() => setView('keyPlayers')}
                      disabled={!result?.keyPlayers}
                      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${view === 'keyPlayers' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      Key Players
                    </button>
                    <button
                      onClick={() => setView('whiteSpace')}
                      disabled={!result?.whiteSpaceAnalysis}
                      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${view === 'whiteSpace' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      White Space
                    </button>
                    <button
                      onClick={() => setView('valuation')}
                      disabled={!result?.patentValuation}
                      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${view === 'valuation' ? 'bg-bloomberg-amber text-black font-bold' : 'border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'}`}
                    >
                      Valuation
                    </button>
                  </div>
                  {view === 'summary' ? (
                    <div className="relative">
                      <button
                        onClick={() => copySection('summary', result.summary || '')}
                        className="absolute top-0 right-0 p-1 opacity-40 hover:opacity-100"
                        title="Copy summary"
                      >
                        {copiedSection === 'summary' ? <Check size={14} className="text-bloomberg-green" /> : <Copy size={14} />}
                      </button>
                      <div className="whitespace-pre-wrap leading-relaxed pr-8">
                        {result.summary && formatSummary(result.summary)}
                      </div>
                    </div>
                  ) : view === 'graph' && result.knowledgeGraph ? (
                    <KnowledgeGraph data={result.knowledgeGraph} onNodeClick={setSelectedEntity} />
                  ) : view === 'trends' ? (
                    result.trendData && (
                      <ChartContainer config={{
                        count: {
                          label: "Count",
                          color: "#f5a623",
                        },
                      }}>
                        <BarChart data={result.trendData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                          <CartesianGrid vertical={false} />
                          <XAxis dataKey="year" tickLine={false} tickMargin={10} axisLine={false} />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="count" fill="var(--color-count)" radius={4} />
                        </BarChart>
                      </ChartContainer>
                    )
                  ) : view === 'swot' ? (
                    result.swot && (
                      <div className="relative">
                        <button
                          onClick={() => copySection('swot', `Strengths:\n${result.swot!.strengths.join('\n')}\n\nWeaknesses:\n${result.swot!.weaknesses.join('\n')}\n\nOpportunities:\n${result.swot!.opportunities.join('\n')}\n\nThreats:\n${result.swot!.threats.join('\n')}`)}
                          className="absolute top-0 right-0 p-1 opacity-40 hover:opacity-100 z-10"
                          title="Copy SWOT"
                        >
                          {copiedSection === 'swot' ? <Check size={14} className="text-bloomberg-green" /> : <Copy size={14} />}
                        </button>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="border border-bloomberg-green/50 p-4">
                            <h3 className="text-lg font-bold text-bloomberg-green mb-2">Strengths</h3>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                              {result.swot.strengths.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                          </div>
                          <div className="border border-bloomberg-red/50 p-4">
                            <h3 className="text-lg font-bold text-bloomberg-red mb-2">Weaknesses</h3>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                              {result.swot.weaknesses.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                          </div>
                          <div className="border border-bloomberg-cyan/50 p-4">
                            <h3 className="text-lg font-bold text-bloomberg-cyan mb-2">Opportunities</h3>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                              {result.swot.opportunities.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                          </div>
                          <div className="border border-yellow-500/50 p-4">
                            <h3 className="text-lg font-bold text-yellow-500 mb-2">Threats</h3>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                              {result.swot.threats.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )
                  ) : view === 'keyPlayers' ? (
                    filteredKeyPlayers && (
                      <div className="space-y-4">
                        {filteredKeyPlayers.map((player, i) => (
                          <div key={i} className="p-4 border border-bloomberg-amber/30">
                            <div className="flex justify-between items-center">
                              <h3 className="text-lg font-bold">{player.name}</h3>
                              <span className="text-xs opacity-60">{player.type}</span>
                            </div>
                            <p className="text-sm mt-2">{player.profile}</p>
                            <p className="text-xs opacity-60 mt-2">Patent Count: {player.patentCount}</p>
                          </div>
                        ))}
                      </div>
                    )
                  ) : view === 'whiteSpace' ? (
                    result.whiteSpaceAnalysis && (
                      <div className="whitespace-pre-wrap leading-relaxed">
                        {result.whiteSpaceAnalysis}
                      </div>
                    )
                  ) : (
                    result.patentValuation && (
                      <div>
                        <h3 className="text-lg font-bold">Patent Valuation</h3>
                        <p className="text-2xl font-bold">{result.patentValuation.valuation}</p>
                        <p className="text-sm mt-2">{result.patentValuation.justification}</p>
                      </div>
                    )
                  )}
                </div>

                {result.citations && result.citations.length > 0 && (
                  <div>
                    <div className="flex justify-between items-center mt-6">
                      <h3 className="text-sm font-bold text-muted-foreground">Cited References</h3>
                      <button
                        onClick={handleDownloadBibtex}
                        className="text-xs hover:underline disabled:opacity-50 disabled:cursor-not-allowed text-bloomberg-cyan"
                        disabled={!result?.bibtex}
                      >
                        Download BibTeX
                      </button>
                    </div>
                    <ul className="space-y-2 text-xs">
                      {result.citations.map((cite, i) => (
                        <li 
                          key={i} 
                          className={`flex gap-2 cursor-pointer ${hoveredCitation === cite.id ? 'bg-bloomberg-amber/10' : ''}`}
                          onMouseEnter={() => setHoveredCitation(cite.id)}
                          onMouseLeave={() => setHoveredCitation(null)}
                          onClick={() => {
                            setClickedCitation(cite.id);
                            setTimeout(() => setClickedCitation(null), 1000); // Reset after animation
                          }}
                        >
                          <span className="text-bloomberg-cyan">[{cite.id}]</span>
                          <span>{cite.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>
            )}
          </div>

          {/* Collapsible sidebar */}
          <div className={`flex flex-col gap-4 min-h-0 overflow-y-auto custom-scrollbar transition-all ${sidebarCollapsed ? 'w-10' : 'flex-1 lg:w-96'}`}>
            {/* Collapse toggle */}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="self-start p-2 hover:bg-bloomberg-amber/10 transition-colors border border-bloomberg-amber/30"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
            </button>

            {!sidebarCollapsed && (
              <>
                <div className="border border-bloomberg-amber p-4 shrink-0">
                  <h3 className="text-sm font-bold mb-3 border-b border-bloomberg-amber pb-2 flex items-center gap-2">
                    <Activity size={14} /> Metrics
                  </h3>
              <div className="space-y-3">
                {(result?.keyData || [
                  { label: "Market Impact", value: "---" },
                  { label: "Legal Risk", value: "---" },
                  { label: "Litigation Prob", value: "---" }
                ]).map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className={item.value === "HIGH" ? "text-bloomberg-red font-bold" : item.value === "---" ? "text-muted-foreground" : "text-bloomberg-green font-bold"}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex-1 border border-bloomberg-amber p-4 min-h-0">
              <h3 className="text-sm font-bold mb-3 border-b border-bloomberg-amber pb-2 flex items-center gap-2">
                <Search size={14} /> Source Documents
              </h3>
              <div className="space-y-3">
                {result?.sources && result.sources.length > 0 ? (
                  result.sources.map((source, i) => (
                    <div key={i} className="p-3 border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10 transition-colors hover-lift">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`block cursor-pointer ${clickedCitation === String(i + 1) ? 'blink-animation' : ''}`}
                      >
                        <div className="text-xs text-bloomberg-cyan mb-1 truncate">{source.url}</div>
                        <div className="text-sm font-bold mb-1">{source.title}</div>
                        <div className="text-xs text-muted-foreground line-clamp-2">{source.snippet}</div>
                      </a>
                      <div className="flex gap-3 mt-2 pt-2 border-t border-bloomberg-amber/20">
                        <button onClick={() => handleSummarize(source.url)} className="text-xs hover:underline text-bloomberg-cyan">Summarize</button>
                        {source.type === 'patent' && <button onClick={() => handleAnalyzeClaims(source.url)} className="text-xs hover:underline text-bloomberg-cyan">Analyze Claims</button>}
                        {source.type === 'article' && <button onClick={() => handleExtractData(source.url)} className="text-xs hover:underline text-bloomberg-cyan">Extract Data</button>}
                      </div>
                    </div>
                  ))
                ) : !isLoading && (
                  <div className="text-center text-sm text-muted-foreground py-10 opacity-50">No sources loaded</div>
                )}
              </div>
            </div>
              </>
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