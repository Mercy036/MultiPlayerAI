"use client";

import React from "react";
import { Clock, ArrowLeftRight, Sparkles } from "lucide-react";

interface HeaderProps {
  currentShift?: string;
  onOpenHandover?: () => void;
}

export function Header({ currentShift = "Shift A (10:00 - 14:00 IST)", onOpenHandover }: HeaderProps) {
  return (
    <header className="bg-[#1e1f20] mx-5 mt-3 mb-2 rounded-2xl h-14 border border-[#2d2f31] flex items-center justify-between px-5 sticky top-3 z-30 select-none shadow-sm">
      {/* Left: Breadcrumbs & Incident Badge */}
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-2 text-xs text-[#8e918f]">
          <span className="text-[#c4c7c5] font-medium">Google Workspace</span>
          <span>/</span>
          <span className="text-[#8ab4f8] font-medium">Incident INC-9924-A</span>
        </div>

        {/* Live Incident Status Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-[#5c1d1d]/40 border border-[#f28b82]/30 rounded-full">
          <span className="w-2 h-2 rounded-full bg-[#f28b82] animate-pulse"></span>
          <span className="text-[11px] font-medium text-[#f28b82]">
            CRITICAL • FIBA FAILURE (KM-142.5)
          </span>
        </div>
      </div>

      {/* Right: Shift Status & Handover Trigger */}
      <div className="flex items-center gap-3">
        {/* Shift Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-[#28292a] border border-[#3c4043] rounded-full text-xs text-[#c4c7c5]">
          <Clock className="w-3.5 h-3.5 text-[#8ab4f8]" />
          <span>{currentShift}</span>
        </div>

        {/* Shift Handover Button (Google Blue Material 3 Button) */}
        {onOpenHandover && (
          <button
            onClick={onOpenHandover}
            className="flex items-center gap-1.5 bg-[#1a73e8] hover:bg-[#1b66ca] text-white font-medium text-xs px-4 py-2 rounded-full shadow-md active:scale-95 transition-all"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Shift Handover</span>
          </button>
        )}

        {/* Live Sync Status */}
        <div className="flex items-center gap-2 text-xs text-[#81c995] bg-[#143d22]/40 border border-[#81c995]/30 px-3 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-[#81c995]"></span>
          <span className="hidden md:inline font-medium">Synced</span>
        </div>
      </div>
    </header>
  );
}
