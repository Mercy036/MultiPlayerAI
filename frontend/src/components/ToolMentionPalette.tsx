"use client";

import React, { useState, useEffect, useRef } from "react";
import { GLOBAL_TOOL_REGISTRY } from "../config/toolRegistry";
import { SPECIALIZED_AGENT_REGISTRY, SpecializedAgentTool } from "../config/specializedAgents";
import {
  Activity,
  Database,
  GitPullRequest,
  FileText,
  Sliders,
  ShieldCheck,
  Radio,
  Terminal,
  CornerDownLeft,
  Sparkles,
  SearchCheck,
  TrendingUp,
  History,
  AlertTriangle,
  FileCheck,
  GitCompare,
  FileSpreadsheet,
  Layers,
  Paperclip,
  Wrench,
  Map,
  Package,
  Network,
  BarChart2,
  Truck,
  CalendarDays,
  CalendarRange
} from "lucide-react";

export type UnifiedPaletteItem = {
  id: string;
  command: string;
  name: string;
  category: string;
  description: string;
  iconName: string;
  color?: string;
  sampleAttachment?: string;
  isSpecialized?: boolean;
};

interface ToolMentionPaletteProps {
  isOpen: boolean;
  searchQuery: string;
  userRole: string;
  userCanEdit?: boolean;
  onSelectTool: (item: UnifiedPaletteItem) => void;
  onClose: () => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Activity,
  Database,
  GitPullRequest,
  FileText,
  Sliders,
  ShieldCheck,
  Radio,
  Terminal,
  Sparkles,
  SearchCheck,
  TrendingUp,
  History,
  AlertTriangle,
  FileCheck,
  GitCompare,
  FileSpreadsheet,
  Wrench,
  Map,
  Package,
  Network,
  BarChart2,
  Truck,
  CalendarDays,
  CalendarRange
};

