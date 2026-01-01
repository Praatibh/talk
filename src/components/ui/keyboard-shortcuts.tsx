"use client";

import * as React from "react";
import { Keyboard, X } from "lucide-react";
import { cn } from "@/lib/utils";

const shortcuts = [
  { keys: ["/"], description: "Focus search input" },
  { keys: ["Ctrl", "Enter"], description: "Execute search" },
  { keys: ["Alt", "F"], description: "Toggle advanced filters" },
  { keys: ["Alt", "G"], description: "Toggle knowledge graph" },
  { keys: ["Esc"], description: "Close dialogs/modals" },
];

interface KeyboardShortcutsProps {
  className?: string;
}

export function KeyboardShortcutsButton({ className }: KeyboardShortcutsProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn(
          "p-2 hover:bg-bloomberg-amber/10 rounded transition-colors tooltip",
          className
        )}
        data-tooltip="Keyboard shortcuts"
        aria-label="Show keyboard shortcuts"
      >
        <Keyboard size={16} className="text-bloomberg-amber" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-[#0a0a0a] border border-bloomberg-amber p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-bloomberg-amber flex items-center gap-2">
                <Keyboard size={20} />
                Keyboard Shortcuts
              </h2>
              <button
                onClick={() => setOpen(false)}
                className="p-1 hover:bg-bloomberg-amber/10 rounded transition-colors"
                aria-label="Close"
              >
                <X size={18} className="text-bloomberg-amber" />
              </button>
            </div>

            <div className="space-y-3">
              {shortcuts.map((shortcut, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {shortcut.description}
                  </span>
                  <div className="flex items-center gap-1">
                    {shortcut.keys.map((key, j) => (
                      <React.Fragment key={j}>
                        <kbd className="px-2 py-1 text-xs bg-muted border border-bloomberg-amber/30 rounded text-bloomberg-amber">
                          {key}
                        </kbd>
                        {j < shortcut.keys.length - 1 && (
                          <span className="text-muted-foreground text-xs">+</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Press <kbd className="px-1 py-0.5 bg-muted border border-bloomberg-amber/30 rounded text-bloomberg-amber">Esc</kbd> to close this dialog
            </p>
          </div>
        </div>
      )}
    </>
  );
}
