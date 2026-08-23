"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CommsDashboard() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const createRoom = () => {
    setIsCreating(true);
    // Generate a random room ID (Host Peer ID)
    const roomId = `room-${Math.random().toString(36).substring(2, 9)}`;
    router.push(`/comms/room/${roomId}?isHost=true`);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] gap-4 relative">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface">Agent Communications</h2>
          <p className="font-timestamp text-timestamp text-on-surface-variant uppercase tracking-wider">Global Communications Hub</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={createRoom}
            disabled={isCreating}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary font-label-sm uppercase rounded shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            {isCreating ? "Creating..." : "Create Chat Room"}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 flex gap-grid-gutter overflow-hidden">
        
        {/* Roster / Room List Sidebar */}
        <div className="w-full md:w-96 shrink-0 bento-card bg-surface-container-low flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant bg-surface-container flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">forum</span>
              Active Rooms
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 items-center justify-center text-center">
            <span className="material-symbols-outlined text-4xl text-on-surface-variant opacity-50 mb-2">meeting_room</span>
            <p className="font-label-sm text-on-surface-variant uppercase tracking-wider">No active rooms found.</p>
            <p className="font-timestamp text-timestamp text-on-surface-variant mt-2 max-w-xs">Create a new chat room to invite operators and field personnel.</p>
          </div>
        </div>

        {/* Dashboard Splash */}
        <div className="hidden md:flex flex-1 bento-card bg-surface-dim border border-outline-variant items-center justify-center flex-col gap-4 text-center p-8">
            <div className="w-24 h-24 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center relative">
              <span className="material-symbols-outlined text-4xl text-primary animate-pulse">satellite_alt</span>
              <div className="absolute inset-0 rounded-full border border-primary animate-ping opacity-20"></div>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface">Secure WebRTC Link Ready</h3>
              <p className="font-body-md text-on-surface-variant mt-2 max-w-md mx-auto">
                Create a peer-to-peer chat room to collaborate with your incident response team in real-time. Share view or edit links and assign specialized roles on the fly.
              </p>
            </div>
        </div>
      </div>
    </div>
  );
}
