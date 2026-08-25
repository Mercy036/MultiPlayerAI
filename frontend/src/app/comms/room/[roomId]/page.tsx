"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ToolMentionPalette, UnifiedPaletteItem } from "../../../../components/ToolMentionPalette";
import { ROLE_DEFINITIONS, RoleDefinition } from "../../../../components/RoleSwitcher";
import { RichMessageRenderer, RichToolCard, ToolCardData } from "../../../../components/RichMessageRenderer";
import {
  ArrowLeft, Send, Sparkles, UserPlus, Clock, ShieldCheck,
  ShieldX, Users, AlertTriangle, CheckCircle2, XCircle, Activity,
  LogOut
} from "lucide-react";

type UserData = { id: string; name: string; role: string; role_label: string; color: string; avatar: string };
type WaitingUser = { user_id: string; name: string; requested_at: string };
type ChatMessage = {
  id: string;
  senderId?: string; sender_id?: string;
  senderName?: string; sender_name?: string;
  role: string; roleLabel?: string; role_label?: string;
  text?: string; content?: string;
  timestamp: string;
  toolMentions?: { id: string; command: string; name?: string; iconName?: string }[];
  toolCards?: ToolCardData[]; tool_cards?: ToolCardData[];
  isAiResponse?: boolean; sender_type?: string;
};

function getRoleMeta(roleKey: string): RoleDefinition {
  return ROLE_DEFINITIONS.find((r) => r.role === roleKey) || ROLE_DEFINITIONS[2];
}

function saveRoomToHistory(roomId: string) {
  try {
    const stored = localStorage.getItem("trustmebro_recent_rooms");
    const rooms: string[] = stored ? JSON.parse(stored) : [];
    if (!rooms.includes(roomId)) rooms.unshift(roomId);
    localStorage.setItem("trustmebro_recent_rooms", JSON.stringify(rooms.slice(0, 10)));
  } catch (e) {}
}

