"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Radio, PlusCircle, LogIn, Shield, Terminal, ArrowRight, Sparkles } from "lucide-react";

const P2P_FEATURES = [
  {
    icon: Shield,
    color: "text-[#81c995]",
    title: "Zero Cloud Relay",
    desc: "Direct browser-to-browser WebRTC encrypted channels with authenticated AES-256."
  },
  {
    icon: Terminal,
    color: "text-[#8ab4f8]",
    title: "@ Operational Tools",
    desc: "Invoke telemetry, manuals, COA charts, and memory queries directly in Google P2P chat."
  },
  {
    icon: Sparkles,
    color: "text-[#fdd663]",
    title: "Google AI Reasoning",
    desc: "Collaborators collaborate with shared Gemini agents, multi-agent provenance, and RBAC."
  },
  {
    icon: Radio,
    color: "text-[#f28b82]",
    title: "Instant Share Links",
    desc: "Generate 1-click links for field engineers, control room operators, and station masters."
  }
];

export default function CommsDashboard() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [joinId, setJoinId] = useState("");

  const createRoom = () => {
    setIsCreating(true);
    const roomId = `room-${Math.random().toString(36).substring(2, 9)}`;
    router.push(`/comms/room/${roomId}?isHost=true`);
  };

  const joinRoom = () => {
    const id = joinId.trim();
    if (!id) return;
    router.push(`/comms/room/${id}`);
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto py-4">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-2xl bg-[#1a3b68] border border-[#8ab4f8]/30 mx-auto flex items-center justify-center mb-3 shadow-md">
          <Radio className="w-7 h-7 text-[#8ab4f8]" />
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">P2P Tactical Link & Mesh</h1>
        <p className="text-xs text-[#8e918f] max-w-md mx-auto leading-relaxed">
          Direct encrypted WebRTC data channel mesh powered by Google Multi-Agent AI. Create a room and invite team members to collaborate in real time.
        </p>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Create Room */}
        <div className="bg-[#1e1f20] rounded-2xl p-6 space-y-4 border border-[#2d2f31] shadow-md flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#1a3b68] border border-[#8ab4f8]/30 flex items-center justify-center text-[#8ab4f8]">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Create Tactical Room</h2>
                <p className="text-[11px] text-[#8e918f]">Generate a host session and share invite links.</p>
              </div>
            </div>
            <p className="text-xs text-[#c4c7c5] leading-relaxed">
              Creates a local WebRTC host mesh. Field operators and control room members can connect instantly with role-based tool clearance.
            </p>
          </div>

          <button
            onClick={createRoom}
            disabled={isCreating}
            className="w-full py-3 bg-[#1a73e8] hover:bg-[#1b66ca] text-white font-medium text-xs rounded-full active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <span>{isCreating ? "Initializing Mesh..." : "Launch Tactical Room"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Join Room */}
        <div className="bg-[#1e1f20] rounded-2xl p-6 space-y-4 border border-[#2d2f31] shadow-md flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#143d22] border border-[#81c995]/30 flex items-center justify-center text-[#81c995]">
                <LogIn className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Join Existing Mesh</h2>
                <p className="text-[11px] text-[#8e918f]">Enter a Room ID from a teammate's invite link.</p>
              </div>
            </div>
            <p className="text-xs text-[#c4c7c5] leading-relaxed">
              Connect directly to the host peer. All messages, AI reasoning, and tool outputs will synchronize in real time.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && joinRoom()}
              placeholder="room-abc1234"
              className="flex-1 google-input px-4 py-2.5 text-xs text-white placeholder:text-[#8e918f] font-mono focus:outline-none"
            />
            <button
              onClick={joinRoom}
              disabled={!joinId.trim()}
              className="px-5 py-2.5 bg-[#28292a] hover:bg-[#333538] text-[#8ab4f8] text-xs font-medium rounded-full border border-[#3c4043] transition-colors disabled:opacity-40"
            >
              Connect
            </button>
          </div>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        {P2P_FEATURES.map((f, i) => {
          const IconComp = f.icon;
          return (
            <div key={i} className="bg-[#1e1f20] rounded-2xl p-4 space-y-2 border border-[#2d2f31]">
              <IconComp className={`w-5 h-5 ${f.color}`} />
              <div>
                <div className="text-xs font-semibold text-white">{f.title}</div>
                <div className="text-[11px] text-[#8e918f] mt-1 leading-snug">{f.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
