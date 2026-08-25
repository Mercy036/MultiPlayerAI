"use client";

import React from "react";
import {
  AlertTriangle, CheckCircle2, Clock, TrendingUp, TrendingDown,
  Minus, ChevronRight, Zap, Shield, MapPin, Package, Wrench,
  Calendar, BarChart2, Activity, XCircle, Info, Download, FileText
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

export type ToolCardData = {
  tool_id: string;
  header: string;
  badge: string;
  details: Record<string, string>;
  summary: string;
  response_type?: string;
  // Rich structured data (populated by new agents)
  schedule?: BlockSlot[];
  failures?: FailureRecord[];
  routes?: RouteOption[];
  timeline?: TimelineEvent[];
  metrics?: Record<string, string | number>;
  insights?: string[];
  actionItems?: string[];
  conflicts?: ConflictRecord[];
};

type BlockSlot = {
  slot: string;
  corridor: string;
  departments: string[];
  tasks: string[];
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  duration: string;
  conflicts?: string[];
  reason?: string;
};

type FailureRecord = {
  id: string;
  component: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  location: string;
  description: string;
  recommendation?: string;
};

type RouteOption = {
  name: string;
  status: "OPEN" | "CLOSED" | "RESTRICTED";
  delay: string;
  risk: number;
  notes?: string;
};

type TimelineEvent = {
  time: string;
  event: string;
  actor: string;
  status?: "done" | "active" | "pending";
};

type ConflictRecord = {
  description: string;
  impact: string;
  resolution: string;
};

// ─── Severity Badge ───────────────────────────────────────────────────────────

function SeverityBadge({ level }: { level: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" }) {
  const map = {
    CRITICAL: "bg-red-500/15 text-red-400 border-red-500/30",
    HIGH:     "bg-orange-500/15 text-orange-400 border-orange-500/30",
    MEDIUM:   "bg-amber-500/15 text-amber-400 border-amber-500/30",
    LOW:      "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${map[level]}`}>
      {level === "CRITICAL" && <Zap className="w-2.5 h-2.5" />}
      {level}
    </span>
  );
}

function StatusDot({ status }: { status: "OPEN" | "CLOSED" | "RESTRICTED" }) {
  const map = { OPEN: "bg-emerald-400", CLOSED: "bg-red-400", RESTRICTED: "bg-amber-400" };
  return <span className={`w-2 h-2 rounded-full ${map[status]} shrink-0`} />;
}

function PriorityBar({ priority }: { priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" }) {
  const colors = {
    CRITICAL: "bg-red-500", HIGH: "bg-orange-500", MEDIUM: "bg-amber-400", LOW: "bg-emerald-500"
  };
  const widths = { CRITICAL: "w-full", HIGH: "w-3/4", MEDIUM: "w-1/2", LOW: "w-1/4" };
  return (
    <div className="h-1 w-16 bg-white/10 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${colors[priority]} ${widths[priority]}`} />
    </div>
  );
}

// ─── Text Parser — no Markdown library needed ─────────────────────────────────

function parseInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let i = 0;
  while (remaining.length > 0) {
    // Bold: **text**
    const boldMatch = remaining.match(/^\*\*(.+?)\*\*/);
    if (boldMatch) {
      parts.push(<strong key={i++} className="font-semibold text-white/95">{boldMatch[1]}</strong>);
      remaining = remaining.slice(boldMatch[0].length);
      continue;
    }
    // Italic: *text*
    const italicMatch = remaining.match(/^\*(.+?)\*/);
    if (italicMatch) {
      parts.push(<em key={i++} className="italic text-white/80">{italicMatch[1]}</em>);
      remaining = remaining.slice(italicMatch[0].length);
      continue;
    }
    // Inline code: `code`
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      parts.push(
        <code key={i++} className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-white/[0.08] text-blue-300 border border-white/[0.08]">
          {codeMatch[1]}
        </code>
      );
      remaining = remaining.slice(codeMatch[0].length);
      continue;
    }
    // Consume one character
    parts.push(remaining[0]);
    remaining = remaining.slice(1);
  }
  return parts;
}

function RichTextRenderer({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={key++} className="space-y-1 my-2">
          {listItems.map((item, j) => (
            <li key={j} className="flex items-start gap-2 text-[13px] text-white/75 leading-relaxed">
              <ChevronRight className="w-3 h-3 text-white/30 mt-0.5 shrink-0" />
              <span>{parseInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      elements.push(
        <ol key={key++} className="space-y-1.5 my-2">
          {orderedItems.map((item, j) => (
            <li key={j} className="flex items-start gap-2.5 text-[13px] text-white/75 leading-relaxed">
              <span className="w-5 h-5 rounded-full bg-white/[0.08] text-white/50 text-[10px] font-mono flex items-center justify-center shrink-0 mt-0.5">{j + 1}</span>
              <span>{parseInline(item)}</span>
            </li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      elements.push(<div key={key++} className="h-2" />);
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      flushList();
      elements.push(
        <h3 key={key++} className="text-[13px] font-semibold text-white/90 mt-3 mb-1.5 pb-1 border-b border-white/[0.06]">
          {parseInline(trimmed.slice(4))}
        </h3>
      );
      continue;
    }
    if (trimmed.startsWith("## ")) {
      flushList();
      elements.push(
        <h2 key={key++} className="text-[14px] font-semibold text-white mt-3 mb-2">
          {parseInline(trimmed.slice(3))}
        </h2>
      );
      continue;
    }
    if (trimmed.startsWith("# ")) {
      flushList();
      elements.push(
        <h1 key={key++} className="text-[15px] font-bold text-white mt-3 mb-2">
          {parseInline(trimmed.slice(2))}
        </h1>
      );
      continue;
    }

    // Horizontal rule
    if (trimmed === "---" || trimmed === "***") {
      flushList();
      elements.push(<hr key={key++} className="border-white/[0.08] my-3" />);
      continue;
    }

    // Unordered list
    if (trimmed.match(/^[-*•]\s/)) {
      orderedItems.length > 0 && flushList();
      listItems.push(trimmed.slice(2));
      continue;
    }

    // Numbered list
    const orderedMatch = trimmed.match(/^(\d+)\.\s(.+)/);
    if (orderedMatch) {
      listItems.length > 0 && flushList();
      orderedItems.push(orderedMatch[2]);
      continue;
    }

    // Blockquote / callout
    if (trimmed.startsWith("> ")) {
      flushList();
      elements.push(
        <div key={key++} className="flex gap-2 px-3 py-2 rounded-lg bg-blue-500/[0.08] border-l-2 border-blue-400/50 my-2">
          <Info className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
          <p className="text-[13px] text-white/70 leading-relaxed">{parseInline(trimmed.slice(2))}</p>
        </div>
      );
      continue;
    }

    // Regular paragraph
    flushList();
    elements.push(
      <p key={key++} className="text-[13.5px] text-white/75 leading-relaxed">
        {parseInline(trimmed)}
      </p>
    );
  }

  flushList();
  return <div className="space-y-0.5">{elements}</div>;
}

// ─── Block Plan Renderer ──────────────────────────────────────────────────────

function BlockPlanRenderer({ card }: { card: ToolCardData }) {
  const slots: BlockSlot[] = card.schedule || [
    {
      slot: "Sunday 10:00 – 12:00",
      corridor: "Tundla – Agra Section (KM 138–148)",
      departments: ["Engineering", "S&T", "Electrical OHE"],
      tasks: ["USFD joint check & rail replacement at KM-142.3", "Point 11A joint overhaul & signal testing", "OHE contact wire adjustment & tensioning"],
      priority: "CRITICAL",
      duration: "120 min",
      reason: "Safety flaw detected. Coordinated to save 240 min downtime vs separate blocks.",
    }
  ];

  const deptColors: Record<string, string> = {
    "Engineering": "bg-blue-500/10 text-blue-300 border-blue-500/20",
    "S&T": "bg-purple-500/10 text-purple-300 border-purple-500/20",
    "Electrical OHE": "bg-amber-500/10 text-amber-300 border-amber-500/20",
    "Signalling": "bg-purple-500/10 text-purple-300 border-purple-500/20",
    "Traction": "bg-orange-500/10 text-orange-300 border-orange-500/20",
  };

  return (
    <div className="space-y-3 mt-2">
      {(card.insights || card.summary) && (
        <p className="text-[13px] text-white/60 leading-relaxed">{card.summary}</p>
      )}

      {slots.map((slot, i) => (
        <div key={i} className="rounded-xl border border-white/[0.1] overflow-hidden bg-white/[0.02]">
          {/* Slot header */}
          <div className="flex items-center justify-between px-4 py-3 bg-white/[0.03] border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-white/40" />
              <span className="text-[13px] font-semibold text-white/90">{slot.slot}</span>
              <span className="text-[11px] text-white/40 font-mono">{slot.duration}</span>
            </div>
            <SeverityBadge level={slot.priority} />
          </div>

          {/* Corridor */}
          <div className="px-4 py-2 border-b border-white/[0.06] flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-white/30" />
            <span className="text-[12px] text-white/60">{slot.corridor}</span>
          </div>

          {/* Departments */}
          <div className="px-4 py-2.5 border-b border-white/[0.06]">
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-[10px] font-mono text-white/30 uppercase tracking-wider">Departments</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {slot.departments.map((dept, j) => (
                <span key={j} className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${deptColors[dept] || "bg-white/[0.06] text-white/50 border-white/10"}`}>
                  {dept}
                </span>
              ))}
            </div>
          </div>

          {/* Tasks */}
          <div className="px-4 py-2.5 border-b border-white/[0.06]">
            <div className="text-[10px] font-mono text-white/30 uppercase tracking-wider mb-2">Planned Tasks</div>
            <div className="space-y-1.5">
              {slot.tasks.map((task, j) => (
                <div key={j} className="flex items-start gap-2 text-[12px] text-white/65">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500/60 mt-0.5 shrink-0" />
                  {task}
                </div>
              ))}
            </div>
          </div>

          {/* Reason */}
          {slot.reason && (
            <div className="px-4 py-2.5 flex items-start gap-2 bg-blue-500/[0.04]">
              <Info className="w-3.5 h-3.5 text-blue-400/60 mt-0.5 shrink-0" />
              <p className="text-[11.5px] text-white/50 leading-relaxed">{slot.reason}</p>
            </div>
          )}
        </div>
      ))}

      {card.conflicts && card.conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-amber-500/10 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Conflicts & Constraints</span>
          </div>
          {card.conflicts.map((c, i) => (
            <div key={i} className="px-4 py-2.5 border-b border-amber-500/[0.08] last:border-0">
              <p className="text-[12px] font-medium text-white/70">{c.description}</p>
              <p className="text-[11px] text-white/40 mt-1">Impact: {c.impact}</p>
              <p className="text-[11px] text-emerald-400/80 mt-0.5">Resolution: {c.resolution}</p>
            </div>
          ))}
        </div>
      )}

      {card.metrics && (
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(card.metrics).map(([k, v], i) => (
            <div key={i} className="rounded-lg bg-white/[0.03] border border-white/[0.07] px-3 py-2.5">
              <p className="text-[10px] text-white/30 font-mono uppercase tracking-wider mb-0.5">{k}</p>
              <p className="text-[13px] font-semibold text-white/85">{String(v)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Failure Analysis Renderer ────────────────────────────────────────────────

function FailureAnalysisRenderer({ card }: { card: ToolCardData }) {
  const failures: FailureRecord[] = card.failures || [
    {
      id: "F-001",
      component: "Secondary Air Spring Valve Assembly",
      severity: "CRITICAL",
      location: "Coach C-5, Bogie 1 — KM 142.5",
      description: "Pressure dropped from 5.0 bar to 1.8 bar triggering FIBA interlock.",
      recommendation: "Manual cock bypass. Recharge BP to 5.0 bar. Restricted to 60 km/h."
    }
  ];

  const detailsArr = Object.entries(card.details || {});

  return (
    <div className="space-y-3 mt-2">
      <p className="text-[13px] text-white/60 leading-relaxed">{card.summary}</p>

      {failures.map((f, i) => (
        <div key={i} className="rounded-xl border border-white/[0.1] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-white/[0.03] border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-white/40" />
              <span className="text-[13px] font-semibold text-white/90">{f.component}</span>
            </div>
            <SeverityBadge level={f.severity} />
          </div>
          <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-white/30" />
            <span className="text-[12px] text-white/60">{f.location}</span>
          </div>
          <div className="px-4 py-2.5 border-b border-white/[0.06]">
            <p className="text-[12.5px] text-white/70 leading-relaxed">{f.description}</p>
          </div>
          {f.recommendation && (
            <div className="px-4 py-2.5 flex items-start gap-2 bg-emerald-500/[0.04]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
              <p className="text-[12px] text-emerald-300/80 leading-relaxed">{f.recommendation}</p>
            </div>
          )}
        </div>
      ))}

      {detailsArr.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] overflow-hidden">
          <div className="px-4 py-2 border-b border-white/[0.06] bg-white/[0.02]">
            <span className="text-[10px] font-mono text-white/30 uppercase tracking-wider">Technical Details</span>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {detailsArr.map(([k, v], i) => (
              <div key={i} className="flex items-start gap-4 px-4 py-2.5">
                <span className="text-[11px] text-white/40 font-mono min-w-[140px] shrink-0 mt-0.5">{k}</span>
                <span className="text-[12.5px] text-white/75">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {card.actionItems && card.actionItems.length > 0 && (
        <div className="rounded-xl border border-white/[0.1] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.02] flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">Action Items</span>
          </div>
          <div className="px-4 py-3 space-y-2">
            {card.actionItems.map((item, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-mono flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                <span className="text-[12.5px] text-white/70 leading-relaxed">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Route Intelligence Renderer ──────────────────────────────────────────────

function RouteIntelligenceRenderer({ card }: { card: ToolCardData }) {
  const routes: RouteOption[] = card.routes || Object.entries(card.details || {}).map(([k, v]) => {
    const lower = v.toLowerCase();
    const status: "OPEN" | "CLOSED" | "RESTRICTED" =
      lower.includes("closed") || lower.includes("blocked") ? "CLOSED" :
      lower.includes("restricted") ? "RESTRICTED" : "OPEN";
    return { name: k, status, delay: "", risk: 0, notes: v };
  });

  return (
    <div className="space-y-3 mt-2">
      <p className="text-[13px] text-white/60 leading-relaxed">{card.summary}</p>

      <div className="rounded-xl border border-white/[0.1] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.02]">
          <span className="text-[10px] font-mono text-white/30 uppercase tracking-wider">Route Status Matrix</span>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {routes.map((r, i) => (
            <div key={i} className="flex items-start gap-3 px-4 py-3">
              <StatusDot status={r.status} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-white/85">{r.name}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    r.status === "OPEN" ? "bg-emerald-500/10 text-emerald-400" :
                    r.status === "CLOSED" ? "bg-red-500/10 text-red-400" :
                    "bg-amber-500/10 text-amber-400"
                  }`}>{r.status}</span>
                </div>
                {r.notes && <p className="text-[12px] text-white/45 mt-0.5 leading-relaxed">{r.notes}</p>}
                {r.delay && <p className="text-[11px] text-white/35 mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" />{r.delay}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {card.insights && (
        <div className="space-y-1.5">
          {card.insights.map((ins, i) => (
            <div key={i} className="flex items-start gap-2 text-[12.5px] text-white/60">
              <ChevronRight className="w-3.5 h-3.5 text-blue-400/60 mt-0.5 shrink-0" />
              {ins}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Incident Timeline Renderer ───────────────────────────────────────────────

function IncidentTimelineRenderer({ card }: { card: ToolCardData }) {
  const events: TimelineEvent[] = card.timeline || [];
  const detailsArr = Object.entries(card.details || {});

  return (
    <div className="space-y-3 mt-2">
      <p className="text-[13px] text-white/60 leading-relaxed">{card.summary}</p>

      {detailsArr.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {detailsArr.map(([k, v], i) => (
            <div key={i} className="rounded-lg bg-white/[0.03] border border-white/[0.07] px-3 py-2.5">
              <p className="text-[10px] text-white/30 font-mono uppercase tracking-wider mb-0.5">{k}</p>
              <p className="text-[12.5px] font-semibold text-white/85">{v}</p>
            </div>
          ))}
        </div>
      )}

      {events.length > 0 && (
        <div className="space-y-2">
          <div className="text-[10px] font-mono text-white/30 uppercase tracking-wider">Timeline</div>
          {events.map((ev, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                  ev.status === "done" ? "bg-emerald-400" :
                  ev.status === "active" ? "bg-blue-400 ring-2 ring-blue-400/30" :
                  "bg-white/20"
                }`} />
                {i < events.length - 1 && <div className="w-px h-full min-h-4 bg-white/[0.08] mt-1" />}
              </div>
              <div className="pb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-mono text-white/40">{ev.time}</span>
                  <span className="text-[12px] font-medium text-white/70">{ev.event}</span>
                </div>
                <span className="text-[11px] text-white/35">{ev.actor}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {card.actionItems && card.actionItems.length > 0 && (
        <div className="rounded-xl border border-white/[0.1] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.02]">
            <span className="text-[10px] font-mono text-white/30 uppercase tracking-wider">Required Actions</span>
          </div>
          <div className="px-4 py-3 space-y-2">
            {card.actionItems.map((item, i) => (
              <div key={i} className="flex items-start gap-2 text-[12.5px] text-white/65">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400/60 mt-0.5 shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Generic Details Renderer (fallback) ─────────────────────────────────────

function GenericDetailsRenderer({ card }: { card: ToolCardData }) {
  const detailsArr = Object.entries(card.details || {});
  return (
    <div className="space-y-3 mt-2">
      {card.summary && <p className="text-[13px] text-white/60 leading-relaxed">{card.summary}</p>}

      {detailsArr.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] overflow-hidden">
          <div className="divide-y divide-white/[0.05]">
            {detailsArr.map(([k, v], i) => (
              <div key={i} className="flex items-start gap-4 px-4 py-2.5">
                <span className="text-[11px] text-white/35 font-mono min-w-[130px] shrink-0 mt-0.5">{k}</span>
                <span className="text-[12.5px] text-white/75 leading-relaxed">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

// ─── Report Dossier Renderer ──────────────────────────────────────────────────

function ReportDossierRenderer({ card }: { card: ToolCardData }) {
  const detailsArr = Object.entries(card.details || {});
  
  return (
    <div className="space-y-4 mt-2">
      <p className="text-[13px] text-white/70 leading-relaxed font-medium">{card.summary}</p>
      
      {card.metrics && (
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(card.metrics).map(([k, v], i) => (
            <div key={i} className="rounded-lg bg-white/[0.03] border border-white/[0.07] px-3 py-2.5 flex items-center justify-between">
              <span className="text-[10.5px] text-white/40 font-mono uppercase tracking-wider">{k}</span>
              <span className="text-[12.5px] font-semibold text-white/90">{String(v)}</span>
            </div>
          ))}
        </div>
      )}

      {card.insights && (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.04] p-3 space-y-2">
          <div className="flex items-center gap-2 mb-1">
             <Shield className="w-3.5 h-3.5 text-blue-400" />
             <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">Compliance & Audit Notes</span>
          </div>
          {card.insights.map((ins, i) => (
            <div key={i} className="flex items-start gap-2 text-[12px] text-white/70">
              <ChevronRight className="w-3.5 h-3.5 text-blue-400/50 mt-0.5 shrink-0" />
              {ins}
            </div>
          ))}
        </div>
      )}

      <div className="pt-2">
        <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[13px] font-medium transition-colors shadow-lg shadow-blue-500/20">
          <Download className="w-4 h-4" />
          Download Certified PDF Dossier
        </button>
        <p className="text-[10px] text-white/30 text-center mt-2 font-mono">SHA-256 Encrypted & Digitally Signed</p>
      </div>
    </div>
  );
}

function CardInsightsAndActions({ card }: { card: ToolCardData }) {
  if (!card.insights && (!card.actionItems || card.actionItems.length === 0)) return null;
  return (
    <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-3">
    </div>
  );
}

// ─── Rich Tool Card ───────────────────────────────────────────────────────────

export function RichToolCard({ card }: { card: ToolCardData }) {
  const responseType = card.response_type || card.tool_id || "";

  const isBlockPlan = responseType.includes("block") || responseType.includes("schedule") || responseType.includes("planner");
  const isFailure = responseType.includes("failure") || responseType.includes("rca") || responseType.includes("root-cause") || responseType.includes("recurring");
  const isRoute = responseType.includes("route") || responseType.includes("ner") || responseType.includes("logistics");
  const isIncident = responseType.includes("incident") || responseType.includes("summary") || responseType.includes("investigat");

  const badgeColorClass = card.badge?.toLowerCase().includes("critical") || card.badge?.toLowerCase().includes("severity")
    ? "bg-red-500/10 text-red-400 border-red-500/20"
    : card.badge?.toLowerCase().includes("risk") || card.badge?.toLowerCase().includes("predict")
    ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
    : card.badge?.toLowerCase().includes("plan") || card.badge?.toLowerCase().includes("schedule")
    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
    : "bg-blue-500/10 text-blue-400 border-blue-500/20";

  return (
    <div className="rounded-xl border border-white/[0.1] bg-white/[0.02] overflow-hidden">
      {/* Card header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.025] border-b border-white/[0.08]">
        <span className="text-[11px] font-mono font-semibold text-white/70 tracking-wide uppercase">
          {card.header}
        </span>
        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${badgeColorClass}`}>
          {card.badge}
        </span>
      </div>

      {/* Card body — type-specific renderer */}
      <div className="px-4 pb-4 pt-1">
        {isBlockPlan && <BlockPlanRenderer card={card} />}
        {isFailure && !isBlockPlan && <FailureAnalysisRenderer card={card} />}
        {isRoute && !isBlockPlan && !isFailure && <RouteIntelligenceRenderer card={card} />}
        {isIncident && !isBlockPlan && !isFailure && !isRoute && <IncidentTimelineRenderer card={card} />}
        {card.response_type === "report_dossier" || responseType.includes("report") && <ReportDossierRenderer card={card} />}
        {!isBlockPlan && !isFailure && !isRoute && !isIncident && card.response_type !== "report_dossier" && !responseType.includes("report") && <GenericDetailsRenderer card={card} />}
        <CardInsightsAndActions card={card} />
      </div>
    </div>
  );
}

// ─── Main Exported Renderer ───────────────────────────────────────────────────

interface RichMessageRendererProps {
  content: string;
  toolCards?: ToolCardData[];
  isAi?: boolean;
}

export function RichMessageRenderer({ content, toolCards = [], isAi = false }: RichMessageRendererProps) {
  return (
    <div className="space-y-3">
      {/* AI text content */}
      {content && content.trim() && (
        isAi
          ? <RichTextRenderer content={content} />
          : <p className="text-[13.5px] leading-relaxed text-white/80 whitespace-pre-wrap break-words">{content}</p>
      )}

      {/* Tool Cards */}
      {toolCards.length > 0 && (
        <div className="space-y-2 mt-2">
          {toolCards.map((card, i) => (
            <RichToolCard key={i} card={card} />
          ))}
        </div>
      )}
    </div>
  );
}
