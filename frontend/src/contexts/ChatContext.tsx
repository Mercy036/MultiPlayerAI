"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Message = {
  id: string;
  sender: "user" | "agent";
  text: string;
  timestamp: string;
};

export type Agent = {
  id: string;
  name: string;
  role: string;
  status: string;
  icon: string;
  color: string;
  bgColor: string;
  border: string;
};

export const AGENTS: Agent[] = [
  {
    id: "coordinator",
    name: "Coordinator",
    role: "NODE-ALPHA",
    status: "online",
    icon: "route",
    color: "text-primary",
    bgColor: "bg-primary-container",
    border: "border-primary",
  },
  {
    id: "tech-analyst",
    name: "Tech-Analyst",
    role: "NODE-BETA",
    status: "busy",
    icon: "memory",
    color: "text-secondary",
    bgColor: "bg-secondary-container",
    border: "border-secondary",
  },
  {
    id: "logistics",
    name: "Logistics",
    role: "NODE-GAMMA",
    status: "offline",
    icon: "local_shipping",
    color: "text-tertiary",
    bgColor: "bg-tertiary-container",
    border: "border-tertiary",
  },
  {
    id: "aggregator",
    name: "Aggregator",
    role: "NODE-DELTA",
    status: "online",
    icon: "data_usage",
    color: "text-outline",
    bgColor: "bg-surface-variant",
    border: "border-outline",
  },
];

const INITIAL_MESSAGES: Record<string, Message[]> = {
  "coordinator": [
    { id: "1", sender: "agent", text: "Incident INC-9924-A detected. Orchestrating response nodes.", timestamp: "10:42:01" },
    { id: "2", sender: "user", text: "Acknowledge. Keep me updated on Tech-Analyst's findings.", timestamp: "10:42:15" },
  ],
  "tech-analyst": [
    { id: "1", sender: "agent", text: "Diagnosing FIBA failure at Sector B.", timestamp: "10:43:05" },
    { id: "2", sender: "agent", text: "Sensor anomalies detected. Checking thermal variances.", timestamp: "10:43:12" },
  ],
  "logistics": [
    { id: "1", sender: "agent", text: "Standing by for deployment coordinates.", timestamp: "10:40:00" },
  ],
  "aggregator": [
    { id: "1", sender: "agent", text: "Polling sensor arrays. Network load at 24%.", timestamp: "10:41:30" },
  ]
};

export type WindowState = {
  agentId: string;
  x: number;
  y: number;
  zIndex: number;
};

type ChatContextType = {
  activeWindows: WindowState[];
  messages: Record<string, Message[]>;
  toggleWindow: (agentId: string) => void;
  updateWindowPosition: (agentId: string, x: number, y: number) => void;
  bringToFront: (agentId: string) => void;
  sendMessage: (agentId: string, text: string) => void;
  closeWindow: (agentId: string) => void;
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [activeWindows, setActiveWindows] = useState<WindowState[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>(INITIAL_MESSAGES);
  const [highestZ, setHighestZ] = useState(50);

  const toggleWindow = (agentId: string) => {
    setActiveWindows((prev) => {
      const exists = prev.find(w => w.agentId === agentId);
      if (exists) {
        return prev.filter(w => w.agentId !== agentId);
      }
      
      // Calculate a staggered initial position
      const offset = prev.length * 40;
      const newZ = highestZ + 1;
      setHighestZ(newZ);
      
      return [...prev, { agentId, x: 100 + offset, y: 100 + offset, zIndex: newZ }];
    });
  };

  const closeWindow = (agentId: string) => {
    setActiveWindows(prev => prev.filter(w => w.agentId !== agentId));
  };

  const updateWindowPosition = (agentId: string, x: number, y: number) => {
    setActiveWindows(prev => 
      prev.map(w => w.agentId === agentId ? { ...w, x, y } : w)
    );
  };

  const bringToFront = (agentId: string) => {
    setHighestZ(prev => {
      const newZ = prev + 1;
      setActiveWindows(currentWindows => 
        currentWindows.map(w => w.agentId === agentId ? { ...w, zIndex: newZ } : w)
      );
      return newZ;
    });
  };

  const sendMessage = (agentId: string, text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };

    setMessages(prev => ({
      ...prev,
      [agentId]: [...(prev[agentId] || []), newMessage]
    }));

    // Mock agent response
    setTimeout(() => {
      const responseMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "agent",
        text: `Received your message: "${text}". Processing...`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
      setMessages(prev => ({
        ...prev,
        [agentId]: [...(prev[agentId] || []), responseMessage]
      }));
    }, 1000);
  };

  return (
    <ChatContext.Provider value={{
      activeWindows,
      messages,
      toggleWindow,
      updateWindowPosition,
      bringToFront,
      sendMessage,
      closeWindow
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
