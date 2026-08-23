"use client";

import React, { useRef, useState, useEffect } from "react";
import { useChat, AGENTS } from "../contexts/ChatContext";

function DraggableChatWindow({ windowState }: { windowState: any }) {
  const { agentId, x, y, zIndex } = windowState;
  const { messages, closeWindow, bringToFront, updateWindowPosition, sendMessage } = useChat();
  
  const agent = AGENTS.find(a => a.id === agentId)!;
  const agentMessages = messages[agentId] || [];
  
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Dragging state
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x, y });

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agentMessages]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDragging.current = true;
    dragStart.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
    bringToFront(agentId);
    
    // Capture pointer to allow dragging outside the window bounds
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return;
    e.preventDefault();
    
    const newX = e.clientX - dragStart.current.x;
    const newY = e.clientY - dragStart.current.y;
    
    setPosition({ x: newX, y: newY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDragging.current = false;
    updateWindowPosition(agentId, position.x, position.y);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;
    sendMessage(agentId, inputValue.trim());
    setInputValue("");
  };

  return (
    <div 
      className="fixed flex flex-col w-[350px] h-[450px] bento-card bg-surface shadow-2xl border border-outline-variant overflow-hidden"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: zIndex,
      }}
      onClick={() => bringToFront(agentId)}
    >
      {/* Draggable Header */}
      <div 
        className="px-3 py-2 bg-surface-container border-b border-outline-variant flex items-center justify-between cursor-move shrink-0 select-none touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="flex items-center gap-2 pointer-events-none">
          <span className={`material-symbols-outlined text-[16px] ${agent.color}`}>{agent.icon}</span>
          <span className="font-label-sm text-label-sm text-on-surface uppercase">{agent.name}</span>
        </div>
        <button 
          onClick={(e) => { e.stopPropagation(); closeWindow(agentId); }}
          className="text-on-surface-variant hover:text-error transition-colors p-1 rounded hover:bg-surface-variant flex items-center justify-center z-10"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDIiLz4KPC9zdmc+')]">
        {agentMessages.map(msg => (
          <div key={msg.id} className={`flex flex-col max-w-[85%] ${msg.sender === 'user' ? 'self-end items-end' : 'self-start items-start'}`}>
            <div className="font-timestamp text-[9px] text-on-surface-variant mb-1 uppercase">
              {msg.sender === 'user' ? 'OPERATOR' : agent.role} // {msg.timestamp}
            </div>
            <div className={`p-2 rounded border font-body-md text-sm leading-relaxed ${
              msg.sender === 'user' 
                ? 'bg-surface-container-highest border-outline-variant text-on-surface rounded-tr-none' 
                : 'bg-surface-container-low border-outline-variant text-on-surface rounded-tl-none'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-outline-variant bg-surface-container-lowest shrink-0">
        <div className="relative flex items-center">
          <input
            type="text"
            placeholder="Transmit message..."
            className="w-full bg-surface-container border border-outline-variant rounded py-2 pl-3 pr-10 font-status-code text-sm text-on-surface focus:outline-none focus:border-primary placeholder:text-on-surface-variant/50 transition-colors"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
          />
          <button 
            onClick={handleSend}
            className="absolute right-2 text-primary hover:text-primary-fixed hover:bg-primary-container p-1 rounded transition-colors flex items-center justify-center disabled:opacity-50"
            disabled={!inputValue.trim()}
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function GlobalChatOverlay() {
  const { activeWindows } = useChat();

  return (
    <>
      {activeWindows.map(windowState => (
        <DraggableChatWindow key={windowState.agentId} windowState={windowState} />
      ))}
    </>
  );
}
