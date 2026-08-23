"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Radio, Database, ShieldCheck, Sparkles, ExternalLink, Shield } from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/",
      icon: LayoutDashboard,
      label: "Command Center",
      badge: "LIVE",
      badgeColor: "bg-[#f28b82]/15 text-[#f28b82] border border-[#f28b82]/30"
    },
    {
      href: "/comms",
      icon: Radio,
      label: "P2P Tactical Link",
      badge: "WEBRTC",
      badgeColor: "bg-[#8ab4f8]/15 text-[#8ab4f8] border border-[#8ab4f8]/30"
    },
    {
      href: "/memory",
      icon: Database,
      label: "Shared AI Memory",
      badge: "DUAL-TIER",
      badgeColor: "bg-[#c58af9]/15 text-[#c58af9] border border-[#c58af9]/30"
    },
    {
      href: "/access-control",
      icon: ShieldCheck,
      label: "Access Graph (G_UA)",
      badge: "RBAC",
      badgeColor: "bg-[#81c995]/15 text-[#81c995] border border-[#81c995]/30"
    }
  ];

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 z-40 p-3 select-none flex flex-col pointer-events-auto bg-[#131314]">
      <div className="bg-[#1e1f20] h-full rounded-2xl flex flex-col py-4 px-3 gap-4 border border-[#2d2f31] shadow-md">
        
        {/* Google Brand Header */}
        <Link href="/" className="flex items-center gap-3 px-2 py-1 group">
          <div className="w-9 h-9 rounded-xl bg-[#28292a] border border-[#3c4043] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5 text-[#8ab4f8]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-[#e3e3e3] tracking-tight">TrustMeBro</span>
              {/* Google 4-Color Brand Dots */}
              <div className="flex items-center gap-0.5 ml-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4285f4]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ea4335]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#fbbc04]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#34a853]"></span>
              </div>
            </div>
            <p className="text-[11px] text-[#8e918f]">Google Multi-Agent AI</p>
          </div>
        </Link>

        {/* Navigation Items (Material 3 Pill Style) */}
        <div className="flex-1 flex flex-col gap-1">
          <div className="text-[11px] font-medium uppercase text-[#8e918f] px-3 mb-1 tracking-wider">
            Workspace
          </div>

          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href === "/comms" && pathname.startsWith("/comms"));
            const IconComp = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-medium transition-all ${
                  isActive
                    ? "bg-[#1a3b68] text-[#8ab4f8] font-semibold border border-[#8ab4f8]/30 shadow-sm"
                    : "text-[#c4c7c5] hover:text-white hover:bg-[#28292a] border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconComp className={`w-4 h-4 ${isActive ? "text-[#8ab4f8]" : "text-[#8e918f]"}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono uppercase font-medium ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* P2P Quick Tactical Mesh Card (Material 3 Card) */}
        <div className="bg-[#28292a] p-3.5 rounded-2xl border border-[#3c4043] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#e3e3e3] font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#81c995]"></span>
              P2P Tactical Mesh
            </span>
            <span className="text-[#81c995] text-[10px] font-mono font-medium">READY</span>
          </div>
          <p className="text-[11px] text-[#8e918f] leading-snug">
            Direct browser-to-browser WebRTC encrypted channels.
          </p>
          <Link
            href="/comms"
            className="w-full py-1.5 bg-[#333538] hover:bg-[#3c4043] text-[#8ab4f8] rounded-xl text-xs font-medium text-center flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open Mesh Lobby</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Footer Security Badge */}
        <div className="pt-2 border-t border-[#2d2f31] flex items-center justify-between text-[11px] text-[#8e918f] px-2">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#81c995]" />
            <span>SIL-4 Certified</span>
          </span>
          <span className="font-mono">v2.5</span>
        </div>

      </div>
    </aside>
  );
}
