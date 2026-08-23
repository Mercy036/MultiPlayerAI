"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Sparkles, MessageSquarePlus } from "lucide-react";

export default function Home() {
  const router = useRouter();

  const createNewChat = () => {
    // Generate a random UUID for the room
    const roomId = crypto.randomUUID();
    // Redirect to the new room as an admin
    router.push(`/comms/room/${roomId}?role=admin`);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#131314] text-white p-6">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-3xl bg-[#1a3b68] border border-[#8ab4f8]/30 flex items-center justify-center shadow-lg">
            <Sparkles className="w-10 h-10 text-[#8ab4f8]" />
          </div>
        </div>
        
        <div className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight">Collaborative AI Chat</h1>
          <p className="text-[#8e918f] text-sm leading-relaxed">
            Create a secure, isolated workspace. Invite your team, assign roles, and collaborate with AI context.
          </p>
        </div>

        <button
          onClick={createNewChat}
          className="w-full flex items-center justify-center gap-2 bg-[#1a73e8] hover:bg-[#1b66ca] text-white font-medium py-4 rounded-xl shadow-md transition-all active:scale-95"
        >
          <MessageSquarePlus className="w-5 h-5" />
          <span>Create New Chat Window</span>
        </button>
      </div>
    </div>
  );
}
