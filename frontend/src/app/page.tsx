"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { RoleSwitcher, ROLE_DEFINITIONS, UserSessionProfile } from "../components/RoleSwitcher";
import { ToolMentionPalette, UnifiedPaletteItem } from "../components/ToolMentionPalette";
import { GLOBAL_TOOL_REGISTRY, ToolItem } from "../config/toolRegistry";
import { SPECIALIZED_AGENT_REGISTRY, SpecializedAgentTool } from "../config/specializedAgents";
import {
  Hash,
  Plus,
  Share2,
  Users,
  Sparkles,
  Send,
  Terminal,
  Clock,
  CheckCircle2,
  Copy,
  Sliders,
  Shield,
  Activity,
  Database,
  GitPullRequest,
  FileText,
  Radio,
  Search,
  MessageSquare,
  Zap,
  Info,
  Paperclip,
  TrendingUp,
  SearchCheck,
  History,
  AlertTriangle,
  FileCheck,
  GitCompare,
  FileSpreadsheet,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  Eye,
  Edit3,
  Download,
  Flame,
  CheckSquare,
  Lock,
  Unlock,
  AlertCircle
} from "lucide-react";

type VisualOutputPayload = {
  header: string;
  badge: string;
  badgeColor: string;
  summary: string;
  metrics?: Record<string, string>;
  insights?: string[];
  actionItems?: string[];
  visualType?: "trends" | "rca_breakdown" | "comparison" | "report_dossier" | "historical_list";
  visualData?: any;
};

type Message = {
  id: string;
  roomId: string;
  sender_type: "HUMAN" | "AI" | "SYSTEM";
  sender_id: string;
  sender_name: string;
  role: string;
  role_label?: string;
  content: string;
  timestamp: string;
  isAiResponse?: boolean;
  attachedContext?: string;
  tool_mentions?: { id: string; command: string; name?: string }[];
  visualCard?: VisualOutputPayload;
};

type RoomMember = {
  id: string;
  name: string;
  role_label: string;
  color: string;
  isOnline: boolean;
};

type RoomInfo = {
  id: string;
  name: string;
  domain: string;
  description: string;
  badge: string;
  badgeColor: string;
  isCritical?: boolean;
  members: RoomMember[];
};

const INITIAL_ROOMS: RoomInfo[] = [
  {
    id: "incident-inc9924-a",
    name: "incident-inc9924-a",
    domain: "Railway Safety & Emergency",
    description: "Train 12004 (Agra-PRYJ) — FIBA Emergency Halt at KM-142.5 Sector B",
    badge: "CRITICAL INCIDENT",
    badgeColor: "bg-[#5c1d1d] text-[#f28b82] border border-[#f28b82]/30",
    isCritical: true,
    members: [
      { id: "u1", name: "Vikas Sharma", role_label: "Control Room Operator", color: "text-[#fdd663]", isOnline: true },
      { id: "u2", name: "Rajesh Kumar", role_label: "Loco Pilot", color: "text-[#f28b82]", isOnline: true },
      { id: "u3", name: "Anil Verma", role_label: "Maintenance Engineer (TXR)", color: "text-[#8ab4f8]", isOnline: true },
      { id: "u4", name: "S.P. Singh", role_label: "Station Master (TDL)", color: "text-[#81c995]", isOnline: true }
    ]
  },
  {
    id: "metro-traction-power",
    name: "metro-traction-power",
    domain: "Metro Electrification & OHE",
    description: "Metro Blue Line 25kV Traction Power & Overheating Trip Analysis",
    badge: "ELECTRICAL",
    badgeColor: "bg-[#4d3b00] text-[#fdd663] border border-[#fdd663]/30",
    members: [
      { id: "u1", name: "Vikas Sharma", role_label: "Operations Lead", color: "text-[#fdd663]", isOnline: true },
      { id: "u5", name: "K. Raman", role_label: "Traction Power Controller", color: "text-[#fdd663]", isOnline: true },
      { id: "u6", name: "Pooja Hegde", role_label: "Substation Engineer", color: "text-[#8ab4f8]", isOnline: true }
    ]
  },
  {
    id: "cw-bogie-overhaul",
    name: "cw-bogie-overhaul",
    domain: "Mechanical & Rolling Stock",
    description: "LHB Secondary Suspension Air Bellows & Wheelset Inspection Diagnostic",
    badge: "C&W WORKSHOP",
    badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/30",
    members: [
      { id: "u3", name: "Anil Verma", role_label: "TXR Senior Engineer", color: "text-[#8ab4f8]", isOnline: true },
      { id: "u7", name: "Deepak Joshi", role_label: "Depot In-Charge", color: "text-[#81c995]", isOnline: true }
    ]
  },
  {
    id: "signalling-interlocking",
    name: "signalling-interlocking",
    domain: "Signalling & Telecom (S&T)",
    description: "Kavach SIL-4 Trackside Radio Beacon & Electronic Interlocking Logs",
    badge: "S&T TELEMETRY",
    badgeColor: "bg-[#3c1e5a] text-[#c58af9] border border-[#c58af9]/30",
    members: [
      { id: "u1", name: "Vikas Sharma", role_label: "Control Room Operator", color: "text-[#fdd663]", isOnline: true },
      { id: "u8", name: "Harish Nair", role_label: "S&T Inspector", color: "text-[#c58af9]", isOnline: true }
    ]
  }
];

