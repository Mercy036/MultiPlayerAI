"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { ToolMentionPalette, UnifiedPaletteItem } from "../../../../components/ToolMentionPalette";
import { ROLE_DEFINITIONS, RoleDefinition } from "../../../../components/RoleSwitcher";
import { ArrowLeft, Send, Sparkles, UserPlus, ShieldAlert, Key } from "lucide-react";

type ToolCardData = {
  tool_id: string;
  header: string;
  badge: string;
  details: Record<string, string>;
  summary: string;
};

type UserData = {
  id: string;
  name: string;
  role: string;
  role_label: string;
  color: string;
  avatar: string;
};

type ChatMessage = {
  id: string;
  senderId?: string;
  sender_id?: string;
  senderName?: string;
  sender_name?: string;
  role: string;
  roleLabel?: string;
  role_label?: string;
  text?: string;
  content?: string;
  timestamp: string;
  toolMentions?: { id: string; command: string; name?: string; iconName?: string }[];
  toolCards?: ToolCardData[];
  tool_cards?: ToolCardData[];
};

function getRoleMeta(roleKey: string): RoleDefinition {
  return ROLE_DEFINITIONS.find((r) => r.role === roleKey) || ROLE_DEFINITIONS[2]; // Default to viewer
}

function RoomInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const roomId = params.roomId as string;
  
  // Get initial role from URL if present (typically admin on creation)
  const urlRole = searchParams.get("role") || "viewer";
  const urlName = searchParams.get("name") || "";

  const [hasJoined, setHasJoined] = useState(false);
  const [myName, setMyName] = useState(urlName);
  const [myRole, setMyRole] = useState(urlRole);
  const [myId, setMyId] = useState("");
  const [inviteToast, setInviteToast] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const [aiTyping, setAiTyping] = useState<string | null>(null);

  const [users, setUsers] = useState<Record<string, UserData>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");

  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [selectedTools, setSelectedTools] = useState<UnifiedPaletteItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, aiTyping]);

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const joinRoom = () => {
    if (!myName.trim()) return;
    setHasJoined(true);
    
    const currentMyId = myId || Math.random().toString(36).substring(7);
    setMyId(currentMyId);
    
    const meta = getRoleMeta(myRole);
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `ws://localhost:8000/ws/incident/${roomId}?user_id=${currentMyId}&name=${encodeURIComponent(myName)}&role=${myRole}&role_label=${encodeURIComponent(meta.role_label)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === "INITIAL_SYNC") {
        setMessages(data.incident?.messages || []);
        const mappedUsers: Record<string, UserData> = {};
        if (Array.isArray(data.participants)) {
          data.participants.forEach((p: any) => {
            const pMeta = getRoleMeta(p.role);
            mappedUsers[p.user_id] = {
              id: p.user_id,
              name: p.name,
              role: p.role,
              role_label: p.role_label || pMeta.role_label,
              color: pMeta.color,
              avatar: "user",
            };
          });
        }
        setUsers(mappedUsers);
      } 
      else if (data.type === "NEW_MESSAGE") {
        setAiTyping(null);
        setMessages((prev) => [...prev, data.message]);
      } 
      else if (data.type === "AI_TYPING") {
        setAiTyping(data.status);
      } 
      else if (data.type === "PARTICIPANT_JOINED" || data.type === "PARTICIPANT_LEFT") {
        const mappedUsers: Record<string, UserData> = {};
        if (Array.isArray(data.participants)) {
          data.participants.forEach((p: any) => {
            const pMeta = getRoleMeta(p.role);
            mappedUsers[p.user_id] = {
              id: p.user_id,
              name: p.name,
              role: p.role,
              role_label: p.role_label || pMeta.role_label,
              color: pMeta.color,
              avatar: "user",
            };
          });
        }
        setUsers(mappedUsers);
      }
      else if (data.type === "ROLE_UPDATED") {
        const mappedUsers: Record<string, UserData> = {};
        if (Array.isArray(data.participants)) {
          data.participants.forEach((p: any) => {
            const pMeta = getRoleMeta(p.role);
            mappedUsers[p.user_id] = {
              id: p.user_id,
              name: p.name,
              role: p.role,
              role_label: p.role_label || pMeta.role_label,
              color: pMeta.color,
              avatar: "user",
            };
          });
        }
        setUsers(mappedUsers);
        
        if (data.user_id === currentMyId) {
            setMyRole(data.new_role);
        }
      }
    };
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    const textBefore = val.slice(0, e.target.selectionStart || val.length);
    const match = textBefore.match(/@([\w-]*)$/);
    if (match) {
      setIsPaletteOpen(true);
      setPaletteQuery(match[1]);
    } else {
      setIsPaletteOpen(false);
      setPaletteQuery("");
    }
  };

  const handleSelectTool = (tool: UnifiedPaletteItem) => {
    if (!selectedTools.some((t) => t.id === tool.id)) {
      setSelectedTools((prev) => [...prev, tool]);
    }
    const pos = inputRef.current?.selectionStart || inputValue.length;
    const before = inputValue.slice(0, pos).replace(/@[\w-]*$/, "").trimEnd();
    setInputValue((before ? before + " " : "") + inputValue.slice(pos));
    setIsPaletteOpen(false);
    setPaletteQuery("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSend = () => {
    if (!inputValue.trim() && selectedTools.length === 0) return;

    const toolMentions = selectedTools.map((t) => ({ id: t.id, command: t.command, name: t.name, iconName: t.iconName }));
    const meta = getRoleMeta(myRole);

    const payload = {
      type: "SEND_MESSAGE",
      user_id: myId,
      user_name: myName,
      user_role: myRole,
      role_label: meta.role_label,
      content: inputValue.trim(),
      tool_mentions: toolMentions,
      ask_ai: inputValue.toLowerCase().includes("@ai")
    };

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }

    setInputValue("");
    setSelectedTools([]);
    setIsPaletteOpen(false);
  };

  const changeUserRole = (targetUserId: string, newRole: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    
    const meta = getRoleMeta(newRole);
    wsRef.current.send(JSON.stringify({
      type: "CHANGE_ROLE",
      target_user_id: targetUserId,
      new_role: newRole,
      new_role_label: meta.role_label
    }));
  };

  const copyInviteLink = (roleToShare: string) => {
    const url = `${window.location.origin}/comms/room/${roomId}?role=${roleToShare}`;
    navigator.clipboard.writeText(url);
    setInviteToast(true);
    setShowShareMenu(false);
    setTimeout(() => setInviteToast(false), 2000);
  };

  // Connect Screen
  if (!hasJoined) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#131314]">
        <div className="bg-[#1e1f20] rounded-2xl p-8 w-full max-w-sm shadow-xl space-y-6 border border-[#2d2f31]">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-white mb-2">Join Workspace</h2>
            <p className="text-xs text-[#8e918f]">ID: {roomId}</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#8e918f] block mb-1.5">Your Name</label>
              <input
                className="w-full bg-[#131314] border border-[#3c4043] rounded-lg p-3 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="Enter your name..."
                value={myName}
                onChange={(e) => setMyName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && joinRoom()}
                autoFocus
              />
            </div>
            {/* The role they are joining as is displayed just for clarity */}
            <div>
              <label className="text-xs font-medium text-[#8e918f] block mb-1.5">Joining as</label>
              <div className="w-full bg-[#1e1f20] border border-[#3c4043] rounded-lg p-3 text-[#c4c7c5] text-sm">
                {getRoleMeta(myRole).role_label}
              </div>
            </div>
          </div>

          <button
            onClick={joinRoom}
            disabled={!myName.trim()}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            Enter Room
          </button>
        </div>
      </div>
    );
  }

  // Active Chat Session
  const amIAdmin = myRole === "admin";
  const canChat = myRole === "admin" || myRole === "editor";

  return (
    <div className="flex h-screen bg-[#131314] overflow-hidden text-sm">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#131314]">
        
        {/* Header */}
        <div className="h-14 flex items-center justify-between px-6 border-b border-[#2d2f31] shrink-0 bg-[#1e1f20]">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/")}
              className="text-[#8e918f] hover:text-white transition-colors"
              title="Leave Room"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm font-medium text-white">Collaborative Space</h1>
            </div>
          </div>
          <div className="relative">
            <button
              onClick={() => setShowShareMenu(!showShareMenu)}
              className="flex items-center gap-2 px-3 py-1.5 bg-[#28292a] hover:bg-[#333538] text-white text-xs font-medium rounded-lg border border-[#3c4043] transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              {inviteToast ? "Copied!" : "Share Link"}
            </button>
            {showShareMenu && (
              <div className="absolute right-0 mt-2 w-40 bg-[#1e1f20] border border-[#3c4043] rounded-xl shadow-2xl py-1 z-50">
                <button
                  onClick={() => copyInviteLink("editor")}
                  className="w-full text-left px-4 py-2 text-xs text-white hover:bg-[#28292a] transition-colors"
                >
                  Copy Edit Link
                </button>
                <button
                  onClick={() => copyInviteLink("viewer")}
                  className="w-full text-left px-4 py-2 text-xs text-white hover:bg-[#28292a] transition-colors"
                >
                  Copy View Link
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <div className="text-center text-[#8e918f] text-xs mt-10">
              No messages yet. Send a message to start the conversation!
            </div>
          )}
          
          {messages.map((msg) => {
            const isSystem = (msg as any).sender_type === "SYSTEM";
            if (isSystem) {
               return (
                <div key={msg.id} className="flex justify-center">
                  <span className="text-xs text-[#8e918f] px-3 py-1 rounded-full bg-[#1e1f20] border border-[#2d2f31]">
                    {msg.content || msg.text}
                  </span>
                </div>
               );
            }

            const sId = msg.senderId || msg.sender_id || "";
            const isMe = sId === myId;
            const meta = getRoleMeta(msg.role);
            const content = msg.text || msg.content || "";

            return (
              <div key={msg.id} className={`flex flex-col max-w-[80%] ${isMe ? "self-end items-end ml-auto" : "self-start items-start"}`}>
                <div className="flex items-baseline gap-2 mb-1 px-1">
                  <span className="text-xs font-medium text-[#e3e3e3]">{msg.senderName || msg.sender_name}</span>
                  <span className={`text-[10px] ${meta.color}`}>{meta.role_label}</span>
                  <span className="text-[10px] text-[#5f6368]">{msg.timestamp}</span>
                </div>
                
                <div className={`px-4 py-2.5 rounded-2xl ${isMe ? "bg-blue-600 text-white rounded-tr-sm" : "bg-[#28292a] text-[#e3e3e3] rounded-tl-sm border border-[#3c4043]"}`}>
                  
                  {/* Render tools mentioned inline */}
                  {msg.toolMentions && msg.toolMentions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {msg.toolMentions.map((tm, idx) => (
                          <span key={idx} className="inline-flex items-center text-[10px] px-2 py-0.5 rounded bg-black/20 font-mono">
                            {tm.command}
                          </span>
                        ))}
                      </div>
                  )}

                  <div className="text-sm whitespace-pre-wrap leading-relaxed" dangerouslySetInnerHTML={{ __html: content.replace(/\n/g, '<br/>') }} />

                  {/* Render AI tool output cards if any */}
                  {msg.toolCards && msg.toolCards.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                        {msg.toolCards.map((card, i) => (
                          <div key={i} className="bg-black/20 rounded p-3 text-xs font-mono space-y-1">
                            <div className="font-semibold text-blue-300">{card.header}</div>
                            <div className="text-white/80">{card.summary}</div>
                          </div>
                        ))}
                      </div>
                  )}

                </div>
              </div>
            );
          })}
          
          {aiTyping && (
            <div className="flex items-center gap-2 self-start bg-[#28292a] border border-[#3c4043] px-4 py-2 rounded-2xl rounded-tl-none">
              <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
              <span className="text-xs text-blue-400">{aiTyping}</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Composer */}
        <div className="p-4 bg-[#1e1f20] border-t border-[#2d2f31] relative">
            <ToolMentionPalette
              isOpen={isPaletteOpen}
              searchQuery={paletteQuery}
              userRole={myRole}
              onSelectTool={handleSelectTool}
              onClose={() => setIsPaletteOpen(false)}
            />

            {selectedTools.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2 px-2">
                {selectedTools.map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-1 bg-blue-900/30 text-blue-400 border border-blue-500/30 px-2 py-1 rounded-md text-xs">
                    {t.command}
                    <button onClick={() => setSelectedTools((p) => p.filter((x) => x.id !== t.id))} className="hover:text-white ml-1">&times;</button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3">
              <input
                ref={inputRef}
                type="text"
                placeholder={canChat ? "Message... (type @ for AI tools)" : "You do not have permission to send messages."}
                disabled={!canChat}
                className="flex-1 bg-[#131314] border border-[#3c4043] rounded-xl py-3 px-4 text-sm text-white placeholder:text-[#8e918f] focus:outline-none focus:border-blue-500 disabled:opacity-50"
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isPaletteOpen) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              <button
                onClick={handleSend}
                disabled={(!inputValue.trim() && selectedTools.length === 0) || !canChat}
                className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl transition-colors disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
        </div>
      </div>

      {/* Participants Sidebar */}
      <div className="w-64 bg-[#1e1f20] border-l border-[#2d2f31] flex flex-col shrink-0">
        <div className="h-14 flex items-center px-4 border-b border-[#2d2f31]">
          <h2 className="text-xs font-semibold text-[#8e918f] uppercase tracking-wider">
            Participants ({Object.keys(users).length})
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {Object.values(users).map((user) => {
            const meta = getRoleMeta(user.role);
            return (
              <div key={user.id} className="flex flex-col gap-1 p-2 rounded-lg bg-[#28292a] border border-[#3c4043]">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-[#131314] border border-[#3c4043] flex items-center justify-center text-xs font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      {user.name} {user.id === myId && "(You)"}
                    </div>
                  </div>
                </div>

                {amIAdmin && user.id !== myId ? (
                  <div className="mt-1">
                    <select
                      value={user.role}
                      onChange={(e) => changeUserRole(user.id, e.target.value)}
                      className="w-full bg-[#131314] text-xs text-[#c4c7c5] border border-[#3c4043] rounded px-2 py-1 outline-none focus:border-blue-500"
                    >
                      {ROLE_DEFINITIONS.map(r => (
                        <option key={r.role} value={r.role}>{r.role_label}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className={`text-[10px] ${meta.color} font-medium px-8`}>
                    {meta.role_label}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ChatRoom() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-[#131314]">
          <div className="animate-pulse text-sm text-[#8e918f]">Loading room...</div>
        </div>
      }
    >
      <RoomInner />
    </Suspense>
  );
}
