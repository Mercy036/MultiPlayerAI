"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Clock, FileText, Database, Hexagon, Settings, LayoutGrid, Map } from "lucide-react";
import { useChat } from "../contexts/ChatContext";

export function Sidebar() {
  const pathname = usePathname();

  const NAV_ITEMS = [
    { label: "Control Centre", href: "/control-centre", icon: Map },
    { label: "Dashboard", href: "/", icon: LayoutGrid },
    { label: "Active Incidents", href: "/comms", icon: Activity },
    { label: "Memory Console", href: "/memory", icon: Database },
    { label: "Incident History", href: "/history", icon: Clock },
    { label: "Documentation", href: "/docs", icon: FileText },
  ];

  return (
    <aside className="w-64 h-screen fixed left-0 top-0 border-r border-[var(--border-color)] bg-[var(--bg-main)] flex flex-col z-50">
      
      {/* Brand Header */}
      <div className="h-14 flex items-center px-4 border-b border-[var(--border-color)] bg-[var(--bg-surface)]">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-6 h-6 rounded flex items-center justify-center bg-[var(--text-primary)] text-[var(--bg-main)]">
            <Hexagon className="w-4 h-4 fill-current" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            TrustMeBro
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        <div className="px-2 mb-2">
          <span className="text-[10px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">Platform</span>
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${
                isActive
                  ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
              {item.href === "/comms" && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--accent-blue)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-[var(--border-color)] space-y-2">
        <Link
          href="/settings"
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
        <div className="px-2.5 py-1.5 flex items-center gap-2 text-[11px] font-medium text-[var(--text-tertiary)]">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          SIL-4 Certified Environment
        </div>
      </div>
    </aside>
  );
}
