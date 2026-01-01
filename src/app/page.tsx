"use client";

import { useState, useEffect } from "react";
import { Terminal, Shield, Database, Menu, ChevronDown } from "lucide-react";
import SearchView from "@/components/SearchView";
import ComparisonView from "@/components/ComparisonView";
import { TrendsView } from "@/components/TrendsView";
import { KeyboardShortcutsButton } from "@/components/ui/keyboard-shortcuts";
import { MobileDrawer } from "@/components/ui/mobile-drawer";

type ViewMode = 'search' | 'comparison' | 'trends';

const modeLabels: Record<ViewMode, string> = {
  search: 'Search',
  comparison: 'Compare',
  trends: 'Trends',
};

export default function BloombergPatents() {
  const [mode, setMode] = useState<ViewMode>('search');
  const [currentTime, setCurrentTime] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("en-US", { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setModeDropdownOpen(false);
    if (modeDropdownOpen) {
      document.addEventListener('click', handleClickOutside);
    }
    return () => document.removeEventListener('click', handleClickOutside);
  }, [modeDropdownOpen]);

  const renderView = () => {
    switch (mode) {
      case 'search':
        return <SearchView />;
      case 'comparison':
        return <ComparisonView />;
      case 'trends':
        return <TrendsView />;
      default:
        return <SearchView />;
    }
  };

  const handleModeChange = (newMode: ViewMode) => {
    setMode(newMode);
    setModeDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex flex-col min-h-screen font-mono bg-background text-bloomberg-amber selection:bg-bloomberg-amber selection:text-black">
      <header className="flex items-center justify-between px-4 py-2 text-sm border-b-2 border-bloomberg-amber shrink-0">
        <div className="flex items-center gap-4">
          {/* Mobile menu button */}
          <button
            className="lg:hidden p-1 hover:bg-bloomberg-amber/10 rounded"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} className="text-bloomberg-amber" />
          </button>

          <span className="font-bold border px-2 py-0.5 border-bloomberg-amber text-base">The Talk</span>

          {/* Desktop status indicators */}
          <div className="hidden lg:flex gap-4 opacity-80 text-xs">
            <span className="flex items-center gap-1"><Terminal size={12} /> Terminal: Active</span>
            <span className="flex items-center gap-1 text-bloomberg-green"><Shield size={12} /> Secure</span>
            <span className="flex items-center gap-1"><Database size={12} /> DB: Patents</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Mode selector - Desktop */}
          <div className="hidden md:flex items-center gap-2">
            {(Object.keys(modeLabels) as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                className={`px-3 py-1.5 text-sm transition-colors hover-lift ${
                  mode === m
                    ? 'bg-bloomberg-amber text-black font-bold'
                    : 'hover:bg-bloomberg-amber/10'
                }`}
              >
                {modeLabels[m]}
              </button>
            ))}
          </div>

          {/* Mode selector - Mobile dropdown */}
          <div className="relative md:hidden tab-dropdown">
            <button
              onClick={(e) => { e.stopPropagation(); setModeDropdownOpen(!modeDropdownOpen); }}
              className="flex items-center gap-1 px-2 py-1 border border-bloomberg-amber text-sm"
            >
              {modeLabels[mode]}
              <ChevronDown size={14} />
            </button>
            {modeDropdownOpen && (
              <div className="tab-dropdown-menu">
                {(Object.keys(modeLabels) as ViewMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => handleModeChange(m)}
                    className={`block w-full text-left px-3 py-2 text-sm ${
                      mode === m ? 'bg-bloomberg-amber text-black' : 'hover:bg-bloomberg-amber/10'
                    }`}
                  >
                    {modeLabels[m]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stock ticker - Desktop only */}
          <div className="hidden xl:flex gap-4 text-xs">
            <span className="text-bloomberg-green">AAPL: +1.24%</span>
            <span className="text-bloomberg-red">TSLA: -0.82%</span>
            <span className="text-bloomberg-cyan">GOOGL: +2.10%</span>
          </div>

          {/* Keyboard shortcuts button */}
          <KeyboardShortcutsButton />

          <span className="font-bold text-sm">{currentTime}</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        {renderView()}
      </main>

      <footer className="h-7 bg-bloomberg-amber text-black flex items-center overflow-hidden text-xs font-bold shrink-0">
        <div className="flex animate-infinite-scroll whitespace-nowrap gap-8 items-center px-4">
          <span>The Talk v1.0.4 - Patent Intelligence Terminal</span>
          <span className="flex items-center gap-1">Live Feed</span>
          <span>US PAT 11,452,190 - Google LLC</span>
          <span>US PAT 10,924,561 - Apple Inc</span>
        </div>
      </footer>

      {/* Mobile drawer for navigation */}
      <MobileDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Navigation"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-xs text-muted-foreground mb-2">View Mode</h3>
            {(Object.keys(modeLabels) as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                className={`block w-full text-left px-3 py-2 border transition-colors ${
                  mode === m
                    ? 'bg-bloomberg-amber text-black border-bloomberg-amber'
                    : 'border-bloomberg-amber/30 hover:bg-bloomberg-amber/10'
                }`}
              >
                {modeLabels[m]}
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-bloomberg-amber/30">
            <h3 className="text-xs text-muted-foreground mb-2">Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Terminal size={14} />
                <span>Terminal: Active</span>
              </div>
              <div className="flex items-center gap-2 text-bloomberg-green">
                <Shield size={14} />
                <span>Secure Connection</span>
              </div>
              <div className="flex items-center gap-2">
                <Database size={14} />
                <span>Patents Database</span>
              </div>
            </div>
          </div>
        </div>
      </MobileDrawer>
    </div>
  );
}
