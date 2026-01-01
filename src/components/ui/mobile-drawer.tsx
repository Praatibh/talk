"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  side?: "left" | "right";
}

export function MobileDrawer({
  open,
  onClose,
  children,
  title,
  side = "right",
}: MobileDrawerProps) {
  // Close on escape key
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 drawer-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        className={cn(
          "fixed inset-y-0 w-[85vw] max-w-sm bg-[#0a0a0a] border-bloomberg-amber shadow-xl flex flex-col",
          side === "right" ? "right-0 border-l" : "left-0 border-r",
          "animate-in",
          side === "right" ? "slide-in-from-right" : "slide-in-from-left"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-bloomberg-amber">
          {title && (
            <h2 className="text-lg font-bold text-bloomberg-amber">{title}</h2>
          )}
          <button
            onClick={onClose}
            className="p-2 hover:bg-bloomberg-amber/10 rounded transition-colors ml-auto"
            aria-label="Close drawer"
          >
            <X size={20} className="text-bloomberg-amber" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
}
