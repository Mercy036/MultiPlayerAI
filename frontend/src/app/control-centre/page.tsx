"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AlertTriangle, Activity, Sparkles, Clock, Map as MapIcon, ShieldAlert, Wrench, GitMerge, FileWarning, Zap } from "lucide-react";

// Dynamically import the map to avoid SSR "window is not defined" errors
const MapComponent = dynamic(() => import("../../components/MapComponent"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[var(--bg-surface)] text-[var(--text-secondary)]">
      Loading map...
    </div>
  ),
});

export default function ControlCentrePage() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Header Title */}
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Control Centre</h1>
        <div className="flex gap-3">
          <button className="faang-btn-secondary px-4 py-2 text-sm text-red-500 border-red-500/20 hover:bg-red-500/10">
            Emergency Stop
          </button>
        </div>
      </div>

      {/* Alert Banner */}
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 flex items-start gap-4">
        <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-red-500">Agra-Prayagraj Failure</h2>
            <Link href="/comms/room/demo-agra?isHost=true" className="text-sm text-red-400 hover:text-red-300 font-medium">View Details</Link>
          </div>
          <p className="text-[var(--text-secondary)] mt-1 text-sm">
            Power grid instability detected on Sector 4. Traffic halted. ETA to resolution: 45m.
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Map Section (Spans 2 columns on large screens) */}
        <div className="faang-card lg:col-span-2 rounded-xl overflow-hidden flex flex-col min-h-[500px]">
          <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-surface-elevated)]">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <MapIcon className="w-4 h-4 text-[var(--text-secondary)]" />
              Live Tracking
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-blue)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-blue)] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-blue)]"></span>
              </span>
              LIVE
            </div>
          </div>
          <div className="flex-1 relative">
            <MapComponent />
          </div>
        </div>

        {/* Right Column: Metrics & AI Insights */}
        <div className="space-y-6">
          
          {/* Pending TMS Defects */}
          <div className="faang-card rounded-xl p-5 border-orange-500/20">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] mb-4">
              <Wrench className="w-4 h-4 text-orange-500" />
              Pending TMS Defects (NCR Zone)
            </div>
            <div className="flex items-end gap-1 mb-4">
              <span className="text-5xl font-bold tracking-tighter text-orange-500">142</span>
              <span className="text-xl font-medium text-[var(--text-tertiary)] mb-1">Overdue</span>
            </div>
            <div className="w-full bg-[var(--bg-main)] rounded-full h-2.5 overflow-hidden border border-[var(--border-color)]">
              <div className="bg-orange-500 h-2.5 rounded-full" style={{ width: '45%' }}></div>
            </div>
            <p className="text-xs text-[var(--text-tertiary)] mt-3">45% increase compared to last week.</p>
          </div>

          {/* Cross-System Telemetry Correlation */}
          <div className="faang-card rounded-xl border border-[var(--accent-blue)]/20 shadow-[0_0_15px_rgba(0,112,243,0.05)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-color)] bg-[var(--accent-blue)]/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-blue)]">
                  <GitMerge className="w-4 h-4" />
                  Cross-System Correlation (AI)
                </div>
              </div>
            </div>
            
            <div className="p-5 space-y-5">
              {/* Insight 1 */}
              <div className="flex gap-3">
                <div className="mt-0.5">
                  <div className="w-6 h-6 rounded bg-[var(--bg-main)] border border-[var(--border-color)] flex items-center justify-center">
                    <Zap className="w-3 h-3 text-amber-500" />
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-[var(--text-primary)] mb-1">TDMS + TMS Match Found</h4>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Power failure at KM-214 matches a pending track weld defect in the TMS database. AI recommends Mega-Block generation.
                  </p>
                </div>
              </div>

              {/* Insight 2 */}
              <div className="flex gap-3">
                <div className="mt-0.5">
                  <div className="w-6 h-6 rounded bg-[var(--bg-main)] border border-[var(--border-color)] flex items-center justify-center">
                    <FileWarning className="w-3 h-3 text-red-500" />
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-[var(--text-primary)] mb-1">Live Telemetry Errors</h4>
                  <div className="mt-2 space-y-1.5 font-mono text-[10px]">
                    <div className="text-red-400">[14:02:11] [TDMS] OHE Voltage Drop (Sec-4)</div>
                    <div className="text-orange-400">[14:01:45] [SMMS] Point Machine 11A Sync Err</div>
                    <div className="text-emerald-400">[13:55:20] [COA] FRT-44X Halted at Signal</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>

      {/* BDMS Uncoordinated Block Requests */}
      <div className="faang-card rounded-xl p-5 border-red-500/10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)]">
            <Clock className="w-4 h-4" />
            Live BDMS Uncoordinated Block Requests
          </div>
          <span className="text-[10px] uppercase font-bold text-red-500 tracking-wider bg-red-500/10 px-2 py-1 rounded">Inefficiency Detected</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Department 1 */}
          <div className="p-4 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)]">
            <div className="flex justify-between items-start mb-3">
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">TMS (Engineering)</span>
              <span className="text-[10px] text-white/40">Req #8812</span>
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">Track Weld Repair (KM-214)</h4>
            <p className="text-xs text-white/50 mb-3">Requested window: Thursday, 14:00 - 15:30</p>
            <div className="w-full bg-white/5 rounded-full h-1.5 mb-1">
              <div className="bg-emerald-400 h-1.5 rounded-full" style={{ width: '90 mins' }}></div>
            </div>
            <p className="text-[10px] text-white/30 text-right">90 mins downtime</p>
          </div>

          {/* Department 2 */}
          <div className="p-4 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)]">
            <div className="flex justify-between items-start mb-3">
              <span className="text-[10px] font-mono text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">TDMS (Electrical)</span>
              <span className="text-[10px] text-white/40">Req #8815</span>
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">OHE Wire Restring (KM-214)</h4>
            <p className="text-xs text-white/50 mb-3">Requested window: Today, 13:00 - 14:00</p>
            <div className="w-full bg-white/5 rounded-full h-1.5 mb-1">
              <div className="bg-blue-400 h-1.5 rounded-full" style={{ width: '60 mins' }}></div>
            </div>
            <p className="text-[10px] text-white/30 text-right">60 mins downtime</p>
          </div>

          {/* Department 3 */}
          <div className="p-4 rounded-lg bg-[var(--bg-main)] border border-red-500/20 relative overflow-hidden">
            <div className="absolute inset-0 bg-red-500/5"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-3">
                <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">AI SYSTEM ANALYSIS</span>
              </div>
              <h4 className="text-sm font-semibold text-red-400 mb-1">Duplicate Downtime Warning</h4>
              <p className="text-xs text-red-400/70 mb-3">TMS and TDMS are requesting separate traffic blocks for the exact same track location (KM-214) on different days.</p>
              <button className="w-full py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-medium rounded transition-colors border border-red-500/20">
                Generate Mega-Block
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
