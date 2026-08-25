import Link from "next/link";
import { ArrowRight, Box, Cpu, Shield, Zap } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[90vh] px-6">
      
      <div className="max-w-3xl w-full text-center space-y-8">
        
        {/* Status Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)]">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-blue)] animate-pulse" />
          System Operational
        </div>

        {/* Hero Copy */}
        <div className="space-y-4">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-[var(--text-primary)]">
            Collaborative AI for
            <br />
            Mission-Critical Ops.
          </h1>
          <p className="text-base md:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
            A unified operational workspace where engineers, controllers, and AI agents securely collaborate on real-time incident resolution.
          </p>
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/comms"
            className="flex items-center gap-2 px-6 py-3 bg-[var(--text-primary)] text-[var(--bg-main)] font-medium rounded-md hover:opacity-90 transition-opacity text-sm w-full sm:w-auto justify-center"
          >
            Open Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/docs"
            className="flex items-center gap-2 px-6 py-3 bg-transparent text-[var(--text-primary)] border border-[var(--border-color)] font-medium rounded-md hover:bg-[var(--bg-surface)] transition-colors text-sm w-full sm:w-auto justify-center"
          >
            Documentation
          </Link>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full mt-24">
        {[
          { icon: Shield, title: "Zero-Trust Architecture", desc: "Role-based access control with AES-256 encrypted peer-to-peer WebRTC connections." },
          { icon: Cpu, title: "Multi-Agent Reasoning", desc: "Shared AI context allows autonomous agents to execute complex queries collaboratively." },
          { icon: Zap, title: "Real-Time Telemetry", desc: "Instant synchronization of system state, manuals, and operational charts across the mesh." }
        ].map((feat, i) => (
          <div key={i} className="flex flex-col items-start text-left space-y-3 p-6 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)]">
            <feat.icon className="w-5 h-5 text-[var(--text-primary)]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{feat.title}</h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{feat.desc}</p>
          </div>
        ))}
      </div>

    </div>
  );
}