export function ToolMentionPalette({
  isOpen,
  searchQuery,
  userRole,
  userCanEdit = true,
  onSelectTool,
  onClose,
}: ToolMentionPaletteProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"ALL" | "AGENTS" | "MAINTENANCE" | "PLANNING" | "LOGISTICS" | "TOOLS">("ALL");
  const listRef = useRef<HTMLDivElement>(null);

  // Combine canonical tools and specialized failure-analysis agents
  const allItems: UnifiedPaletteItem[] = [
    ...SPECIALIZED_AGENT_REGISTRY.map((a) => ({
      id: a.id,
      command: a.command,
      name: a.name,
      category: a.category,
      description: a.description,
      iconName: a.iconName,
      color: a.color,
      sampleAttachment: a.sampleAttachment,
      isSpecialized: true
    })),
    ...GLOBAL_TOOL_REGISTRY.map((t) => ({
      id: t.id,
      command: t.command,
      name: t.name,
      category: t.category,
      description: t.description,
      iconName: t.iconName,
      isSpecialized: false
    }))
  ];

  const cleanQuery = searchQuery.startsWith("@")
    ? searchQuery.slice(1).toLowerCase().trim()
    : searchQuery.toLowerCase().trim();

  const filteredItems = allItems.filter((item) => {
    if (activeTab === "AGENTS" && !item.isSpecialized && item.id !== "gemini-ai") return false;
    if (activeTab === "TOOLS" && item.isSpecialized) return false;
    if (activeTab === "MAINTENANCE" && item.category !== "maintenance") return false;
    if (activeTab === "PLANNING" && item.category !== "planning") return false;
    if (activeTab === "LOGISTICS" && item.category !== "logistics") return false;

    if (!cleanQuery) return true;
    return (
      item.name.toLowerCase().includes(cleanQuery) ||
      item.command.toLowerCase().includes(cleanQuery) ||
      item.description.toLowerCase().includes(cleanQuery) ||
      item.category.toLowerCase().includes(cleanQuery)
    );
  });

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery, activeTab]);

  useEffect(() => {
    if (listRef.current && listRef.current.children[selectedIndex]) {
      const activeEl = listRef.current.children[selectedIndex] as HTMLElement;
      activeEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedIndex]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredItems.length > 0 ? (prev + 1) % filteredItems.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredItems.length > 0
            ? (prev - 1 + filteredItems.length) % filteredItems.length
            : 0
        );
      } else if (e.key === "Enter" && filteredItems.length > 0) {
        e.preventDefault();
        onSelectTool(filteredItems[selectedIndex]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, filteredItems, onSelectTool, onClose]);

  if (!isOpen) return null;

  return (
    <div className="absolute bottom-full left-0 mb-3 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 w-full max-w-xl">
      <div className="bg-[#1e1f20] rounded-2xl shadow-2xl overflow-hidden border border-[#3c4043]">
        
        {/* Palette Header */}
        <div className="px-4 py-3 bg-[#28292a] border-b border-[#3c4043] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#8ab4f8]" />
            <span className="text-xs font-semibold text-white">Invoke AI Agent or Operational Tool</span>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-[#1e1f20] p-0.5 rounded-full border border-[#3c4043] flex-wrap">
            {(["ALL", "AGENTS", "MAINTENANCE", "PLANNING", "LOGISTICS", "TOOLS"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-medium transition-all ${
                  activeTab === tab
                    ? "bg-[#1a73e8] text-white shadow-sm"
                    : "text-[#8e918f] hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* List of Agents and Tools */}
        <div
          ref={listRef}
          className="max-h-80 overflow-y-auto p-2 space-y-1"
        >
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-[#8e918f] text-xs">
              No matching agents or tools found for "{cleanQuery}"
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const isSelected = index === selectedIndex;
              const IconComp = ICON_MAP[item.iconName] || Terminal;

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectTool(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? "bg-[#1a3b68] text-white border border-[#8ab4f8]/50 shadow-md"
                      : "text-[#c4c7c5] hover:bg-[#28292a] border border-transparent"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? "bg-[#8ab4f8] text-[#131314] border-white font-bold shadow-sm"
                        : "bg-[#28292a] border-[#3c4043] text-[#8ab4f8]"
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-mono font-semibold ${isSelected ? "text-white" : "text-[#e3e3e3]"}`}>
                          {item.command}
                        </span>
                        <span className="text-[11px] text-[#c4c7c5] truncate font-medium">
                          {item.name}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full uppercase font-mono font-medium ${
                          item.isSpecialized
                            ? "bg-[#3c1e5a] text-[#c58af9] border border-[#c58af9]/30"
                            : "bg-[#1e1f20] text-[#8ab4f8] border border-[#8ab4f8]/30"
                        }`}
                      >
                        {item.category}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#8e918f] leading-snug line-clamp-1 mt-1">
                      {item.description}
                    </p>

                    {item.sampleAttachment && (
                      <div className="flex items-center gap-1 text-[10px] text-[#8ab4f8]/80 mt-1">
                        <Paperclip className="w-3 h-3" />
                        <span className="truncate">Context Support: {item.sampleAttachment}</span>
                      </div>
                    )}
                  </div>

                  {isSelected && (
                    <CornerDownLeft className="w-4 h-4 text-[#8ab4f8] shrink-0 self-center" />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-[#28292a] border-t border-[#3c4043] flex items-center justify-between text-[11px] text-[#8e918f]">
          <div className="flex items-center gap-2">
            <span>{filteredItems.length} options available</span>
            <span>·</span>
            <span className="text-[#8ab4f8]">Injects Room Context</span>
          </div>
          <div className="flex items-center gap-1 font-mono text-[10px]">
            <span className="px-1 py-0.2 rounded bg-[#1e1f20] border border-[#3c4043]">↑↓</span>
            <span>nav</span>
            <span className="px-1 py-0.2 rounded bg-[#1e1f20] border border-[#3c4043] ml-1">↵</span>
            <span>insert</span>
          </div>
        </div>

      </div>
    </div>
  );
}
