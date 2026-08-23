"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import type { DataConnection, Peer } from "peerjs";
import { ToolMentionPalette, UnifiedPaletteItem } from "../../../../components/ToolMentionPalette";
import { GLOBAL_TOOL_REGISTRY } from "../../../../config/toolRegistry";
import { ROLE_DEFINITIONS, RoleDefinition } from "../../../../components/RoleSwitcher";
import { Radio, ArrowLeft, Eye, Edit3, Send, CheckCircle2, Terminal, Sparkles, Shield } from "lucide-react";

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
  canEdit: boolean;
};

type ChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  role: string;
  roleLabel: string;
  text: string;
  timestamp: string;
  toolMentions?: { id: string; command: string; name?: string; iconName?: string }[];
  toolCards?: ToolCardData[];
};

function getRoleMeta(roleKey: string): RoleDefinition {
  return ROLE_DEFINITIONS.find((r) => r.role === roleKey) || ROLE_DEFINITIONS[0];
}

function RoomInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const roomId = params.roomId as string;
  const isHost = searchParams.get("isHost") === "true";
  const mode = searchParams.get("mode") || "edit";

  // Identity from URL query parameters
  const urlName = searchParams.get("name") || "";
  const urlRole = searchParams.get("role") || "section_controller";

  const [hasJoined, setHasJoined] = useState(Boolean(isHost || urlName));
  const [myName, setMyName] = useState(urlName || (isHost ? "Control Room (Host)" : ""));
  const [myRole, setMyRole] = useState(urlRole);
  const [myId, setMyId] = useState("");
  const [copyToast, setCopyToast] = useState<string | null>(null);

  // WebRTC PeerJS References
  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<Record<string, DataConnection>>({});
  const hostConnectionRef = useRef<DataConnection | null>(null);

  // Room State
  const [users, setUsers] = useState<Record<string, UserData>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");

  // Tool Mention State
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [selectedTools, setSelectedTools] = useState<UnifiedPaletteItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => () => { peerRef.current?.destroy(); }, []);

  // HOST: Initialize Peer
  useEffect(() => {
    if (!isHost) return;
    let mounted = true;

    import("peerjs").then(({ default: Peer }) => {
      if (!mounted) return;
      const peer = new Peer(roomId);
      peerRef.current = peer;

      peer.on("open", (id) => {
        setMyId(id);
        const meta = getRoleMeta(myRole);
        setUsers({
          [id]: {
            id,
            name: myName || "Host Controller",
            role: myRole,
            role_label: meta.role_label,
            color: meta.color,
            avatar: "tune",
            canEdit: true
          }
        });
      });

      peer.on("connection", (conn) => {
        connectionsRef.current[conn.peer] = conn;

        conn.on("data", (data: any) => {
          if (data.type === "INIT") {
            const meta = getRoleMeta(data.role || "section_controller");
            const newUser: UserData = {
              id: conn.peer,
              name: data.name || `Operator-${conn.peer.substring(0, 4)}`,
              role: data.role || "section_controller",
              role_label: meta.role_label,
              color: meta.color,
              avatar: "tune",
              canEdit: data.canEdit
            };
            setUsers((prev) => {
              const next = { ...prev, [conn.peer]: newUser };
              broadcast({ type: "SYNC_USERS", users: next });
              return next;
            });

            const joinMsg: ChatMessage = {
              id: Date.now().toString(),
              senderId: "SYSTEM",
              senderName: "System",
              role: "SYSTEM",
              roleLabel: "SYSTEM",
              text: `${data.name} (${meta.role_label}) connected to Google P2P mesh.`,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            };
            setMessages((prev) => {
              const next = [...prev, joinMsg];
              broadcast({ type: "SYNC_MESSAGES", messages: next });
              return next;
            });
          }

          if (data.type === "SEND_MESSAGE") {
            const newMsg: ChatMessage = {
              id: Date.now().toString(),
              senderId: conn.peer,
              senderName: data.senderName,
              role: data.role,
              roleLabel: data.roleLabel,
              text: data.text,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              toolMentions: data.toolMentions,
              toolCards: data.toolCards
            };
            setMessages((prev) => {
              const next = [...prev, newMsg];
              broadcast({ type: "SYNC_MESSAGES", messages: next });
              return next;
            });
          }
        });

        conn.on("close", () => {
          delete connectionsRef.current[conn.peer];
          setUsers((prev) => {
            const next = { ...prev };
            delete next[conn.peer];
            broadcast({ type: "SYNC_USERS", users: next });
            return next;
          });
        });
      });
    });

    return () => { mounted = false; };
  }, [isHost, roomId]);

  // CLIENT: Join Peer Room
  const joinRoom = async () => {
    if (!myName.trim()) return;
    setHasJoined(true);
    const { default: Peer } = await import("peerjs");
    const peer = new Peer();
    peerRef.current = peer;

    peer.on("open", (id) => {
      setMyId(id);
      const conn = peer.connect(roomId);
      hostConnectionRef.current = conn;
      conn.on("open", () => {
        conn.send({ type: "INIT", name: myName, role: myRole, canEdit: mode === "edit" });
      });
      conn.on("data", (data: any) => {
        if (data.type === "SYNC_USERS") setUsers(data.users);
        if (data.type === "SYNC_MESSAGES") setMessages(data.messages);
      });
    });
  };

  const broadcast = (data: any) => {
    Object.values(connectionsRef.current).forEach((c) => c.send(data));
  };

  // @ Mention Trigger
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

  // Transmit Message across WebRTC
  const handleSend = () => {
    if (!inputValue.trim() && selectedTools.length === 0) return;

    const toolMentions = selectedTools.map((t) => ({ id: t.id, command: t.command, name: t.name, iconName: t.iconName }));
    const toolCards: ToolCardData[] = [];
    
    selectedTools.forEach((t) => {
      const canonical = GLOBAL_TOOL_REGISTRY.find((g) => g.id === t.id);
      if (canonical && canonical.mockOutput) {
        const o = canonical.mockOutput();
        toolCards.push({ tool_id: t.id, header: o.header, badge: o.badge, details: o.details, summary: o.summary });
      }
    });

    const myUser = users[myId] || { name: myName, role: myRole, role_label: getRoleMeta(myRole).role_label };
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: myId,
      senderName: myUser.name,
      role: myUser.role,
      roleLabel: myUser.role_label,
      text: inputValue.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      toolMentions,
      toolCards
    };

    if (isHost) {
      setMessages((prev) => {
        const next = [...prev, newMsg];
        broadcast({ type: "SYNC_MESSAGES", messages: next });
        return next;
      });
    } else {
      hostConnectionRef.current?.send({
        type: "SEND_MESSAGE",
        senderName: myUser.name,
        role: myUser.role,
        roleLabel: myUser.role_label,
        text: inputValue.trim(),
        toolMentions,
        toolCards
      });
    }

    setInputValue("");
    setSelectedTools([]);
    setIsPaletteOpen(false);
  };

  const copyLink = (linkMode: string) => {
    const url = `${window.location.origin}/comms/room/${roomId}?mode=${linkMode}&role=${myRole}`;
    navigator.clipboard.writeText(url);
    setCopyToast(`Copied ${linkMode.toUpperCase()} link to clipboard!`);
    setTimeout(() => setCopyToast(null), 2500);
  };

  // ── Join Screen ──────────────────────────────────────────────────────────────
  if (!hasJoined && !isHost) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-140px)]">
        <div className="bg-[#1e1f20] rounded-3xl p-8 w-full max-w-md shadow-2xl space-y-6 border border-[#3c4043]">
          <div className="text-center space-y-1.5">
            <div className="w-14 h-14 rounded-2xl bg-[#1a3b68] border border-[#8ab4f8]/30 mx-auto flex items-center justify-center mb-3 shadow-md">
              <Radio className="w-7 h-7 text-[#8ab4f8]" />
            </div>
            <h2 className="text-lg font-semibold text-white">Join Google Tactical Mesh</h2>
            <p className="text-xs text-[#8e918f]">
              Mesh ID: <span className="text-[#8ab4f8] font-mono font-semibold">{roomId}</span>
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[11px] font-medium text-[#8e918f] uppercase tracking-wider block mb-1.5">
                Operator Name
              </label>
              <input
                className="w-full google-input p-3.5 text-white text-xs focus:outline-none"
                placeholder="e.g. Rajesh Kumar (Loco Pilot)..."
                value={myName}
                onChange={(e) => setMyName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && joinRoom()}
                autoFocus
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[#8e918f] uppercase tracking-wider block mb-1.5">
                Operational Clearance Role
              </label>
              <select
                value={myRole}
                onChange={(e) => setMyRole(e.target.value)}
                className="w-full google-input p-3.5 text-[#c4c7c5] text-xs focus:outline-none"
              >
                {ROLE_DEFINITIONS.map((r) => (
                  <option key={r.role} value={r.role} className="bg-[#1e1f20] text-white">
                    {r.role_label} — {r.dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={joinRoom}
            disabled={!myName.trim()}
            className="w-full py-3.5 bg-[#1a73e8] hover:bg-[#1b66ca] text-white font-medium text-xs rounded-full shadow-md active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
          >
            Connect to Mesh
          </button>
        </div>
      </div>
    );
  }

  const amIEditor = isHost || users[myId]?.canEdit;
  const userRole = users[myId]?.role || myRole;
  const myMeta = getRoleMeta(userRole);

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] gap-3.5 relative">
      {/* Header Bar */}
      <div className="flex items-center justify-between shrink-0 bg-[#1e1f20] rounded-2xl px-5 py-3.5 border border-[#2d2f31] shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/comms")}
            className="p-1.5 rounded-full text-[#8e918f] hover:text-white hover:bg-[#28292a] transition-colors"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#8ab4f8]" />
              Tactical Mesh: <span className="text-[#8ab4f8] font-mono">{roomId}</span>
            </h2>
            <p className="text-[11px] text-[#81c995] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]"></span>
              WebRTC Direct Mesh • Type <strong className="text-[#8ab4f8] font-mono">@</strong> to invoke tools
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isHost && (
            <>
              <button
                onClick={() => copyLink("view")}
                className="px-3.5 py-1.5 bg-[#28292a] hover:bg-[#333538] text-xs text-[#c4c7c5] hover:text-white rounded-full border border-[#3c4043] transition-all"
              >
                View Link
              </button>
              <button
                onClick={() => copyLink("edit")}
                className="px-3.5 py-1.5 bg-[#1a73e8] hover:bg-[#1b66ca] text-white text-xs font-medium rounded-full shadow-sm transition-all"
              >
                Edit Link
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 min-h-0 flex gap-3.5 overflow-hidden">
        
        {/* Chat Feed */}
        <div className="flex-1 bg-[#1e1f20] rounded-2xl flex flex-col overflow-hidden border border-[#2d2f31] shadow-lg relative">
          
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5 bg-[#131314] text-xs">
            {messages.map((msg) => {
              if (msg.senderId === "SYSTEM") {
                return (
                  <div key={msg.id} className="text-center my-1">
                    <span className="text-[11px] text-[#8e918f] bg-[#28292a] border border-[#3c4043] px-3.5 py-1 rounded-full shadow-sm">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              const isMe = msg.senderId === myId;
              const meta = getRoleMeta(msg.role);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] ${isMe ? "self-end items-end" : "self-start items-start"}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[11px] font-semibold ${meta.color}`}>{msg.senderName}</span>
                    <span className="text-[9px] text-[#8e918f] bg-[#1e1f20] border border-[#3c4043] px-1.5 py-0.2 rounded-full">
                      {msg.roleLabel}
                    </span>
                    <span className="text-[10px] font-mono text-[#8e918f]">{msg.timestamp}</span>
                  </div>

                  <div
                    className={`p-3.5 rounded-2xl border leading-relaxed ${
                      isMe
                        ? "bg-[#1a3b68] text-white border-[#8ab4f8]/40 rounded-tr-none shadow-md"
                        : "bg-[#28292a] text-[#e3e3e3] border-[#3c4043] rounded-tl-none shadow-md"
                    }`}
                  >
                    {msg.toolMentions && msg.toolMentions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {msg.toolMentions.map((tm, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#1e1f20] text-[#8ab4f8] border border-[#8ab4f8]/30 font-semibold"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>{tm.command}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="font-sans text-xs leading-relaxed">{msg.text}</div>

                    {msg.toolCards && msg.toolCards.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[#3c4043] space-y-2">
                        {msg.toolCards.map((card, i) => (
                          <div
                            key={i}
                            className="bg-[#1e1f20] border border-[#3c4043] rounded-xl p-3 space-y-1.5 font-mono text-xs"
                          >
                            <div className="flex items-center justify-between border-b border-[#3c4043] pb-1.5">
                              <span className="font-semibold text-[#8ab4f8]">{card.header}</span>
                              <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/30 font-semibold">
                                {card.badge}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] py-1">
                              {Object.entries(card.details).map(([k, v]) => (
                                <div key={k} className="flex justify-between py-0.5">
                                  <span className="text-[#8e918f]">{k}:</span>
                                  <span className="text-white font-medium">{v}</span>
                                </div>
                              ))}
                            </div>
                            <div className="text-[10px] text-[#c4c7c5] bg-[#131314] p-2 rounded-lg border border-[#28292a] leading-normal font-sans">
                              <strong className="text-[#8ab4f8]">Output:</strong> {card.summary}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer Input Area */}
          <div className="p-3.5 border-t border-[#2d2f31] bg-[#1e1f20] relative">
            <ToolMentionPalette
              isOpen={isPaletteOpen}
              searchQuery={paletteQuery}
              userRole={userRole}
              onSelectTool={handleSelectTool}
              onClose={() => setIsPaletteOpen(false)}
            />

            {selectedTools.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mb-2 px-1">
                <span className="text-[10px] font-medium text-[#8e918f] uppercase">Attached:</span>
                {selectedTools.map((t) => (
                  <span
                    key={t.id}
                    className="inline-flex items-center gap-1 bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/40 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium"
                  >
                    <span>{t.command}</span>
                    <button
                      onClick={() => setSelectedTools((p) => p.filter((x) => x.id !== t.id))}
                      className="hover:text-white ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  type="text"
                  placeholder={amIEditor ? "Message Google P2P mesh... (@ for tools)" : "View-only access mode"}
                  disabled={!amIEditor}
                  className="w-full google-input py-3 pl-4 pr-10 text-xs text-white placeholder:text-[#8e918f] focus:outline-none disabled:opacity-50"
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
                  onClick={() => setIsPaletteOpen((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8e918f] hover:text-[#8ab4f8] font-mono text-sm font-bold"
                  title="Open Tool Palette (@)"
                >
                  @
                </button>
              </div>

              <button
                onClick={handleSend}
                disabled={(!inputValue.trim() && selectedTools.length === 0) || !amIEditor}
                className="bg-[#1a73e8] hover:bg-[#1b66ca] text-white font-medium px-4 py-3 rounded-full transition-all disabled:opacity-40 shadow-md shrink-0 active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Peers Sidebar */}
        <div className="w-72 shrink-0 flex flex-col gap-3.5">
          <div className="bg-[#1e1f20] rounded-2xl flex flex-col overflow-hidden flex-1 border border-[#2d2f31] shadow-md">
            <div className="px-4 py-3 border-b border-[#2d2f31] bg-[#28292a] flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wide">
                Peers ({Object.keys(users).length})
              </span>
              <span className="text-[10px] text-[#81c995] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]"></span>
                Active
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {Object.values(users).map((user) => {
                const meta = getRoleMeta(user.role);
                return (
                  <div
                    key={user.id}
                    className="p-2.5 rounded-xl border border-[#3c4043] bg-[#28292a] flex items-center gap-2.5 shadow-sm"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border border-[#3c4043] bg-[#1e1f20] ${meta.color} font-bold text-xs`}
                    >
                      {user.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-white truncate flex items-center gap-1">
                        {user.name}
                        {user.id === myId && <span className="text-[10px] text-[#8ab4f8]">(You)</span>}
                      </div>
                      <div className="text-[10px] text-[#8e918f] truncate">{meta.role_label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Copy Toast Alert */}
      {copyToast && (
        <div className="fixed bottom-6 right-6 bg-[#1a73e8] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-3 z-50">
          <CheckCircle2 className="w-4 h-4" />
          <span>{copyToast}</span>
        </div>
      )}
    </div>
  );
}

export default function ChatRoom() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-[calc(100vh-140px)]">
          <div className="flex flex-col items-center gap-3">
            <Radio className="w-8 h-8 text-[#8ab4f8] animate-spin" />
            <span className="text-xs text-[#8e918f]">
              Connecting to Google Tactical Mesh...
            </span>
          </div>
        </div>
      }
    >
      <RoomInner />
    </Suspense>
  );
}
