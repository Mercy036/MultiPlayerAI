"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="bg-surface-container dark:bg-surface-container h-screen w-64 fixed left-0 top-0 border-r border-outline-variant flex flex-col py-container-padding gap-stack-gap z-40">
      {/* Header */}
      <div className="px-container-padding mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center border border-outline-variant">
            <span className="material-symbols-outlined text-primary text-2xl">shield</span>
          </div>
          <div>
            <h1 className="font-headline-md text-headline-md font-black text-on-surface">RAIL-SEC</h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Incident Response Unit</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex-1 flex flex-col gap-2 px-3">
        <Link
          href="/"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all scale-98 active:scale-95 group ${
            pathname === "/"
              ? "bg-secondary-container text-on-secondary-container border-l-4 border-primary hover:bg-surface-container-highest"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
          }`}
        >
          <span className={`material-symbols-outlined ${pathname === "/" ? "filled" : ""}`}>dashboard</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Dashboard</span>
        </Link>
        <Link
          href="/comms"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all scale-98 active:scale-95 group ${
            pathname === "/comms"
              ? "bg-secondary-container text-on-secondary-container border-l-4 border-primary hover:bg-surface-container-highest"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
          }`}
        >
          <span className={`material-symbols-outlined ${pathname === "/comms" ? "filled" : ""}`}>hub</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Coordination</span>
        </Link>
        <Link
          href="/memory"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all scale-98 active:scale-95 group ${
            pathname === "/memory"
              ? "bg-secondary-container text-on-secondary-container border-l-4 border-primary hover:bg-surface-container-highest"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
          }`}
        >
          <span className={`material-symbols-outlined ${pathname === "/memory" ? "filled" : ""}`}>history</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Memory</span>
        </Link>
        <Link
          href="/access-control"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all scale-98 active:scale-95 group ${
            pathname === "/access-control"
              ? "bg-secondary-container text-on-secondary-container border-l-4 border-primary hover:bg-surface-container-highest"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest"
          }`}
        >
          <span className={`material-symbols-outlined ${pathname === "/access-control" ? "filled" : ""}`}>admin_panel_settings</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Access Control</span>
        </Link>
      </div>

      {/* CTA & Footer */}
      <div className="px-3 mt-auto flex flex-col gap-4">
        <button className="w-full bg-error-container text-on-error-container font-label-sm text-label-sm uppercase py-3 rounded border border-error hover:bg-error hover:text-on-error transition-colors flex items-center justify-center gap-2 active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          <span className="material-symbols-outlined">warning</span>
          Emergency Lockout
        </button>
        <Link href="#" className="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-all">
          <span className="material-symbols-outlined">logout</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Logout</span>
        </Link>
      </div>
    </nav>
  );
}
