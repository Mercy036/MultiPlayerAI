"use client";

import React, { useState } from "react";
import { ArrowLeftRight, CheckCircle2, Clock, X, Shield, FileText } from "lucide-react";

interface HandoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentShift: string;
  incidentData: any;
  onConfirmHandover: (toShift: string, toUser: string, notes: string) => void;
}

export function HandoverModal({
  isOpen,
  onClose,
  currentShift,
  incidentData,
  onConfirmHandover
}: HandoverModalProps) {
  const [toShift, setToShift] = useState(
    currentShift.includes("Shift A") ? "Shift B (14:00 - 18:00 IST)" : "Shift A (10:00 - 14:00 IST)"
  );
  const [toUser, setToUser] = useState("Amitabh Sen (Incoming Section Controller)");
  const [handoverNotes, setHandoverNotes] = useState(
    "Coach C-5 FIBA isolated. BP continuity tested. Trailing Rajdhani held at Tundla outer. Monitor train clearance at 60 km/h."
  );
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const completedTasks = incidentData?.tasks?.filter((t: any) => t.status === "COMPLETED") || [];
  const pendingTasks = incidentData?.tasks?.filter((t: any) => t.status !== "COMPLETED") || [];
  const executedRecs = incidentData?.recommendations?.filter((r: any) => r.status === "EXECUTED") || [];

  const handleExecute = () => {
    setIsProcessing(true);
    setTimeout(() => {
      onConfirmHandover(toShift, toUser, handoverNotes);
      setIsProcessing(false);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="saas-card rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh] border border-zinc-800 bg-[#121215]">
        
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-200">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-mono font-bold text-white tracking-tight flex items-center gap-2">
                SHIFT HANDOVER DOSSIER
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700 font-mono font-semibold">
                  ZERO-LOSS
                </span>
              </h2>
              <p className="text-[11px] text-zinc-400 font-sans">
                Preserve multi-agent memory and pending directives across shift transitions.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 font-mono text-xs text-zinc-200">
          
          {/* Shift Metadata Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-zinc-900/70 p-3 rounded-xl border border-zinc-800 space-y-1">
              <div className="text-[10px] text-zinc-500 uppercase font-bold">Current Outgoing Shift:</div>
              <div className="text-xs font-bold text-rose-400">{currentShift}</div>
              <div className="text-[10px] text-zinc-400">Operator: Vikas Sharma</div>
            </div>

            <div className="bg-zinc-900/70 p-3 rounded-xl border border-zinc-800 space-y-1.5">
              <div className="text-[10px] text-zinc-400 uppercase font-bold">Incoming Shift Target:</div>
              <input
                type="text"
                value={toShift}
                onChange={(e) => setToShift(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-zinc-600"
              />
              <input
                type="text"
                value={toUser}
                onChange={(e) => setToUser(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-zinc-600"
              />
            </div>
          </div>

          {/* Dossier Summary Grid */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="saas-card p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/40">
              <div className="text-lg font-bold text-emerald-400 font-mono-tabular">{completedTasks.length}</div>
              <div className="text-[9px] text-zinc-500 uppercase font-semibold">Completed</div>
            </div>
            <div className="saas-card p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/40">
              <div className="text-lg font-bold text-amber-400 font-mono-tabular">{pendingTasks.length}</div>
              <div className="text-[9px] text-zinc-500 uppercase font-semibold">Pending</div>
            </div>
            <div className="saas-card p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/40">
              <div className="text-lg font-bold text-zinc-200 font-mono-tabular">{executedRecs.length}</div>
              <div className="text-[9px] text-zinc-500 uppercase font-semibold">Executed</div>
            </div>
          </div>

          {/* Handover Notes */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-zinc-400 block">
              Shift Transfer Notes & Directives:
            </label>
            <textarea
              rows={3}
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              className="w-full saas-input rounded-lg p-2.5 text-xs text-white focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between">
          <span className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
            <Shield className="w-3 h-3 text-emerald-400" />
            <span>State vector verified</span>
          </span>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono rounded-lg transition-colors border border-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleExecute}
              disabled={isProcessing}
              className="px-4 py-1.5 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-mono font-bold uppercase tracking-wider rounded-lg shadow-sm active:scale-95 transition-all flex items-center gap-1.5"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{isProcessing ? "Transferring..." : "Confirm Handover"}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
