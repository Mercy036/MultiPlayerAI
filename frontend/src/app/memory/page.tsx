"use client";

import React, { useState } from "react";
import { Database, Download, Search, Sparkles, User, Wrench, CheckCircle2 } from "lucide-react";

type MemoryFragment = {
  id: string;
  tier: "SHARED" | "PRIVATE";
  originatingUser: string;
  originatingRole: string;
  agents: string[];
  resources: string[];
  content: string;
  timestamp: string;
  provenance: {
    Um: string;
    Am: string[];
    Rm: string[];
  };
};

export default function MemoryInspector() {
  const [filterTier, setFilterTier] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copyNotice, setCopyNotice] = useState<string | null>(null);

  const fragments: MemoryFragment[] = [
    {
      id: "frag-001",
      tier: "SHARED",
      originatingUser: "cw_001",
      originatingRole: "Maintenance Engineer (Anil Verma)",
      agents: ["maintenance_agent"],
      resources: ["query_lhb_manual", "query_cmm_registry"],
      content: "Coach C-5 FIBA pneumatic actuation verified. Air suspension deflated to 1.8 bar. Isolation cock closed 90° clockwise. Permissible clearance speed restricted to max 60 km/h.",
      timestamp: "10:41:05 IST",
      provenance: {
        Um: "cw_001 (Carriage & Wagon)",
        Am: ["maintenance_agent"],
        Rm: ["query_lhb_manual", "query_cmm_registry"]
      }
    },
    {
      id: "frag-002",
      tier: "SHARED",
      originatingUser: "sc_001",
      originatingRole: "Control Room Operator (Vikas Sharma)",
      agents: ["control_agent", "decision_agent"],
      resources: ["get_coa_status", "get_rtis_tracking"],
      content: "Caution Order issued for Down Line at KM-142.5 Sector B. Trailing Train 12424 Dibrugarh Rajdhani held at Tundla outer signal. Rake 12004 prioritized for Tundla Platform 2 reception.",
      timestamp: "10:42:15 IST",
      provenance: {
        Um: "sc_001 (Section Controller)",
        Am: ["control_agent", "decision_agent"],
        Rm: ["get_coa_status", "get_rtis_tracking"]
      }
    },
    {
      id: "frag-003",
      tier: "SHARED",
      originatingUser: "sm_001",
      originatingRole: "Station Master (TDL - S.P. Singh)",
      agents: ["control_agent"],
      resources: ["get_coa_status"],
      content: "Tundla Platform 2 cleared for Train 12004. Loop Line 4 staged with spare diesel locomotive in case of traction failure. Medical & catering staff on standby.",
      timestamp: "10:43:40 IST",
      provenance: {
        Um: "sm_001 (Station Master TDL)",
        Am: ["control_agent"],
        Rm: ["get_coa_status"]
      }
    },
    {
      id: "frag-004",
      tier: "PRIVATE",
      originatingUser: "lp_001",
      originatingRole: "Loco Pilot (Rajesh Kumar)",
      agents: ["loco_agent"],
      resources: ["get_kavach_telemetry"],
      content: "Private Crew Log: Assistant Loco Pilot noted intermittent brake pipe fluctuation 12 km prior to FIBA trip. Logged for post-incident C&W investigation.",
      timestamp: "10:44:10 IST",
      provenance: {
        Um: "lp_001 (Loco Pilot)",
        Am: ["loco_agent"],
        Rm: ["get_kavach_telemetry"]
      }
    },
    {
      id: "frag-005",
      tier: "SHARED",
      originatingUser: "sd_001",
      originatingRole: "Operations Director (HQ)",
      agents: ["decision_agent"],
      resources: ["get_cms_crew_info", "get_coa_status"],
      content: "Zonal directive issued: No trailing trains to enter block section KM-140 to KM-150 until Train 12004 clears Tundla outer interlocking point.",
      timestamp: "10:45:00 IST",
      provenance: {
        Um: "sd_001 (Operations Director)",
        Am: ["decision_agent"],
        Rm: ["get_cms_crew_info", "get_coa_status"]
      }
    }
  ];

  const filteredFragments = fragments.filter((frag) => {
    const matchesTier = filterTier === "ALL" || frag.tier === filterTier;
    const matchesSearch =
      !searchQuery.trim() ||
      frag.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      frag.originatingRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
      frag.agents.some((a) => a.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTier && matchesSearch;
  });

  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fragments, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `TrustMeBro_Memory_INC-9924-A.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setCopyNotice("Exported Google Memory Snapshot (JSON)");
    setTimeout(() => setCopyNotice(null), 2500);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto pb-10">
      {/* Header */}
      <div className="bg-[#1e1f20] p-5 rounded-2xl border border-[#2d2f31] shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-[#3c1e5a] border border-[#c58af9]/30 flex items-center justify-center text-[#c58af9]">
              <Database className="w-4 h-4" />
            </div>
            <h1 className="text-base font-semibold text-white tracking-tight">
              Dual-Tier Shared AI Memory
            </h1>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#3c1e5a] text-[#c58af9] border border-[#c58af9]/30 font-semibold">
              PROVENANCE STORE
            </span>
          </div>
          <p className="text-xs text-[#8e918f]">
            Immutable state fragments: <code className="text-[#8ab4f8]">U(m)</code> (Originator) · <code className="text-[#81c995]">A(m)</code> (Agents) · <code className="text-[#fdd663]">R(m)</code> (Tools)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#1a73e8] hover:bg-[#1b66ca] text-white rounded-full text-xs font-medium shadow-md active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Snapshot</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#1e1f20] p-3 rounded-2xl border border-[#2d2f31] flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="flex items-center gap-1 bg-[#28292a] p-1 rounded-full w-full sm:w-auto border border-[#3c4043]">
          {(["ALL", "SHARED", "PRIVATE"] as const).map((tier) => (
            <button
              key={tier}
              onClick={() => setFilterTier(tier)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                filterTier === tier
                  ? "bg-[#1a73e8] text-white shadow-sm"
                  : "text-[#c4c7c5] hover:text-white"
              }`}
            >
              {tier}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8e918f] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search memory fragments & provenance..."
            className="w-full google-input pl-10 pr-4 py-2 text-xs text-white placeholder:text-[#8e918f] focus:outline-none"
          />
        </div>
      </div>

      {/* Memory Fragments Stream */}
      <div className="space-y-3.5">
        {filteredFragments.map((frag) => {
          const isShared = frag.tier === "SHARED";
          return (
            <div
              key={frag.id}
              className={`bg-[#1e1f20] rounded-2xl p-5 border border-[#2d2f31] shadow-md space-y-3 transition-all ${
                isShared ? "border-l-4 border-l-[#81c995]" : "border-l-4 border-l-[#c58af9]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#2d2f31]">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono font-semibold text-[#8ab4f8]">{frag.id}</span>
                  <span
                    className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-medium uppercase ${
                      isShared
                        ? "bg-[#143d22] text-[#81c995] border border-[#81c995]/30"
                        : "bg-[#3c1e5a] text-[#c58af9] border border-[#c58af9]/30"
                    }`}
                  >
                    {frag.tier} TIER
                  </span>
                  <span className="text-xs font-semibold text-white">{frag.originatingRole}</span>
                </div>
                <span className="text-[11px] font-mono text-[#8e918f]">{frag.timestamp}</span>
              </div>

              <p className="text-xs text-[#e3e3e3] leading-relaxed bg-[#131314] p-4 rounded-xl border border-[#2d2f31]">
                {frag.content}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs font-mono">
                <div className="bg-[#28292a] border border-[#3c4043] p-3 rounded-xl">
                  <div className="text-[10px] text-[#8e918f] uppercase font-semibold flex items-center gap-1">
                    <User className="w-3 h-3 text-[#8ab4f8]" />
                    Originator U(m)
                  </div>
                  <div className="text-white font-medium mt-1 truncate">{frag.provenance.Um}</div>
                </div>

                <div className="bg-[#28292a] border border-[#3c4043] p-3 rounded-xl">
                  <div className="text-[10px] text-[#8e918f] uppercase font-semibold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#81c995]" />
                    Agent Nodes A(m)
                  </div>
                  <div className="text-[#81c995] font-medium mt-1 truncate">{frag.provenance.Am.join(", ")}</div>
                </div>

                <div className="bg-[#28292a] border border-[#3c4043] p-3 rounded-xl">
                  <div className="text-[10px] text-[#8e918f] uppercase font-semibold flex items-center gap-1">
                    <Wrench className="w-3 h-3 text-[#fdd663]" />
                    Resource Tools R(m)
                  </div>
                  <div className="text-[#fdd663] font-medium mt-1 truncate">{frag.provenance.Rm.join(", ")}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Copy Toast */}
      {copyNotice && (
        <div className="fixed bottom-6 right-6 bg-[#1a73e8] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-3 z-50">
          <CheckCircle2 className="w-4 h-4" />
          <span>{copyNotice}</span>
        </div>
      )}
    </div>
  );
}
