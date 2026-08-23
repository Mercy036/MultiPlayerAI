"use client";

import React, { useState } from "react";
import { ShieldCheck, User, Sparkles, CheckCircle2, Shield } from "lucide-react";

type RoleAccess = {
  roleId: string;
  roleName: string;
  userId: string;
  agents: string[];
};

export default function AccessControl() {
  const [roles, setRoles] = useState<RoleAccess[]>([
    {
      roleId: "section_controller",
      roleName: "Control Room Operator",
      userId: "sc_001",
      agents: ["control_agent", "decision_agent"]
    },
    {
      roleId: "cw_txr",
      roleName: "Maintenance Engineer",
      userId: "cw_001",
      agents: ["maintenance_agent"]
    },
    {
      roleId: "station_master",
      roleName: "Station Master (TDL)",
      userId: "sm_001",
      agents: ["control_agent"]
    },
    {
      roleId: "loco_pilot",
      roleName: "Loco Pilot",
      userId: "lp_001",
      agents: ["loco_agent"]
    },
    {
      roleId: "strategy_director",
      roleName: "Operations Director",
      userId: "sd_001",
      agents: ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"]
    }
  ]);

  const [selectedRole, setSelectedRole] = useState<RoleAccess>(roles[0]);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const AGENTS_INFO: Record<string, { name: string; tools: string[]; color: string; activeBg: string }> = {
    loco_agent: {
      name: "Loco Operations Agent",
      tools: ["get_kavach_telemetry", "query_lhb_manual"],
      color: "text-[#f28b82] border-[#f28b82]/30 bg-[#5c1d1d]/30",
      activeBg: "bg-[#5c1d1d]/50"
    },
    control_agent: {
      name: "Traffic Control Agent",
      tools: ["get_coa_status", "get_cms_crew_info", "get_rtis_tracking"],
      color: "text-[#fdd663] border-[#fdd663]/30 bg-[#4d3b00]/30",
      activeBg: "bg-[#4d3b00]/50"
    },
    maintenance_agent: {
      name: "C&W Maintenance Agent",
      tools: ["query_lhb_manual", "query_cmm_registry"],
      color: "text-[#8ab4f8] border-[#8ab4f8]/30 bg-[#1a3b68]/30",
      activeBg: "bg-[#1a3b68]/50"
    },
    decision_agent: {
      name: "Strategic Decision Agent",
      tools: ["get_coa_status", "get_cms_crew_info", "get_rtis_tracking", "get_kavach_telemetry"],
      color: "text-[#c58af9] border-[#c58af9]/30 bg-[#3c1e5a]/30",
      activeBg: "bg-[#3c1e5a]/50"
    }
  };

  const handleToggleAgent = (agentKey: string) => {
    const hasAgent = selectedRole.agents.includes(agentKey);
    const updatedAgents = hasAgent
      ? selectedRole.agents.filter((a) => a !== agentKey)
      : [...selectedRole.agents, agentKey];

    const updatedRole = { ...selectedRole, agents: updatedAgents };
    setSelectedRole(updatedRole);
    setRoles((prev) => prev.map((r) => (r.roleId === selectedRole.roleId ? updatedRole : r)));

    setActionNotice(
      hasAgent
        ? `Revoked '${AGENTS_INFO[agentKey].name}' from ${selectedRole.roleName}`
        : `Granted '${AGENTS_INFO[agentKey].name}' to ${selectedRole.roleName}`
    );
    setTimeout(() => setActionNotice(null), 3000);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto pb-10">
      {/* Header */}
      <div className="bg-[#1e1f20] p-5 rounded-2xl border border-[#2d2f31] shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-[#143d22] border border-[#81c995]/30 flex items-center justify-center text-[#81c995]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h1 className="text-base font-semibold text-white tracking-tight">
              Bipartite Access Graph (G_UA / G_AR)
            </h1>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#143d22] text-[#81c995] border border-[#81c995]/30 font-semibold">
              RBAC ACTIVE
            </span>
          </div>
          <p className="text-xs text-[#8e918f]">
            Access control: <code className="text-[#8ab4f8]">Users → Agents (G_UA)</code> and <code className="text-[#81c995]">Agents → Tools (G_AR)</code>
          </p>
        </div>

        <div className="text-xs text-[#8e918f] bg-[#28292a] p-3 rounded-full border border-[#3c4043] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#81c995]"></span>
          <span>Policy: <strong className="text-white font-mono">Shift A (SIL-4 RBAC Enforced)</strong></span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column: Roles / User Identities (4 cols) */}
        <div className="lg:col-span-4 bg-[#1e1f20] rounded-2xl p-5 border border-[#2d2f31] shadow-md space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#2d2f31]">
            <h2 className="text-xs font-semibold uppercase text-white tracking-wider">
              1. Operational Roles (U)
            </h2>
            <span className="text-[11px] text-[#8e918f]">Select role</span>
          </div>

          <div className="space-y-2">
            {roles.map((r) => {
              const isSelected = r.roleId === selectedRole.roleId;
              return (
                <div
                  key={r.roleId}
                  onClick={() => setSelectedRole(r)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? "bg-[#1a3b68] border-[#8ab4f8]/50 shadow-sm text-white"
                      : "bg-[#28292a] border-[#3c4043] hover:border-[#8ab4f8]/30 text-[#c4c7c5]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-white flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-[#8ab4f8]" />
                      <span>{r.roleName}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#8e918f]">{r.userId}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    {r.agents.map((a) => (
                      <span
                        key={a}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1e1f20] text-[#8ab4f8] border border-[#8ab4f8]/30"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Bipartite Graph & Tool Grants (8 cols) */}
        <div className="lg:col-span-8 bg-[#1e1f20] rounded-2xl p-5 border border-[#2d2f31] shadow-md space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#2d2f31]">
            <div>
              <h2 className="text-xs font-semibold uppercase text-white tracking-wider">
                2. Agent Authorization for {selectedRole.roleName} ({selectedRole.userId})
              </h2>
              <p className="text-[11px] text-[#8e918f] mt-0.5">
                Toggle agent authorizations to dynamically update G_UA and G_AR access policies.
              </p>
            </div>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/30 font-semibold">
              {selectedRole.agents.length} BOUND
            </span>
          </div>

          {/* Agent Nodes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {Object.entries(AGENTS_INFO).map(([agentKey, info]) => {
              const isGranted = selectedRole.agents.includes(agentKey);
              return (
                <div
                  key={agentKey}
                  className={`p-4 rounded-2xl border transition-all ${
                    isGranted
                      ? `${info.color} shadow-sm`
                      : "bg-[#28292a] border-[#3c4043] opacity-50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>{info.name}</span>
                    </div>
                    <button
                      onClick={() => handleToggleAgent(agentKey)}
                      className={`text-[10px] font-mono font-medium px-3 py-1 rounded-full uppercase transition-all ${
                        isGranted
                          ? "bg-[#5c1d1d] text-[#f28b82] border border-[#f28b82]/40 hover:bg-[#5c1d1d]/80"
                          : "bg-[#143d22] text-[#81c995] border border-[#81c995]/40 hover:bg-[#143d22]/80"
                      }`}
                    >
                      {isGranted ? "Revoke" : "Grant"}
                    </button>
                  </div>

                  <div className="text-[10px] text-[#8e918f] uppercase tracking-wider mb-1 font-medium">
                    Bound Tools (G_AR):
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {info.tools.map((tool) => (
                      <span
                        key={tool}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1e1f20] border border-[#3c4043] text-[#e3e3e3]"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Security Summary & Cryptographic Audit Log */}
          <div className="bg-[#28292a] p-4 rounded-2xl border border-[#3c4043] space-y-1.5 font-mono text-xs">
            <div className="flex items-center justify-between text-[11px] pb-1 border-b border-[#3c4043]">
              <span className="text-[#8e918f] uppercase">Audit Digest:</span>
              <span className="text-[#8ab4f8]">HMAC-SHA256: e8f9...31c2</span>
            </div>
            <div className="text-[11px] text-[#c4c7c5] font-sans">
              All agent invocations by <span className="text-white font-semibold">{selectedRole.roleName}</span> are validated against the Google RBAC access engine.
            </div>
          </div>
        </div>
      </div>

      {/* Action Toast */}
      {actionNotice && (
        <div className="fixed bottom-6 right-6 bg-[#1a73e8] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-3 z-50">
          <Shield className="w-4 h-4" />
          <span>{actionNotice}</span>
        </div>
      )}
    </div>
  );
}
