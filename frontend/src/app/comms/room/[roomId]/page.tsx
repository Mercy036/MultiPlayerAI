"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import type { DataConnection, Peer } from "peerjs";

type UserData = {
  id: string;
  name: string;
  role: string;
  color: string;
  canEdit: boolean;
};

type ChatMessage = {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
};

const ROLES = ["Admin", "Head Technician", "Station Master", "Train Driver", "Guest"];
const COLORS = ["text-primary", "text-secondary", "text-tertiary", "text-error", "text-outline", "text-on-surface"];

export default function ChatRoom() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const roomId = params.roomId as string;
  const isHost = searchParams.get("isHost") === "true";
  const mode = searchParams.get("mode") || "edit"; // "view" or "edit"
  
  const [hasJoined, setHasJoined] = useState(isHost);
  const [myName, setMyName] = useState("");
  const [myId, setMyId] = useState("");
  
  // WebRTC State
  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<Record<string, DataConnection>>({});
  const hostConnectionRef = useRef<DataConnection | null>(null);

  // Application State
  const [users, setUsers] = useState<Record<string, UserData>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  
  // Host Controls
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      peerRef.current?.destroy();
    };
  }, []);

  // HOST: Initialize Room
  useEffect(() => {
    if (!isHost) return;
    
    let isMounted = true;
    
    import("peerjs").then(({ default: Peer }) => {
      if (!isMounted) return;
      
      const peer = new Peer(roomId);
      peerRef.current = peer;

      peer.on("open", (id) => {
        setMyId(id);
        setUsers({
          [id]: { id, name: "Host", role: "Admin", color: "text-primary", canEdit: true }
        });
      });

      peer.on("connection", (conn) => {
        connectionsRef.current[conn.peer] = conn;

        conn.on("data", (data: any) => {
          if (data.type === "INIT") {
            const newUser: UserData = {
              id: conn.peer,
              name: data.name,
              role: "Guest",
              color: "text-on-surface",
              canEdit: data.canEdit
            };
            setUsers(prev => {
              const next = { ...prev, [conn.peer]: newUser };
              broadcast({ type: "SYNC_USERS", users: next });
              return next;
            });
            
            const joinMsg: ChatMessage = {
              id: Date.now().toString(),
              senderId: "SYSTEM",
              text: `${data.name} joined the room.`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => {
              const next = [...prev, joinMsg];
              broadcast({ type: "SYNC_MESSAGES", messages: next });
              return next;
            });
          }
          
          if (data.type === "SEND_MESSAGE") {
            const newMsg: ChatMessage = {
              id: Date.now().toString(),
              senderId: conn.peer,
              text: data.text,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => {
              const next = [...prev, newMsg];
              broadcast({ type: "SYNC_MESSAGES", messages: next });
              return next;
            });
          }
        });

        conn.on("close", () => {
          delete connectionsRef.current[conn.peer];
          setUsers(prev => {
            const next = { ...prev };
            delete next[conn.peer];
            broadcast({ type: "SYNC_USERS", users: next });
            return next;
          });
        });
      });
    });
    
    return () => { isMounted = false; };
  }, [isHost, roomId]);

  // CLIENT: Join Room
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
        conn.send({ type: "INIT", name: myName, canEdit: mode === "edit" });
      });
      
      conn.on("data", (data: any) => {
        if (data.type === "SYNC_USERS") setUsers(data.users);
        if (data.type === "SYNC_MESSAGES") setMessages(data.messages);
      });
    });
  };

  const broadcast = (data: any) => {
    Object.values(connectionsRef.current).forEach(conn => conn.send(data));
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;
    
    if (isHost) {
      const newMsg: ChatMessage = {
        id: Date.now().toString(),
        senderId: myId,
        text: inputValue.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => {
        const next = [...prev, newMsg];
        broadcast({ type: "SYNC_MESSAGES", messages: next });
        return next;
      });
    } else {
      hostConnectionRef.current?.send({ type: "SEND_MESSAGE", text: inputValue.trim() });
    }
    setInputValue("");
  };

  const updateRole = (userId: string, role: string, color: string) => {
    setUsers(prev => {
      const next = { ...prev, [userId]: { ...prev[userId], role, color } };
      broadcast({ type: "SYNC_USERS", users: next });
      return next;
    });
    setSelectedUser(null);
  };

  const copyLink = (linkMode: string) => {
    const url = `${window.location.origin}/comms/room/${roomId}?mode=${linkMode}`;
    navigator.clipboard.writeText(url);
    alert(`${linkMode === 'view' ? 'View' : 'Edit'} link copied to clipboard!`);
  };

  if (!hasJoined && !isHost) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-140px)]">
        <div className="bento-card bg-surface-container-low p-8 max-w-md w-full flex flex-col gap-6 items-center text-center">
          <span className="material-symbols-outlined text-6xl text-primary animate-pulse">public</span>
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Join Chat Room</h2>
            <p className="font-label-sm text-on-surface-variant uppercase tracking-wider mt-1">Room ID: {roomId.substring(0,8)}...</p>
          </div>
          
          <input 
            className="w-full bg-surface border border-outline-variant p-3 rounded text-on-surface focus:outline-none focus:border-primary font-status-code"
            placeholder="Enter your name..."
            value={myName}
            onChange={e => setMyName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && joinRoom()}
          />
          
          <button 
            onClick={joinRoom}
            disabled={!myName.trim()}
            className="w-full py-3 bg-primary text-on-primary font-label-sm uppercase rounded shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-110 active:scale-95 disabled:opacity-50 transition-all"
          >
            Connect
          </button>
        </div>
      </div>
    );
  }

  const amIEditor = isHost || users[myId]?.canEdit;

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] gap-4 relative">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/comms')} className="text-on-surface-variant hover:text-primary transition-colors">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">forum</span>
              Room: {roomId.substring(0,8)}
            </h2>
            <p className="font-timestamp text-timestamp text-status-online flex items-center gap-1 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-status-online animate-pulse"></span> P2P WebRTC Connected
            </p>
          </div>
        </div>

        {isHost && (
          <div className="flex gap-2">
            <button onClick={() => copyLink('view')} className="px-3 py-1.5 border border-outline-variant rounded font-label-sm uppercase hover:bg-surface-container transition-colors text-xs text-on-surface flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">visibility</span> Copy View Link
            </button>
            <button onClick={() => copyLink('edit')} className="px-3 py-1.5 bg-secondary-container text-on-secondary-container rounded font-label-sm uppercase hover:brightness-110 transition-colors text-xs flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">edit</span> Copy Edit Link
            </button>
          </div>
        )}
      </div>

      {/* Main Layout */}
      <div className="flex-1 min-h-0 flex gap-4 overflow-hidden">
        
        {/* Chat Area */}
        <div className="flex-1 bento-card bg-surface flex flex-col border border-outline-variant overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDIiLz4KPC9zdmc+')]">
            {messages.map(msg => {
              if (msg.senderId === "SYSTEM") {
                return (
                  <div key={msg.id} className="w-full text-center py-2">
                    <span className="font-timestamp text-timestamp text-on-surface-variant bg-surface-container px-2 py-1 rounded-full">{msg.text}</span>
                  </div>
                );
              }
              
              const isMe = msg.senderId === myId;
              const sender = users[msg.senderId];
              
              return (
                <div key={msg.id} className={`flex flex-col max-w-[80%] ${isMe ? 'self-end items-end' : 'self-start items-start'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {!isMe && sender && (
                      <span className={`font-label-sm text-[10px] uppercase ${sender.color}`}>
                        {sender.name} <span className="opacity-60 font-timestamp ml-1">({sender.role})</span>
                      </span>
                    )}
                    <span className="font-timestamp text-[9px] text-on-surface-variant uppercase">{msg.timestamp}</span>
                  </div>
                  <div className={`p-3 rounded-lg border font-body-md text-sm leading-relaxed ${
                    isMe 
                      ? 'bg-primary-container border-primary-fixed text-on-primary-container rounded-tr-none' 
                      : 'bg-surface-container-low border-outline-variant text-on-surface rounded-tl-none'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-outline-variant bg-surface-container-lowest">
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder={amIEditor ? "Transmit message..." : "You have view-only access."}
                disabled={!amIEditor}
                className="w-full bg-surface-container border border-outline-variant rounded py-3 pl-4 pr-12 font-status-code text-sm text-on-surface focus:outline-none focus:border-primary placeholder:text-on-surface-variant/50 transition-colors disabled:opacity-50"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              />
              <button 
                onClick={handleSend}
                className="absolute right-2 text-primary hover:text-primary-fixed hover:bg-primary-container p-2 rounded transition-colors flex items-center justify-center disabled:opacity-50"
                disabled={!inputValue.trim() || !amIEditor}
              >
                <span className="material-symbols-outlined">send</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Users Sidebar */}
        <div className="w-72 shrink-0 bento-card bg-surface-container-low flex flex-col border border-outline-variant overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant bg-surface-container flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">groups</span>
            <span className="font-label-sm text-label-sm text-on-surface uppercase tracking-wider">Active Users ({Object.keys(users).length})</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
            {Object.values(users).map(user => (
              <div 
                key={user.id} 
                onClick={() => isHost && user.id !== myId && setSelectedUser(user)}
                className={`p-3 rounded border border-outline-variant flex items-center gap-3 bg-surface ${isHost && user.id !== myId ? 'cursor-pointer hover:border-primary transition-colors' : ''}`}
              >
                <div className={`w-10 h-10 rounded-full bg-surface-container-highest border border-outline flex items-center justify-center shrink-0 ${user.color}`}>
                  <span className="material-symbols-outlined text-[20px]">person</span>
                </div>
                <div className="min-w-0">
                  <div className="font-label-sm text-label-sm text-on-surface truncate flex items-center gap-2">
                    {user.name} {user.id === myId && "(You)"}
                    {!user.canEdit && <span className="material-symbols-outlined text-[12px] text-on-surface-variant" title="View Only">visibility</span>}
                  </div>
                  <div className="font-timestamp text-[10px] text-on-surface-variant truncate opacity-70 uppercase">{user.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Role Manager Modal (Host Only) */}
      {isHost && selectedUser && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bento-card bg-surface border border-outline-variant p-6 max-w-sm w-full shadow-2xl flex flex-col gap-4">
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface">Manage Role</h3>
              <p className="font-timestamp text-timestamp text-on-surface-variant mt-1">Assign role to {selectedUser.name}</p>
            </div>
            
            <div className="flex flex-col gap-2">
              <label className="font-label-sm text-xs text-on-surface uppercase tracking-wider">Role</label>
              <select 
                className="bg-surface-container border border-outline-variant rounded p-2 text-on-surface font-status-code text-sm focus:outline-none focus:border-primary"
                defaultValue={selectedUser.role}
                id="role-select"
              >
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-label-sm text-xs text-on-surface uppercase tracking-wider">Color Badge</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map(c => (
                  <button 
                    key={c} 
                    onClick={() => {
                      const select = document.getElementById('role-select') as HTMLSelectElement;
                      updateRole(selectedUser.id, select.value, c);
                    }}
                    className={`w-8 h-8 rounded-full border ${c.replace('text-', 'bg-')} bg-opacity-20 border-outline-variant hover:border-primary transition-all flex items-center justify-center`}
                  >
                    <span className={`material-symbols-outlined text-[16px] ${c}`}>badge</span>
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={() => setSelectedUser(null)}
              className="mt-2 w-full py-2 bg-transparent border border-outline-variant text-on-surface font-label-sm uppercase rounded hover:bg-surface-variant transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