/* ─────────────────────── small helpers ─────────────────────── */
function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const s = size === "sm" ? "w-6 h-6 text-[10px]" : "w-8 h-8 text-[12px]";
  return (
    <div className={`${s} rounded-md flex items-center justify-center font-semibold bg-white/[0.06] border border-white/[0.1] text-white/80 shrink-0`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

/* ══════════════════════════ MAIN COMPONENT ══════════════════════════ */
function RoomInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomId = params.roomId as string;

  const [connectionState, setConnectionState] = useState<"connect" | "waiting" | "denied" | "active">("connect");
  const [myName, setMyName]   = useState("");
  const [myRole, setMyRole]   = useState("viewer");
  const [myId, setMyId]       = useState("");
  const [inviteToast, setInviteToast] = useState(false);

  const isDemo = roomId === "demo-agra";

  const wsRef = useRef<WebSocket | null>(null);
  const [aiTyping, setAiTyping]   = useState<string | null>(null);
  const [users, setUsers]         = useState<Record<string, UserData>>({});
  const [messages, setMessages]   = useState<ChatMessage[]>([]);
  const [waitingUsers, setWaitingUsers] = useState<WaitingUser[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isPaletteOpen, setIsPaletteOpen]   = useState(false);
  const [paletteQuery, setPaletteQuery]     = useState("");
  const [selectedTools, setSelectedTools]   = useState<UnifiedPaletteItem[]>([]);
  const inputRef     = useRef<HTMLTextAreaElement>(null);
  const messagesEnd  = useRef<HTMLDivElement>(null);

  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, aiTyping]);

  /* WebSocket connect */
  const connectToWebSocket = (name: string, id: string, role: string, tempParam?: string) => {
    const activeTemplate = tempParam || searchParams.get("template") || "";
    saveRoomToHistory(roomId);
    sessionStorage.setItem(`trustmebro_session_${roomId}`, JSON.stringify({ myName: name, myId: id, myRole: role, template: activeTemplate }));

    if (isDemo) {
      setConnectionState("active");
      setMyRole(role);
      setMessages([
        {
          id: "demo-1",
          sender_name: "System",
          content: "Incident Room [Agra-Prayagraj Sector 4] initialized.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          role: "system",
          sender_type: "SYSTEM"
        }
      ]);
      const meta = getRoleMeta(role);
      setUsers({
        [id]: { id, name, role, role_label: meta.role_label, color: meta.color, avatar: "user" }
      });
      return;
    }

    const ws = new WebSocket(
      `ws://localhost:8000/ws/incident/${roomId}?user_id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}&role=${role}&role_label=${encodeURIComponent(getRoleMeta(role).role_label)}&template=${activeTemplate}`
    );
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const mapUsers = (arr: any[]): Record<string, UserData> => {
        const m: Record<string, UserData> = {};
        arr?.forEach((p: any) => {
          const meta = getRoleMeta(p.role);
          m[p.user_id] = { id: p.user_id, name: p.name, role: p.role, role_label: p.role_label || meta.role_label, color: meta.color, avatar: "user" };
        });
        return m;
      };

      if (data.type === "INITIAL_SYNC") {
        setConnectionState("active");
        setMyRole(data.incident?.participants?.[id]?.role || role);
        setMessages(data.incident?.messages || []);
        setUsers(mapUsers(data.participants));
      } else if (data.type === "WAITING_ROOM_STATUS") {
        setConnectionState("waiting");
      } else if (data.type === "ACCESS_GRANTED") {
        setConnectionState("active");
        setMyRole(data.role);
        setMessages(data.incident?.messages || []);
        setUsers(mapUsers(data.participants));
      } else if (data.type === "ACCESS_DENIED") {
        setConnectionState("denied");
      } else if (data.type === "NEW_MESSAGE") {
        setAiTyping(null);
        setMessages((prev) => [...prev, data.message]);
      } else if (data.type === "AI_TYPING") {
        setAiTyping(data.status);
      } else if (["PARTICIPANT_JOINED", "PARTICIPANT_LEFT", "ROLE_UPDATED"].includes(data.type)) {
        setUsers(mapUsers(data.participants));
        if (data.type === "ROLE_UPDATED" && data.user_id === id) setMyRole(data.new_role);
      } else if (data.type === "WAITING_USERS_UPDATE") {
        setWaitingUsers(data.waiting_users || []);
      }
    };
  };

  /* Restore session on mount */
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(`trustmebro_session_${roomId}`);
      if (stored) {
        const d = JSON.parse(stored);
        if (d.myName && d.myId) {
          setMyName(d.myName); setMyId(d.myId);
          if (d.myRole) setMyRole(d.myRole);
          connectToWebSocket(d.myName, d.myId, d.myRole || "viewer", d.template || searchParams.get("template") || "");
        }
      }
    } catch (e) {}
    return () => { wsRef.current?.close(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const joinRoom = () => {
    if (!myName.trim()) return;
    const id = myId || Math.random().toString(36).substring(7);
    setMyId(id);
    connectToWebSocket(myName, id, myRole, searchParams.get("template") || "");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`; // auto expand up to max-height 160px
    const val = e.target.value;
    setInputValue(val);
    const m = val.slice(0, e.target.selectionStart || val.length).match(/@([\w-]*)$/);
    if (m) { setIsPaletteOpen(true); setPaletteQuery(m[1]); }
    else { setIsPaletteOpen(false); setPaletteQuery(""); }
  };

  const handleSelectTool = (tool: UnifiedPaletteItem) => {
    if (!selectedTools.some((t) => t.id === tool.id)) setSelectedTools((p) => [...p, tool]);
    const pos = inputRef.current?.selectionStart || inputValue.length;
    const before = inputValue.slice(0, pos).replace(/@[\w-]*$/, "").trimEnd();
    setInputValue((before ? before + " " : "") + inputValue.slice(pos));
    setIsPaletteOpen(false); setPaletteQuery("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSend = () => {
    if (!inputValue.trim() && selectedTools.length === 0) return;

    if (isDemo) {
      const newMsg = {
        id: Date.now().toString(),
        sender_id: myId, sender_name: myName, role: myRole, role_label: getRoleMeta(myRole).role_label,
        content: inputValue.trim(),
        toolMentions: selectedTools.map((t) => ({ id: t.id, command: t.command, name: t.name, iconName: t.iconName })),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sender_type: "USER"
      };
      setMessages(prev => [...prev, newMsg]);

      const mentionedAgent = selectedTools[0];
      if (mentionedAgent) {
        setAiTyping("typing");
        setTimeout(() => {
          setAiTyping(null);
          import("../../../../config/specializedAgents").then((m) => {
             const agentConfig = m.getSpecializedAgent(mentionedAgent.id);
             if (agentConfig) {
               setMessages(prev => [...prev, {
                 id: Date.now().toString(),
                 sender_name: agentConfig.name,
                 content: "",
                 toolCards: [{ tool_id: agentConfig.id, ...(agentConfig.execute({ roomId, roomName: "demo", transcript: "", userQuery: inputValue.trim(), callerName: myName, callerRole: myRole }) as any) }],
                 timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                 sender_type: "AI",
                 isAiResponse: true,
                 role: "ai"
               }]);
             }
          });
        }, Math.floor(Math.random() * 3000) + 4000); // Random delay between 4 to 7 seconds
      }
      setInputValue(""); setSelectedTools([]); setIsPaletteOpen(false); if (inputRef.current) inputRef.current.style.height = "auto";
      return;
    }

    const payload = {
      type: "SEND_MESSAGE",
      user_id: myId, user_name: myName, user_role: myRole,
      role_label: getRoleMeta(myRole).role_label,
      content: inputValue.trim(),
      tool_mentions: selectedTools.map((t) => ({ id: t.id, command: t.command, name: t.name, iconName: t.iconName })),
      ask_ai: inputValue.toLowerCase().includes("@ai") || selectedTools.length > 0,
    };
    if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(payload));
    setInputValue(""); setSelectedTools([]); setIsPaletteOpen(false); if (inputRef.current) inputRef.current.style.height = "auto";
  };

  const approveUser = (uid: string, role: string) => {
    wsRef.current?.send(JSON.stringify({ type: "APPROVE_USER", target_user_id: uid, role, role_label: getRoleMeta(role).role_label }));
  };
  const denyUser = (uid: string) => {
    wsRef.current?.send(JSON.stringify({ type: "DENY_USER", target_user_id: uid }));
  };
  const changeUserRole = (uid: string, newRole: string) => {
    wsRef.current?.send(JSON.stringify({ type: "CHANGE_ROLE", target_user_id: uid, new_role: newRole, new_role_label: getRoleMeta(newRole).role_label }));
  };
  const copyInviteLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/comms/room/${roomId}`);
    setInviteToast(true);
    setTimeout(() => setInviteToast(false), 2000);
  };

  /* ─────────────── Connect Screen ─────────────── */
  if (connectionState === "connect") {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#000]">
        <div className="w-full max-w-sm mx-auto px-4">
          <div className="rounded-xl border border-white/10 bg-[#0a0a0a] p-8 space-y-6">
            <div>
              <h1 className="text-lg font-semibold text-white mb-1">Join workspace</h1>
              <p className="text-sm text-white/50">You need a name to enter this room.</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">Display name</label>
                <input
                  className="w-full bg-black border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/30 transition-colors"
                  placeholder="Your name..."
                  value={myName}
                  onChange={(e) => setMyName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && joinRoom()}
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">Join as</label>
                <select
                  value={myRole}
                  onChange={(e) => setMyRole(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-white/30 transition-colors"
                >
                  <option value="editor">Responder (can chat)</option>
                  <option value="viewer">Observer (read only)</option>
                </select>
              </div>
            </div>

            <button
              onClick={joinRoom}
              disabled={!myName.trim()}
              className="w-full bg-white text-black text-sm font-semibold py-2.5 rounded-lg hover:bg-white/90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
            >
              Request access
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ─────────────── Waiting Screen ─────────────── */
  if (connectionState === "waiting") {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#000]">
        <div className="w-full max-w-sm mx-auto px-4 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white/[0.06] border border-white/10">
            <Clock className="w-6 h-6 text-white/60" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Waiting for approval</h2>
            <p className="text-sm text-white/50 mt-1">An admin will let you in shortly.</p>
          </div>
          <div className="text-left rounded-xl border border-white/10 bg-[#0a0a0a] p-4">
            <p className="text-xs text-white/40 mb-2 uppercase tracking-wider font-medium">Your request</p>
            <p className="text-sm font-medium text-white">{myName}</p>
            <p className="text-xs text-white/30 mt-0.5 font-mono">{roomId}</p>
          </div>
          <button onClick={() => router.push("/")} className="text-sm text-white/40 hover:text-white/70 transition-colors">
            Cancel and go back
          </button>
        </div>
      </div>
    );
  }

  /* ─────────────── Denied Screen ─────────────── */
  if (connectionState === "denied") {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#000]">
        <div className="w-full max-w-sm mx-auto px-4 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20">
            <ShieldX className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Access denied</h2>
            <p className="text-sm text-white/50 mt-1">The admin has declined your request.</p>
          </div>
          <button onClick={() => router.push("/")} className="w-full bg-white/[0.08] hover:bg-white/[0.12] text-white text-sm font-medium py-2.5 rounded-lg border border-white/10 transition-colors">
            Return to dashboard
          </button>
        </div>
      </div>
    );
  }

  /* ─────────────── Active Chat ─────────────── */
  const amIAdmin = myRole === "admin";
  const canChat  = myRole === "admin" || myRole === "editor";

  const template = searchParams.get("template");
  let roomLabel = "Incident Room";
  let headerTitle = "Live Communications";
  let headerSubtitle = `${Object.keys(users).length} participant${Object.keys(users).length !== 1 ? "s" : ""} active`;

  if (template === "ner") {
    roomLabel = "NER Logistics";
    headerTitle = "NER Smart Logistics Hub";
    headerSubtitle = "Sikkim/NER District Connectivity & Disruption Feeds";
  } else if (template === "rail") {
    roomLabel = "Railway Planner";
    headerTitle = "Automatic Railway Block Planner";
    headerSubtitle = "Coordinated Scheduling (TMS + SMMS + TDMS)";
  }

  return (
    <div className="fixed inset-0 z-[200] flex bg-[#000] text-white" style={{ fontFamily: "var(--font-google-sans), Inter, sans-serif" }}>

      {/* ── Left sidebar ── */}
      <div className="w-60 shrink-0 flex flex-col border-r border-white/[0.08] bg-[#0a0a0a]">

        {/* Room info */}
        <div className="px-4 pt-5 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-[13px] font-semibold truncate">{roomLabel}</span>
          </div>
          <p className="text-[11px] text-white/30 font-mono truncate">{roomId}</p>
        </div>

        {/* My badge */}
        <div className="px-4 py-3 border-b border-white/[0.08]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/60 bg-white/[0.06] px-2 py-1 rounded-md border border-white/[0.08]">
            <ShieldCheck className="w-3 h-3" />
            {getRoleMeta(myRole).role_label}
          </span>
        </div>

        {/* Lobby (admin) */}
        {amIAdmin && waitingUsers.length > 0 && (
          <div className="border-b border-white/[0.08]">
            <div className="flex items-center gap-2 px-4 py-2.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Lobby ({waitingUsers.length})</span>
            </div>
            <div className="px-3 pb-3 space-y-2">
              {waitingUsers.map((wu) => (
                <div key={wu.user_id} className="rounded-lg bg-black/40 border border-white/[0.08] p-2.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <Avatar name={wu.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] font-medium truncate">{wu.name}</div>
                      <div className="text-[10px] text-white/30">{wu.requested_at}</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => approveUser(wu.user_id, "editor")} className="flex-1 py-1 text-[10px] font-medium rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-colors flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Editor
                    </button>
                    <button onClick={() => approveUser(wu.user_id, "viewer")} className="flex-1 py-1 text-[10px] font-medium rounded bg-white/[0.06] hover:bg-white/[0.1] text-white/60 border border-white/10 transition-colors flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Viewer
                    </button>
                    <button onClick={() => denyUser(wu.user_id)} className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors">
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Participants */}
        <div className="flex-1 overflow-y-auto py-2">
          <div className="flex items-center gap-2 px-4 py-2 mb-1">
            <Users className="w-3 h-3 text-white/30" />
            <span className="text-[10px] font-semibold text-white/30 uppercase tracking-widest">
              Members · {Object.keys(users).length}
            </span>
          </div>
          <div className="px-2 space-y-0.5">
            {Object.values(users).map((user) => (
              <div key={user.id} className="flex flex-col gap-1.5 px-2 py-1.5 rounded-lg hover:bg-white/[0.04] transition-colors">
                <div className="flex items-center gap-2">
                  <Avatar name={user.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-medium truncate">
                      {user.name} {user.id === myId && <span className="text-white/30 text-[10px] font-normal">(you)</span>}
                    </div>
                    <div className="text-[10px] text-white/40">{user.role_label}</div>
                  </div>
                </div>
                {amIAdmin && user.id !== myId && (
                  <select
                    value={user.role}
                    onChange={(e) => changeUserRole(user.id, e.target.value)}
                    className="w-full text-[11px] bg-black border border-white/10 text-white/70 rounded px-2 py-1 focus:outline-none"
                  >
                    {ROLE_DEFINITIONS.map((r) => <option key={r.role} value={r.role}>{r.role_label}</option>)}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Leave button */}
        <div className="p-3 border-t border-white/[0.08]">
          <button
            onClick={() => { wsRef.current?.close(); router.push("/"); }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-medium text-white/40 hover:text-white/70 hover:bg-white/[0.05] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Leave room
          </button>
        </div>
      </div>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Header */}
        <div className="h-[57px] shrink-0 flex items-center justify-between px-6 border-b border-white/[0.08] bg-[#000]">
          <div>
            <h1 className="text-[14px] font-semibold">{headerTitle}</h1>
            <p className="text-[11px] text-white/40">{headerSubtitle}</p>
          </div>
          <button
            onClick={copyInviteLink}
            className="flex items-center gap-2 px-3 py-1.5 text-[12px] font-medium rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {inviteToast ? "Link copied!" : "Share link"}
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="max-w-2xl mx-auto space-y-0">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[60vh] gap-3 text-center">
                <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                  <Activity className="w-5 h-5 text-white/30" />
                </div>
                <div>
                  <p className="text-[14px] font-medium text-white/70">Workspace is live</p>
                  <p className="text-[13px] text-white/40 mt-1">
                    Type a message to start. Use{" "}
                    <code className="text-white/60 bg-white/[0.08] px-1.5 py-0.5 rounded text-[12px] font-mono">@ai</code>
                    {" "}to invoke AI.
                  </p>
                </div>
              </div>
            )}

            {messages.map((msg) => {
              if ((msg as any).sender_type === "SYSTEM") {
                return (
                  <div key={msg.id} className="flex justify-center py-3">
                    <span className="text-[11px] text-white/30 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.06]">
                      {msg.content || msg.text}
                    </span>
                  </div>
                );
              }

              const content    = msg.text || msg.content || "";
              const senderName = msg.senderName || msg.sender_name || "Unknown";
              const isAi       = (msg as any).isAiResponse || (msg as any).sender_type === "AI";
              const toolCards  = msg.toolCards || (msg as any).tool_cards || [];
              const toolMentions = msg.toolMentions || (msg as any).tool_mentions || [];

              return (
                <div key={msg.id} className="group flex gap-3.5 py-3 px-3 -mx-3 rounded-xl hover:bg-white/[0.02] transition-colors">
                  <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-[12px] font-semibold bg-white/[0.07] border border-white/[0.1]">
                    {isAi ? <Sparkles className="w-4 h-4 text-blue-400" /> : senderName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-[13px] font-semibold">{isAi ? "AI Assistant" : senderName}</span>
                      <span className="text-[11px] text-white/30">{msg.timestamp}</span>
                    </div>

                    {toolMentions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        {toolMentions.map((tm: any, i: number) => (
                          <span key={i} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            {tm.command}
                          </span>
                        ))}
                      </div>
                    )}

                    <RichMessageRenderer
                      content={content}
                      toolCards={toolCards}
                      isAi={isAi}
                    />
                  </div>
                </div>
              );
            })}

            {aiTyping && (
              <div className="flex gap-3.5 py-3 px-3 -mx-3">
                <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-white/[0.07] border border-white/[0.1]">
                  <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
                </div>
                <div className="flex items-center gap-1.5 text-[13px] text-white/40">
                  <span className="w-1.5 h-1.5 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}
            <div ref={messagesEnd} />
          </div>
        </div>

        {/* Composer */}
        <div className="shrink-0 px-6 pb-6 pt-3 border-t border-white/[0.08] bg-[#000]">
          <div className="max-w-2xl mx-auto relative">
            <ToolMentionPalette
              isOpen={isPaletteOpen}
              searchQuery={paletteQuery}
              userRole={myRole}
              onSelectTool={handleSelectTool}
              onClose={() => setIsPaletteOpen(false)}
            />

            {selectedTools.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedTools.map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    {t.command}
                    <button onClick={() => setSelectedTools((p) => p.filter((x) => x.id !== t.id))} className="ml-1 opacity-60 hover:opacity-100">&times;</button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-end gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 focus-within:border-white/20 focus-within:bg-white/[0.05] transition-all shadow-sm">
              <textarea
                ref={inputRef}
                rows={1}
                placeholder={canChat ? "Message the workspace... (@ai for AI help)" : "You're in observer mode — read only"}
                disabled={!canChat}
                className="flex-1 bg-transparent border-none text-[15px] text-white placeholder:text-white/30 focus:outline-none disabled:opacity-40 resize-none min-h-[26px] max-h-40 overflow-y-auto leading-relaxed pt-0.5"
                value={inputValue}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isPaletteOpen) {
                    e.preventDefault(); handleSend();
                  }
                }}
              />
              <button
                onClick={handleSend}
                disabled={(!inputValue.trim() && selectedTools.length === 0) || !canChat}
                className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg bg-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/90 transition-opacity"
              >
                <Send className="w-3.5 h-3.5 text-black" />
              </button>
            </div>
            <p className="text-[11px] text-white/20 text-center mt-2">Shift+Enter for new line</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatRoom() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#000]">
        <p className="text-sm text-white/40">Loading workspace...</p>
      </div>
    }>
      <RoomInner />
    </Suspense>
  );
}
