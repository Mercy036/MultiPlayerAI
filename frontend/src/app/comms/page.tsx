"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, ArrowRight, Shield, Terminal, Sparkles, Activity } from "lucide-react";

export default function CommsDashboard() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [joinId, setJoinId] = useState("");

  const createRoom = () => {
    setIsCreating(true);
    const roomId = crypto.randomUUID();
    router.push(`/comms/room/${roomId}?isHost=true`);
  };

  const joinRoom = () => {
    const id = joinId.trim();
    if (!id) return;
    router.push(`/comms/room/${id}`);
  };

  return (
    <div className="max-w-5xl mx-auto py-12 px-6">
      
      {/* Header */}
      <div className="mb-10 space-y-2">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Active Incidents</h1>
        <p className="text-[14px] text-[var(--text-secondary)]">Create a new workspace or join an existing peer-to-peer session.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Create Card */}
        <div className="p-6 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-col justify-between hover:border-[var(--border-hover)] transition-colors">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">New Workspace</h2>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed min-h-[40px]">
              Initialize a secure, encrypted workspace. You will be assigned as Admin to approve incoming personnel.
            </p>
          </div>
          <button
            onClick={createRoom}
            disabled={isCreating}
            className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--text-primary)] text-[var(--bg-main)] font-medium rounded-md hover:opacity-90 transition-opacity text-sm disabled:opacity-50"
          >
            {isCreating ? "Initializing..." : "Launch Workspace"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Join Card */}
        <div className="p-6 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-col justify-between hover:border-[var(--border-hover)] transition-colors">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Join Existing</h2>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed min-h-[40px]">
              Connect to an active incident. You will enter the lobby pending admin approval.
            </p>
          </div>
          <div className="mt-6 flex gap-3">
            <input
              type="text"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && joinRoom()}
              placeholder="Workspace ID (e.g. abc-123)"
              className="flex-1 bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--border-active)] transition-colors"
            />
            <button
              onClick={joinRoom}
              disabled={!joinId.trim()}
              className="px-6 py-2.5 bg-[var(--bg-surface-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-medium rounded-md hover:bg-[var(--bg-surface-hover)] transition-colors text-sm disabled:opacity-50"
            >
              Connect
            </button>
          </div>
        </div>

      </div>

      {/* Coordinated Operational Templates */}
      <div className="mt-12 border-t border-[var(--border-color)] pt-10">
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">Operational Workspace Templates</h2>
        <p className="text-[13px] text-[var(--text-secondary)] mb-6">Launch pre-configured collaborative workspaces tailored for specific operational workflows.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* NER Logistics Template */}
          <div className="p-5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)] transition-colors flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">NER Smart Logistics Hub</h3>
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                Real-time route intelligence, disruption prediction, fleet GPS, and emergency logistics for NER/Sikkim corridors.
              </p>
              <div className="flex flex-wrap gap-1 pt-1">
                {["@route-intelligence", "@supply-monitor", "@ner-status"].map(a => (
                  <span key={a} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{a}</span>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                const roomId = `ner-logistics-${Math.random().toString(36).substring(2, 10)}`;
                router.push(`/comms/room/${roomId}?isHost=true&template=ner`);
              }}
              className="mt-5 w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--bg-surface-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-medium rounded-md hover:bg-[var(--bg-surface-hover)] transition-colors text-xs"
            >
              Launch Logistics Hub
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Railway Block Planner Template */}
          <div className="p-5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)] transition-colors flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Automatic Railway Block Planner</h3>
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                Coordinated scheduling workspace integrating TMS, SMMS, and TDMS defect logs with block corridor availability.
              </p>
              <div className="flex flex-wrap gap-1 pt-1">
                {["@block-planner", "@weekly-block-plan", "@asset-risk"].map(a => (
                  <span key={a} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">{a}</span>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                const roomId = `rail-planner-${Math.random().toString(36).substring(2, 10)}`;
                router.push(`/comms/room/${roomId}?isHost=true&template=rail`);
              }}
              className="mt-5 w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--bg-surface-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-medium rounded-md hover:bg-[var(--bg-surface-hover)] transition-colors text-xs"
            >
              Launch Block Planner
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Incident Command Template */}
          <div className="p-5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--border-hover)] transition-colors flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-400" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Railway Incident Command</h3>
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                Live incident investigation workspace with failure RCA, historical matching, recurring defect detection and report generation.
              </p>
              <div className="flex flex-wrap gap-1 pt-1">
                {["@failure-analysis", "@incident-investigator", "@root-cause-analysis"].map(a => (
                  <span key={a} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">{a}</span>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                const roomId = `incident-cmd-${Math.random().toString(36).substring(2, 10)}`;
                router.push(`/comms/room/${roomId}?isHost=true&template=incident`);
              }}
              className="mt-5 w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--bg-surface-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-medium rounded-md hover:bg-[var(--bg-surface-hover)] transition-colors text-xs"
            >
              Launch Incident Room
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-[var(--border-color)] pt-8">
        <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-6 uppercase tracking-wider">Features</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { icon: Shield, title: "Zero Cloud Relay", desc: "Browser-to-browser WebRTC encrypted channels." },
            { icon: Terminal, title: "Operational Tools", desc: "Invoke telemetry and memory queries directly in chat." },
            { icon: Sparkles, title: "Live AI Reasoning", desc: "Collaborate with shared AI agents and real-time context." },
            { icon: Activity, title: "Instant Links", desc: "Generate 1-click links for instant personnel onboarding." }
          ].map((feat, i) => (
            <div key={i} className="space-y-2">
              <feat.icon className="w-4 h-4 text-[var(--text-primary)]" />
              <div className="text-[13px] font-medium text-[var(--text-primary)]">{feat.title}</div>
              <div className="text-[12px] text-[var(--text-secondary)] leading-relaxed">{feat.desc}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