const INITIAL_MESSAGES_BY_ROOM: Record<string, Message[]> = {
  "incident-inc9924-a": [
    {
      id: "msg-1",
      roomId: "incident-inc9924-a",
      sender_type: "SYSTEM",
      sender_id: "system",
      sender_name: "Kavach Telemetry Stream",
      role: "SYSTEM",
      content: "Emergency Halt registered on Train 12004 at KM-142.5 Sector B. FIBA whistle actuation detected on Coach C-5. Speed: 0.0 km/h. Kavach BIU Tripped.",
      timestamp: "10:38:15"
    },
    {
      id: "msg-2",
      roomId: "incident-inc9924-a",
      sender_type: "HUMAN",
      sender_id: "lp_001",
      sender_name: "Rajesh Kumar",
      role: "loco_pilot",
      role_label: "Loco Pilot",
      content: "Control, Train 12004 stopped at KM-142.5. Brake pipe pressure dropped from 5.0 to 2.8 kg/cm². Assistant pilot reports air hiss under Coach C-5 bogie.",
      timestamp: "10:39:20"
    },
    {
      id: "msg-3",
      roomId: "incident-inc9924-a",
      sender_type: "HUMAN",
      sender_id: "cw_001",
      sender_name: "Anil Verma",
      role: "cw_txr",
      role_label: "Maintenance Engineer (TXR)",
      content: "@failure-analysis @historical-incidents What is the confirmed failure mechanism and precedent resolution for Coach C-5 FIBA trip?",
      timestamp: "10:39:45",
      attachedContext: "Bogie air spring pressure: 1.8 bar. Bellow serial #TXR-4491.",
      tool_mentions: [
        { id: "failure-analysis", command: "@failure-analysis", name: "Failure Root Cause Analyzer" },
        { id: "historical-incidents", command: "@historical-incidents", name: "Historical Precedent Matcher" }
      ]
    },
    {
      id: "msg-4",
      roomId: "incident-inc9924-a",
      sender_type: "AI",
      sender_id: "failure-analysis",
      sender_name: "Failure Root Cause Analyzer",
      role: "AI_AGENT",
      isAiResponse: true,
      content: "Evaluating Coach C-5 failure using active room context and attached bogie telemetry (1.8 bar):",
      timestamp: "10:39:50",
      visualCard: {
        header: "PNEUMATIC & MECHANICAL ROOT CAUSE ANALYSIS (RCA)",
        badge: "SEVERITY 1 — CRITICAL",
        badgeColor: "bg-[#5c1d1d] text-[#f28b82] border border-[#f28b82]/40",
        summary: "Root cause identified: Secondary air suspension bellows rupture on Coach C-5 deflating pressure to 1.8 bar, triggering automated FIBA whistle and Kavach BIU emergency halt.",
        metrics: {
          "Failure Mode": "Secondary Air Bellows Burst",
          "Brake Pipe Drop": "2.8 kg/cm² (Deflated)",
          "Isolation Protocol": "CAMTECH Ch. 4.2 Bypass",
          "Permissible Speed": "60 km/h Restricted"
        },
        insights: [
          "Deflation occurred under dynamic load at 110 km/h.",
          "Attached Context Incorporated: Bogie air spring #TXR-4491 pressure at 1.8 bar.",
          "Precedent INC-8120 (Kanpur Shatabdi) confirms 9-minute isolation clears train safely."
        ],
        actionItems: [
          "Rotate Coach C-5 FIBA isolating handle 90° clockwise to horizontal isolated position",
          "Depress red indicator reset ring until flush with casing",
          "Loco Pilot: Recharge BP to 5.0 kg/cm² and conduct continuity test"
        ],
        visualType: "rca_breakdown",
        visualData: {
          rootCause: "Secondary Air Spring Rupture",
          primarySubsystem: "Pneumatic Suspension & FIBA",
          secondaryImpact: "Block Section Halt (KM-142.5)",
          confidenceScore: 98.4
        }
      }
    }
  ],
  "metro-traction-power": [
    {
      id: "msg-m-1",
      roomId: "metro-traction-power",
      sender_type: "SYSTEM",
      sender_id: "system",
      sender_name: "OHE Telemetry Monitor",
      role: "SYSTEM",
      content: "Substation 4 Transformer 2 temperature warning (78°C). Feeder breaker auto-reclosed.",
      timestamp: "09:15:00"
    }
  ],
  "cw-bogie-overhaul": [
    {
      id: "msg-cw-1",
      roomId: "cw-bogie-overhaul",
      sender_type: "SYSTEM",
      sender_id: "system",
      sender_name: "Workshop CMM Registry",
      role: "SYSTEM",
      content: "LHB Rake 12004 scheduled for 18-month POH cycle audit. Ultrasonic testing logs queued.",
      timestamp: "08:30:00"
    }
  ],
  "signalling-interlocking": [
    {
      id: "msg-si-1",
      roomId: "signalling-interlocking",
      sender_type: "SYSTEM",
      sender_id: "system",
      sender_name: "Kavach Ground Beacon Log",
      role: "SYSTEM",
      content: "Tundla Outer Track Circuit 14 aspect synchronized. SIL-4 safety loop online.",
      timestamp: "10:00:00"
    }
  ]
};

function UnifiedCollaborativeWorkspaceInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // URL Query Parameters
  const initialRoomId = searchParams.get("room") || "incident-inc9924-a";
  const initialMode = (searchParams.get("mode") as "edit" | "view") || "edit";
  const initialName = searchParams.get("name") || "Vikas Sharma";
  const initialRole = searchParams.get("role") || "section_controller";

  const [activeRoomId, setActiveRoomId] = useState(initialRoomId);
  const [userMode, setUserMode] = useState<"edit" | "view">(initialMode);
  const [rooms, setRooms] = useState<RoomInfo[]>(INITIAL_ROOMS);
  const [allMessages, setAllMessages] = useState<Record<string, Message[]>>(INITIAL_MESSAGES_BY_ROOM);

  // User Profile
  const [currentProfile, setCurrentProfile] = useState<UserSessionProfile>(() => {
    const matchedRole = ROLE_DEFINITIONS.find((r) => r.role === initialRole) || ROLE_DEFINITIONS[0];
    return {
      id: `usr_${Math.random().toString(36).substring(2, 7)}`,
      name: initialName,
      role: matchedRole.role,
      role_label: matchedRole.role_label,
      dept: matchedRole.dept,
      color: matchedRole.color,
      bgColor: matchedRole.bgColor,
      borderColor: matchedRole.borderColor,
      agents: matchedRole.agents,
      tools: matchedRole.tools,
      icon: matchedRole.icon
    };
  });

  // UI States
  const [inputText, setInputText] = useState("");
  const [attachedContext, setAttachedContext] = useState("");
  const [isAttachmentDrawerOpen, setIsAttachmentDrawerOpen] = useState(false);
  const [selectedAgentTools, setSelectedAgentTools] = useState<UnifiedPaletteItem[]>([]);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiThinkingText, setAiThinkingText] = useState("");
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDomain, setNewRoomDomain] = useState("Railway Operations");
  const [showRoster, setShowRoster] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];
  const currentMessages = allMessages[activeRoomId] || [];
  const isEditor = userMode === "edit";

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages, isAiThinking]);

  // URL Sync
  useEffect(() => {
    const r = searchParams.get("room");
    const m = searchParams.get("mode") as "edit" | "view";
    if (r && r !== activeRoomId) {
      if (!rooms.some((x) => x.id === r)) {
        setRooms((prev) => [
          ...prev,
          {
            id: r,
            name: r,
            domain: "Operational Workspace",
            description: `Collaborative Tactical Room (${r})`,
            badge: "SHARED ROOM",
            badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/30",
            members: [
              { id: "me", name: currentProfile.name, role_label: currentProfile.role_label, color: "text-[#8ab4f8]", isOnline: true }
            ]
          }
        ]);
      }
      setActiveRoomId(r);
    }
    if (m && (m === "edit" || m === "view")) {
      setUserMode(m);
    }
  }, [searchParams]);

  const handleSelectRoom = (roomId: string) => {
    setActiveRoomId(roomId);
    router.push(`/?room=${roomId}&mode=${userMode}&name=${encodeURIComponent(currentProfile.name)}&role=${currentProfile.role}`);
  };

  const handleCreateRoom = () => {
    const raw = newRoomName.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    if (!raw) return;
    const roomId = raw.startsWith("room-") ? raw : `room-${raw}`;

    if (!rooms.some((r) => r.id === roomId)) {
      const newRoom: RoomInfo = {
        id: roomId,
        name: raw,
        domain: newRoomDomain,
        description: `Collaborative Tactical Room for ${newRoomDomain}`,
        badge: "CUSTOM WORKSPACE",
        badgeColor: "bg-[#28292a] text-[#8ab4f8] border border-[#3c4043]",
        members: [
          { id: "me", name: currentProfile.name, role_label: currentProfile.role_label, color: "text-[#8ab4f8]", isOnline: true }
        ]
      };
      setRooms((prev) => [...prev, newRoom]);
      setAllMessages((prev) => ({
        ...prev,
        [roomId]: [
          {
            id: `msg-init-${Date.now()}`,
            roomId,
            sender_type: "SYSTEM",
            sender_id: "system",
            sender_name: "System",
            role: "SYSTEM",
            content: `Room #${raw} created. This workspace maintains an isolated AI context and memory. Type '@' to invoke specialized failure analysis agents.`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]
      }));
    }

    setNewRoomName("");
    setIsCreatingRoom(false);
    handleSelectRoom(roomId);
  };

  const handleShareLink = (mode: "edit" | "view") => {
    if (!isEditor && mode === "edit") return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/?room=${activeRoomId}&mode=${mode}`;
    navigator.clipboard.writeText(url);
    setCopyToast(`Copied ${mode.toUpperCase()} invite link for #${activeRoom.name}!`);
    setTimeout(() => setCopyToast(null), 3000);
  };

  // Input & @ detection
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);

    const cursorPos = e.target.selectionStart || val.length;
    const textBefore = val.slice(0, cursorPos);
    const match = textBefore.match(/@([\w-]*)$/);

    if (match) {
      setIsPaletteOpen(true);
      setPaletteQuery(match[1]);
    } else {
      setIsPaletteOpen(false);
      setPaletteQuery("");
    }
  };

  const handleSelectPaletteItem = (item: UnifiedPaletteItem) => {
    if (!selectedAgentTools.some((x) => x.id === item.id)) {
      setSelectedAgentTools((prev) => [...prev, item]);
    }

    if (item.sampleAttachment && !attachedContext) {
      setAttachedContext(item.sampleAttachment);
      setIsAttachmentDrawerOpen(true);
    }

    const cursorPos = inputRef.current?.selectionStart || inputText.length;
    const textBefore = inputText.slice(0, cursorPos);
    const textAfter = inputText.slice(cursorPos);
    const updatedBefore = textBefore.replace(/@[\w-]*$/, "").trimEnd();
    setInputText((updatedBefore ? `${updatedBefore} ` : "") + textAfter);
    setIsPaletteOpen(false);
    setPaletteQuery("");

    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // ── CORE LOGIC: Room-isolated multi-agent invocation with context injection ──
  const handleSendMessage = () => {
    if (!isEditor) return;
    const query = inputText.trim();
    const agentsToInvoke = [...selectedAgentTools];
    const userAttachedData = attachedContext.trim();

    if (!query && agentsToInvoke.length === 0) return;

    // Detect if message asks for AI
    const hasAiMention = /@ai\b|@gemini\b/i.test(query);
    const hasAgents = agentsToInvoke.length > 0;
    const shouldInvokeAi = hasAiMention || hasAgents;

    const toolMentionsPayload = agentsToInvoke.map((a) => ({
      id: a.id,
      command: a.command,
      name: a.name
    }));

    const newHumanMsg: Message = {
      id: `msg-h-${Date.now()}`,
      roomId: activeRoomId,
      sender_type: "HUMAN",
      sender_id: currentProfile.id,
      sender_name: currentProfile.name,
      role: currentProfile.role,
      role_label: currentProfile.role_label,
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      attachedContext: userAttachedData || undefined,
      tool_mentions: toolMentionsPayload
    };

    const updatedRoomMessages = [...(allMessages[activeRoomId] || []), newHumanMsg];

    setAllMessages((prev) => ({
      ...prev,
      [activeRoomId]: updatedRoomMessages
    }));

    setInputText("");
    setSelectedAgentTools([]);
    setAttachedContext("");
    setIsAttachmentDrawerOpen(false);
    setIsPaletteOpen(false);

    // If pure human team message -> do not call AI
    if (!shouldInvokeAi) return;

    // Invoke Specialized AI Agents with isolated room context & attached context
    setIsAiThinking(true);
    const agentNames = agentsToInvoke.map((a) => a.command).join(", ") || "@ai";
    setAiThinkingText(`Invoking ${agentNames} with room context...`);

    setTimeout(() => {
      // Build Room-Isolated Transcript
      const roomTranscript = updatedRoomMessages
        .map((m) => `[${m.timestamp}] [${m.role_label || m.role} - ${m.sender_name}]: ${m.content}`)
        .join("\n");

      // Check if specialized failure agent is invoked
      const specializedAgent = agentsToInvoke.find((a) => a.isSpecialized);
      let visualCard: VisualOutputPayload | undefined = undefined;
      let aiText = "";
      let agentName = "Google Multi-Agent AI";

      if (specializedAgent) {
        const specDef = SPECIALIZED_AGENT_REGISTRY.find((x) => x.id === specializedAgent.id);
        if (specDef) {
          const result = specDef.execute({
            roomId: activeRoomId,
            roomName: activeRoom.name,
            transcript: roomTranscript,
            userQuery: query,
            attachedContext: userAttachedData,
            callerName: currentProfile.name,
            callerRole: currentProfile.role_label
          });

          visualCard = {
            header: result.header,
            badge: result.badge,
            badgeColor: result.badgeColor,
            summary: result.summary,
            metrics: result.metrics,
            insights: result.insights,
            actionItems: result.actionItems,
            visualType: result.visualType,
            visualData: result.visualData
          };

          agentName = specDef.name;
          aiText = `Responding to ${currentProfile.name} (${currentProfile.role_label}) for room #${activeRoom.name}:\n\n` +
           `Synthesized room context (${updatedRoomMessages.length} messages) with attached telemetry parameters. Detailed diagnostic output rendered below.`;
        }
      } else {
        // Canonical tool or general @ai query — smart intent detection
        agentName = "Google Gemini Coordinator";

        const DOMAIN_KEYWORDS = [
          "fiba", "isolate", "cock", "brake", "pipe", "kavach", "delay", "rajdhani",
          "traffic", "train", "block", "section", "tundla", "platform", "incident",
          "coach", "bogie", "spring", "pressure", "speed", "signal", "telemetry",
          "camtech", "manual", "procedure", "maintenance", "inspection", "overhaul",
          "ohe", "traction", "substation", "interlock", "metro", "station", "depot",
          "km-", "km ", "12004", "12424", "c-5"
        ];
        const GREETING_PATTERNS = [
          "hello", "hi", "hey", "greetings", "howdy", "good morning", "good afternoon",
          "good evening", "what's up", "sup", "yo", "hola", "namaste"
        ];
        const HELP_PATTERNS = [
          "help", "how do i", "what can you", "what are you", "what do you do",
          "capabilities", "features", "commands", "agents", "tools available"
        ];

        const lowerQ = query.toLowerCase().trim();
        const isDomainQuery = DOMAIN_KEYWORDS.some((kw) => lowerQ.includes(kw));
        const isGreeting = GREETING_PATTERNS.some((g) => lowerQ === g || lowerQ.startsWith(g + " ") || lowerQ.endsWith(" " + g));
        const isHelpQuery = HELP_PATTERNS.some((h) => lowerQ.includes(h));

        if (isGreeting) {
          aiText = `Hello, ${currentProfile.name}!\n\nI'm the TrustMeBro collaborative AI coordinator for room #${activeRoom.name}.\n\nI can help with:\n• Operational incident analysis — just describe the situation\n• Specialized agents via @ (e.g. @failure-analysis, @historical-incidents, @generate-report)\n• Attaching telemetry or serial data using the attach button\n\nWhat would you like to work on today?`;
        } else if (isHelpQuery) {
          aiText = `Available in room #${activeRoom.name}:\n\nSpecialized Agents (type @ to open the palette):\n  @failure-analysis      — Root cause analysis engine\n  @failure-trends        — Quarterly failure frequency curves\n  @historical-incidents  — Search 5,000+ precedent incidents\n  @recurring-problems    — Component defect pattern detection\n  @incident-summary      — Executive briefing dossier\n  @compare-failures      — Side-by-side comparative matrix\n  @generate-report       — RDSO/CRS statutory inquiry report\n\nHow to use: describe the situation naturally or attach telemetry using the 📎 button before sending.`;
        } else if (isDomainQuery) {
          if (lowerQ.includes("fiba") || lowerQ.includes("isolate") || lowerQ.includes("cock")) {
            aiText = `Pneumatic Isolation Directive for #${activeRoom.name}:\n` +
              `1. Rotate Coach C-5 FIBA isolating handle 90° clockwise into horizontal isolated position.\n` +
              `2. Press red indicator reset ring until flush with casing.\n` +
              `3. Loco Pilot: Recharge Brake Pipe to 5.0 kg/cm².\n` +
              `4. Train 12004 is authorized for restricted 60 km/h clearance to Tundla Platform 2.`;
          } else if (lowerQ.includes("delay") || lowerQ.includes("rajdhani") || lowerQ.includes("traffic")) {
            aiText = `Traffic Control Synthesis for #${activeRoom.name}:\n` +
              `• Trailing Train 12424 (Dibrugarh Rajdhani) is held at Tundla Signal 14 (+18 min delay).\n` +
              `• Action: Complete Coach C-5 isolation and clear Train 12004 into Tundla Loop Line 2 to free the UP Main Line.`;
          } else {
            aiText = `Operational Context for #${activeRoom.name} (${updatedRoomMessages.length} messages in scope):\n\n` +
              (userAttachedData ? `Attached parameter noted: "${userAttachedData}".\n\n` : "") +
              `For structured root-cause or trend analysis, invoke @failure-analysis or @historical-incidents with your specific query.`;
          }
        } else {
          aiText = `I'm the AI coordinator for #${activeRoom.name}.\n\n` +
            `You asked: "${query}"\n\n` +
            (userAttachedData ? `Attached context: "${userAttachedData}".\n\n` : "") +
            `I'm optimized for railway operations analysis. Try asking about a specific incident, procedure, or invoke a specialized agent with @failure-analysis, @historical-incidents, etc.`;
        }
      }

      const newAiMsg: Message = {
        id: `msg-ai-${Date.now()}`,
        roomId: activeRoomId,
        sender_type: "AI",
        sender_id: specializedAgent?.id || "gemini_agent",
        sender_name: agentName,
        role: "AI_AGENT",
        isAiResponse: true,
        content: aiText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        visualCard
      };

      setAllMessages((prev) => ({
        ...prev,
        [activeRoomId]: [...(prev[activeRoomId] || []), newAiMsg]
      }));

      setIsAiThinking(false);
    }, 600);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#131314] text-[#e3e3e3] font-sans select-none">
      
      {/* ── Left Sidebar: Chat Rooms Workspace ── */}
      <aside className="w-80 bg-[#1e1f20] border-r border-[#2d2f31] flex flex-col justify-between shrink-0 p-3.5">
        <div className="space-y-4 overflow-y-auto">
          
          {/* Brand Header */}
          <div className="px-2 py-1 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#28292a] border border-[#3c4043] flex items-center justify-center text-white shadow-sm">
                <Sparkles className="w-5 h-5 text-[#8ab4f8]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm text-white tracking-tight">TrustMeBro</span>
                  <div className="flex items-center gap-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4285f4]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ea4335]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fbbc04]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34a853]"></span>
                  </div>
                </div>
                <p className="text-[11px] text-[#8e918f]">Collaborative AI Workspaces</p>
              </div>
            </div>

            {isEditor && (
              <button
                onClick={() => setIsCreatingRoom((p) => !p)}
                className="p-1.5 rounded-lg bg-[#28292a] hover:bg-[#333538] text-[#8ab4f8] transition-colors"
                title="Create New Chat Room"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* New Room Creator Modal/Input */}
          {isCreatingRoom && (
            <div className="p-3 bg-[#28292a] rounded-2xl border border-[#3c4043] space-y-2.5 animate-in fade-in">
              <div className="text-[11px] font-semibold text-[#8ab4f8]">Create New Chat Room Workspace:</div>
              <input
                type="text"
                placeholder="room-name (e.g. ohe-trip-sector4)"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="w-full bg-[#1e1f20] border border-[#3c4043] rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-[#8e918f] focus:outline-none"
              />
              <select
                value={newRoomDomain}
                onChange={(e) => setNewRoomDomain(e.target.value)}
                className="w-full bg-[#1e1f20] border border-[#3c4043] rounded-lg px-2.5 py-1.5 text-xs text-[#c4c7c5] focus:outline-none"
              >
                <option value="Railway Operations">Railway Operations & Safety</option>
                <option value="Metro Power & Traction">Metro Electrification & OHE</option>
                <option value="C&W Rolling Stock">Mechanical & Rolling Stock</option>
                <option value="Signalling & Telecom">Signalling & Telecom (S&T)</option>
              </select>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => setIsCreatingRoom(false)}
                  className="px-2.5 py-1 text-xs text-[#8e918f] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateRoom}
                  disabled={!newRoomName.trim()}
                  className="px-3.5 py-1 bg-[#1a73e8] hover:bg-[#1b66ca] text-white text-xs font-medium rounded-full shadow-sm disabled:opacity-50"
                >
                  Create Room
                </button>
              </div>
            </div>
          )}

          {/* Chat Rooms Navigation */}
          <div className="space-y-1.5">
            <div className="px-2 text-[11px] font-semibold uppercase text-[#8e918f] tracking-wider mb-1 flex items-center justify-between">
              <span>Active Workspaces ({rooms.length})</span>
              <span className="text-[10px] text-[#8ab4f8] font-mono">ISOLATED MEMORY</span>
            </div>

            {rooms.map((room) => {
              const isActive = room.id === activeRoomId;
              return (
                <button
                  key={room.id}
                  onClick={() => handleSelectRoom(room.id)}
                  className={`w-full p-3 rounded-2xl text-left transition-all border ${
                    isActive
                      ? "bg-[#1a3b68] border-[#8ab4f8]/50 shadow-md"
                      : "bg-[#28292a]/50 border-transparent hover:bg-[#28292a] hover:border-[#3c4043]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2 truncate">
                      <Hash className={`w-4 h-4 shrink-0 ${isActive ? "text-[#8ab4f8]" : "text-[#8e918f]"}`} />
                      <span className={`text-xs font-semibold truncate ${isActive ? "text-white" : "text-[#e3e3e3]"}`}>
                        {room.name}
                      </span>
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono uppercase font-semibold shrink-0 ${room.badgeColor}`}>
                      {room.badge}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#8e918f] truncate font-sans pl-6">
                    {room.description}
                  </p>

                  <div className="flex items-center gap-1.5 pl-6 mt-1.5 text-[10px] text-[#8e918f]">
                    <Users className="w-3 h-3" />
                    <span>{room.members.length} members</span>
                    <span>·</span>
                    <span className="text-[#81c995]">Live</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* User Persona & Role Mode at Sidebar Bottom */}
        <div className="pt-3 border-t border-[#2d2f31] space-y-2">
          <div className="bg-[#28292a] p-3 rounded-2xl border border-[#3c4043] flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#1a3b68] border border-[#8ab4f8]/40 flex items-center justify-center text-[#8ab4f8] font-bold text-xs shrink-0">
                {currentProfile.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">{currentProfile.name}</div>
                <div className="text-[10px] text-[#8e918f] truncate">{currentProfile.role_label}</div>
              </div>
            </div>

            {/* Permission Mode Pill */}
            <div className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase flex items-center gap-1 ${
              isEditor ? "bg-[#143d22] text-[#81c995] border border-[#81c995]/30" : "bg-[#28292a] text-[#8e918f] border border-[#3c4043]"
            }`}>
              {isEditor ? <Edit3 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{userMode}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Chat Area (People, AI, Team, Tools in Same Chat) ── */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#131314]">
        
        {/* Workspace Room Header */}
        <header className="h-16 bg-[#1e1f20] border-b border-[#2d2f31] px-6 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#28292a] border border-[#3c4043] flex items-center justify-center text-[#8ab4f8] shrink-0">
              <Hash className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-white tracking-tight truncate">
                  {activeRoom.name}
                </h1>
                <span className={`text-[9px] px-2 py-0.2 rounded-full font-mono uppercase font-semibold ${activeRoom.badgeColor}`}>
                  {activeRoom.badge}
                </span>
                <span className="text-[11px] font-mono text-[#8e918f] hidden sm:inline">
                  • {activeRoom.domain}
                </span>
              </div>
              <p className="text-xs text-[#8e918f] truncate max-w-xl">
                {activeRoom.description}
              </p>
            </div>
          </div>

          {/* Header Action Tools */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Operator Switcher */}
            <RoleSwitcher currentProfile={currentProfile} onChangeProfile={(p) => setCurrentProfile(p)} />

            {/* Viewer Notice Banner / Switcher */}
            {!isEditor && (
              <div className="px-3 py-1 bg-[#28292a] border border-[#3c4043] rounded-full text-xs text-[#c4c7c5] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#f28b82]" />
                <span>Viewer Mode</span>
              </div>
            )}

            {/* Share Room Link (Editor Mode Only) */}
            {isEditor && (
              <div className="flex items-center gap-1.5 bg-[#28292a] p-1 rounded-full border border-[#3c4043]">
                <button
                  onClick={() => handleShareLink("edit")}
                  className="flex items-center gap-1.5 bg-[#1a73e8] hover:bg-[#1b66ca] text-white text-xs font-medium px-3 py-1 rounded-full shadow-sm active:scale-95 transition-all cursor-pointer"
                  title="Share Editor join link"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Editor Link</span>
                </button>
                <button
                  onClick={() => handleShareLink("view")}
                  className="flex items-center gap-1 hover:text-white text-[#8e918f] text-xs font-medium px-2.5 py-1 rounded-full hover:bg-[#333538] transition-all cursor-pointer"
                  title="Share View-Only link"
                >
                  <Eye className="w-3 h-3" />
                  <span>View Link</span>
                </button>
              </div>
            )}

            {/* Toggle Team Roster */}
            <button
              onClick={() => setShowRoster((p) => !p)}
              className={`p-2 rounded-xl border transition-colors ${
                showRoster ? "bg-[#1a3b68] text-[#8ab4f8] border-[#8ab4f8]/40" : "bg-[#28292a] text-[#8e918f] border-[#3c4043]"
              }`}
              title="Toggle Room Members Roster"
            >
              <Users className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Chat Feed + Collapsible Roster Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          
          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 font-sans text-xs bg-[#131314]">
            {currentMessages.map((msg) => {
              const isHuman = msg.sender_type === "HUMAN";
              const isAi = msg.sender_type === "AI";
              const isSystem = msg.sender_type === "SYSTEM";
              const isMe = isHuman && msg.sender_id === currentProfile.id;

              if (isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center my-2">
                    <div className="bg-[#1e1f20] border border-[#2d2f31] rounded-full px-4 py-1.5 text-xs text-[#8e918f] max-w-xl text-center shadow-sm">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              if (isAi) {
                return (
                  <div key={msg.id} className="flex gap-3.5 max-w-3xl animate-in fade-in duration-150">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1a73e8] to-[#8430ce] flex items-center justify-center text-white shrink-0 shadow-md">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 bg-[#1e1f20] rounded-2xl rounded-tl-none p-4 space-y-3.5 border border-[#2d2f31] shadow-md">
                      <div className="flex items-center justify-between pb-2 border-b border-[#2d2f31]">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#8ab4f8]">
                            {msg.sender_name}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/30 font-semibold">
                            AI AGENT
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#8e918f]">{msg.timestamp}</span>
                      </div>

                      {/* AI Content */}
                      <div className="text-xs text-[#e3e3e3] leading-relaxed whitespace-pre-line">
                        {msg.content}
                      </div>

                      {/* Rich Visual Output Card (RCA, Trends, Comparison, etc.) */}
                      {msg.visualCard && (
                        <div className="bg-[#28292a] border border-[#3c4043] rounded-2xl p-4 font-mono text-xs space-y-3 shadow-sm">
                          <div className="flex items-center justify-between border-b border-[#3c4043] pb-2.5">
                            <span className="font-bold text-[#8ab4f8] text-xs flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-[#8ab4f8]" />
                              <span>{msg.visualCard.header}</span>
                            </span>
                            <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-bold uppercase ${msg.visualCard.badgeColor}`}>
                              {msg.visualCard.badge}
                            </span>
                          </div>

                          <p className="text-[11px] text-[#c4c7c5] font-sans leading-relaxed bg-[#1e1f20] p-3 rounded-xl border border-[#3c4043]">
                            {msg.visualCard.summary}
                          </p>

                          {/* Key Metrics Grid */}
                          {msg.visualCard.metrics && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] py-1">
                              {Object.entries(msg.visualCard.metrics).map(([key, val]) => (
                                <div key={key} className="flex justify-between py-1 border-b border-[#1e1f20]">
                                  <span className="text-[#8e918f]">{key}:</span>
                                  <span className="text-white font-medium text-right">{val}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Insights List */}
                          {msg.visualCard.insights && (
                            <div className="space-y-1 pt-1 font-sans text-[11px]">
                              <div className="font-semibold text-[#8ab4f8] text-[10px] uppercase font-mono">Agent Key Insights:</div>
                              {msg.visualCard.insights.map((ins, i) => (
                                <div key={i} className="flex items-start gap-1.5 text-[#c4c7c5]">
                                  <span className="text-[#8ab4f8] font-bold">•</span>
                                  <span>{ins}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Action Items */}
                          {msg.visualCard.actionItems && (
                            <div className="pt-2 border-t border-[#3c4043] space-y-1.5">
                              <div className="font-semibold text-[#81c995] text-[10px] uppercase font-mono">Recommended Actions:</div>
                              {msg.visualCard.actionItems.map((act, i) => (
                                <div key={i} className="flex items-center gap-2 text-[11px] text-white font-sans bg-[#1e1f20] p-2 rounded-lg border border-[#3c4043]">
                                  <CheckSquare className="w-3.5 h-3.5 text-[#81c995] shrink-0" />
                                  <span>{act}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Visual Trend Chart */}
                          {msg.visualCard.visualType === "trends" && msg.visualCard.visualData && (
                            <div className="pt-2 border-t border-[#3c4043] space-y-2">
                              <div className="text-[10px] font-semibold text-[#fdd663] uppercase">Quarterly Incident Distribution Curve:</div>
                              <div className="grid grid-cols-5 gap-2 text-center">
                                {msg.visualCard.visualData.map((d: any, i: number) => (
                                  <div key={i} className="bg-[#1e1f20] p-2 rounded-xl border border-[#3c4043]">
                                    <div className="text-sm font-bold text-[#fdd663]">{d.incidents}</div>
                                    <div className="text-[10px] text-[#8e918f]">{d.month}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Historical Matches Table */}
                          {msg.visualCard.visualType === "historical_list" && msg.visualCard.visualData && (
                            <div className="pt-2 border-t border-[#3c4043] space-y-1.5">
                              <div className="text-[10px] font-semibold text-[#8ab4f8] uppercase">Matched Precedents Database:</div>
                              <div className="space-y-1 font-sans text-[11px]">
                                {msg.visualCard.visualData.map((h: any, i: number) => (
                                  <div key={i} className="flex items-center justify-between bg-[#1e1f20] p-2 rounded-lg border border-[#3c4043]">
                                    <div>
                                      <span className="font-mono text-[#8ab4f8] font-bold mr-2">{h.id}</span>
                                      <span className="text-white">{h.title}</span>
                                    </div>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#143d22] text-[#81c995] font-semibold">{h.match} match</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              // Human Message
              const matchedRole = ROLE_DEFINITIONS.find((r) => r.role === msg.role) || currentProfile;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3.5 max-w-xl animate-in fade-in duration-150 ${
                    isMe ? "ml-auto flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border border-[#3c4043] bg-[#28292a] text-[#8ab4f8] font-bold text-xs shadow-sm`}
                  >
                    {msg.sender_name.charAt(0)}
                  </div>
                  <div
                    className={`flex-1 rounded-2xl p-4 border ${
                      isMe
                        ? "bg-[#1a3b68] text-[#e3e3e3] border-[#8ab4f8]/40 rounded-tr-none shadow-md"
                        : "bg-[#1e1f20] text-[#e3e3e3] border-[#2d2f31] rounded-tl-none shadow-md"
                    }`}
                  >
                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#3c4043]/60 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{msg.sender_name}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-[#28292a] text-[#c4c7c5]">
                          {msg.role_label || matchedRole.role_label}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8e918f]">{msg.timestamp}</span>
                    </div>

                    {/* Tool Mentions Pills in Human Message */}
                    {msg.tool_mentions && msg.tool_mentions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {msg.tool_mentions.map((tm, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[#28292a] text-[#8ab4f8] border border-[#8ab4f8]/30 font-semibold"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>{tm.command}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Attached Context Box */}
                    {msg.attachedContext && (
                      <div className="mb-2 p-2.5 rounded-xl bg-[#131314]/80 border border-[#3c4043] text-[11px] font-mono text-[#8ab4f8] flex items-start gap-2">
                        <Paperclip className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="font-semibold text-white uppercase text-[9px] block">Attached Parameter Context:</span>
                          <span className="text-[#c4c7c5]">{msg.attachedContext}</span>
                        </div>
                      </div>
                    )}

                    <div className="text-xs leading-relaxed font-sans">{msg.content}</div>
                  </div>
                </div>
              );
            })}

            {isAiThinking && (
              <div className="flex gap-3.5 max-w-md animate-in fade-in">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1a73e8] to-[#8430ce] flex items-center justify-center text-white shrink-0 shadow-md">
                  <Sparkles className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-[#1e1f20] rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-3 border border-[#2d2f31] shadow-md">
                  <span className="w-2 h-2 rounded-full bg-[#8ab4f8] animate-ping"></span>
                  <span className="text-xs text-[#8ab4f8] font-medium">{aiThinkingText}</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Collapsible Room Roster & Domain Panel */}
          {showRoster && (
            <aside className="w-72 bg-[#1e1f20] border-l border-[#2d2f31] flex flex-col justify-between shrink-0 p-4 select-none">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#2d2f31]">
                  <span className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#8ab4f8]" />
                    <span>Room Members ({activeRoom.members.length})</span>
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#81c995]"></span>
                </div>

                {/* Member Cards */}
                <div className="space-y-2">
                  {activeRoom.members.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-xl bg-[#28292a] border border-[#3c4043] flex items-center justify-between">
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold ${m.color} truncate flex items-center gap-1.5`}>
                          <span>{m.name}</span>
                          {m.name === currentProfile.name && <span className="text-[10px] text-[#8e918f] font-normal">(You)</span>}
                        </div>
                        <div className="text-[10px] text-[#8e918f] truncate">{m.role_label}</div>
                      </div>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#81c995] shrink-0" title="Online in room"></span>
                    </div>
                  ))}
                </div>

                {/* Room Specialized Agent Palette Quick Launcher */}
                <div className="pt-2 border-t border-[#2d2f31] space-y-2">
                  <div className="text-[11px] font-semibold text-[#8e918f] uppercase tracking-wider">
                    Specialized Failure Agents
                  </div>
                  <div className="space-y-1.5">
                    {SPECIALIZED_AGENT_REGISTRY.slice(0, 4).map((a) => (
                      <button
                        key={a.id}
                        onClick={() => handleSelectPaletteItem({ ...a, isSpecialized: true })}
                        disabled={!isEditor}
                        className="w-full p-2 rounded-xl bg-[#28292a] hover:bg-[#333538] border border-[#3c4043] text-left transition-colors flex items-center justify-between disabled:opacity-40"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className={`w-2 h-2 rounded-full ${a.color.replace('text-', 'bg-')}`}></span>
                          <span className="text-xs font-mono font-semibold text-white truncate">{a.command}</span>
                        </div>
                        <span className="text-[9px] font-mono text-[#8e918f] uppercase">{a.category}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Room Context Isolation Badge */}
              <div className="p-3 bg-[#131314] rounded-xl border border-[#2d2f31] text-[10px] text-[#8e918f] font-mono space-y-1">
                <div className="text-white font-semibold flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#81c995]" />
                  <span>Isolated Memory Store</span>
                </div>
                <p>Chat & AI state in #{activeRoom.name} is strictly isolated from other workspaces.</p>
              </div>
            </aside>
          )}

        </div>

        {/* ── Quick Tools Bar & Attachment Drawer ── */}
        <div className="px-6 py-2.5 bg-[#1e1f20] border-t border-[#2d2f31] space-y-2">
          {/* Attachment Context Drawer (when open) */}
          {isAttachmentDrawerOpen && (
            <div className="p-3 bg-[#28292a] rounded-2xl border border-[#8ab4f8]/40 space-y-2 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#8ab4f8]">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4" />
                  <span>Attach Custom Failure Logs, Serial Numbers, or Context</span>
                </div>
                <button
                  onClick={() => setIsAttachmentDrawerOpen(false)}
                  className="text-[#8e918f] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={attachedContext}
                onChange={(e) => setAttachedContext(e.target.value)}
                placeholder="e.g. Bogie C-5 secondary air spring pressure deflated to 1.8 bar; POH conducted 14 months ago..."
                className="w-full bg-[#1e1f20] border border-[#3c4043] rounded-xl p-2.5 text-xs text-white placeholder:text-[#8e918f] focus:outline-none focus:border-[#8ab4f8]"
              />
            </div>
          )}

          {/* Quick Tools Tray */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-semibold text-[#8e918f] uppercase shrink-0">
                Specialized Agents:
              </span>
              {SPECIALIZED_AGENT_REGISTRY.slice(0, 5).map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => handleSelectPaletteItem({ ...agent, isSpecialized: true })}
                  disabled={!isEditor}
                  className="text-left text-xs font-mono px-3 py-1 rounded-full bg-[#28292a] hover:bg-[#333538] text-[#8ab4f8] border border-[#3c4043] transition-colors shrink-0 disabled:opacity-40"
                >
                  {agent.command}
                </button>
              ))}
            </div>

            {/* Context Attachment Button */}
            {isEditor && (
              <button
                onClick={() => setIsAttachmentDrawerOpen((p) => !p)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  attachedContext || isAttachmentDrawerOpen
                    ? "bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8] font-semibold"
                    : "bg-[#28292a] text-[#8e918f] hover:text-white border border-[#3c4043]"
                }`}
                title="Attach logs or custom context to your query"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>{attachedContext ? "Context Attached" : "Attach Context"}</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Message Composer Input ── */}
        <div className="p-4 px-6 bg-[#1e1f20] border-t border-[#2d2f31] relative">
          
          {/* Autocomplete Agent & Tool Mention Palette */}
          <ToolMentionPalette
            isOpen={isPaletteOpen}
            searchQuery={paletteQuery}
            userRole={currentProfile.role}
            userCanEdit={isEditor}
            onSelectTool={handleSelectPaletteItem}
            onClose={() => setIsPaletteOpen(false)}
          />

          {/* Attached Agent/Tool Chips */}
          {selectedAgentTools.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2.5 px-1">
              <span className="text-[10px] font-semibold text-[#8e918f] uppercase">Invoking:</span>
              {selectedAgentTools.map((tool) => (
                <span
                  key={tool.id}
                  className="inline-flex items-center gap-1.5 bg-[#1a3b68] text-[#8ab4f8] border border-[#8ab4f8]/40 px-3 py-1 rounded-full text-xs font-mono font-semibold"
                >
                  <span>{tool.command}</span>
                  <button
                    onClick={() => setSelectedAgentTools((p) => p.filter((x) => x.id !== tool.id))}
                    className="hover:text-white ml-0.5"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="flex items-center gap-3">
            <div className="flex-1 relative flex items-center">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={handleInputChange}
                disabled={!isEditor}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isPaletteOpen) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  isEditor
                    ? `Message #${activeRoom.name}... (type '@' to invoke failure agents like @failure-analysis)`
                    : `View-only access in #${activeRoom.name}. Ask an editor for full access.`
                }
                className="w-full google-input px-5 py-3.5 text-xs text-white placeholder:text-[#8e918f] focus:outline-none disabled:opacity-50"
              />
              {isEditor && (
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen((prev) => !prev)}
                  className="absolute right-4 text-[#8e918f] hover:text-[#8ab4f8] font-mono text-sm font-bold"
                  title="Open Agent & Tool Palette (@)"
                >
                  @
                </button>
              )}
            </div>

            <button
              onClick={handleSendMessage}
              disabled={(!inputText.trim() && selectedAgentTools.length === 0) || !isEditor}
              className="bg-[#1a73e8] hover:bg-[#1b66ca] disabled:opacity-40 text-white font-medium text-xs px-6 py-3.5 rounded-full transition-all flex items-center gap-1.5 shadow-md active:scale-95 shrink-0 cursor-pointer"
            >
              <span>Transmit</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

      </main>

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

export default function CollaborativeWorkspace() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen bg-[#131314]">
          <div className="flex flex-col items-center gap-3">
            <Sparkles className="w-8 h-8 text-[#8ab4f8] animate-spin" />
            <span className="text-xs text-[#8e918f]">Loading Collaborative Workspace...</span>
          </div>
        </div>
      }
    >
      <UnifiedCollaborativeWorkspaceInner />
    </Suspense>
  );
}
