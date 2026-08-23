export default function Dashboard() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Row: Active Incident & System Health */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Active Incident Card (CRITICAL) */}
        <div className="xl:col-span-2 bg-surface border border-outline-variant rounded-lg border-l-[4px] border-l-error flex flex-col">
          <div className="p-4 border-b border-outline-variant flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="bg-error-container text-error px-2 py-0.5 rounded font-status-code text-status-code text-xs uppercase">CRITICAL</span>
                <span className="font-timestamp text-timestamp text-on-surface-variant">ID: INC-9924-A</span>
              </div>
              <h3 className="font-headline-md text-headline-md text-on-surface">Agra-Prayagraj FIBA Failure</h3>
            </div>
            <span className="material-symbols-outlined text-error text-3xl">warning</span>
          </div>
          <div className="p-4 flex-1 flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="font-timestamp text-timestamp text-on-surface-variant">LOCATION</span>
                <span className="font-status-code text-status-code text-sm text-on-surface">KM-142.5 Sector B</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="font-timestamp text-timestamp text-on-surface-variant">DETECTED</span>
                <span className="font-status-code text-status-code text-sm text-on-surface">T-minus 04m 12s</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="font-timestamp text-timestamp text-on-surface-variant">IMPACT</span>
                <span className="font-status-code text-status-code text-sm text-on-surface text-error">Line Closure Req</span>
              </div>
            </div>
            <div className="md:w-48 flex flex-col justify-end gap-3">
              <button className="w-full bg-error text-on-error font-label-sm text-label-sm uppercase py-2 rounded shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-110 active:scale-95 transition-all">
                DEPLOY TEAM
              </button>
              <button className="w-full border border-outline-variant text-on-surface font-label-sm text-label-sm uppercase py-2 rounded hover:bg-surface-container transition-colors">
                VIEW LOGS
              </button>
            </div>
          </div>
        </div>

        {/* System Health Bento */}
        <div className="bg-surface border border-outline-variant rounded-lg p-4 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-on-surface-variant">monitor_heart</span>
            <h3 className="font-headline-md text-headline-md text-sm text-on-surface">System Health</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 flex-1">
            <div className="bg-surface-container p-3 rounded border border-outline-variant flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div>
                <span className="font-body-md text-sm text-on-surface">DB Connection</span>
              </div>
              <span className="font-status-code text-status-code text-xs text-status-online">SECURE</span>
            </div>
            <div className="bg-surface-container p-3 rounded border border-outline-variant flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div>
                <span className="font-body-md text-sm text-on-surface">LangGraph Heartbeat</span>
              </div>
              <span className="font-status-code text-status-code text-xs text-status-online">98ms</span>
            </div>
            <div className="bg-surface-container p-3 rounded border border-outline-variant flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div>
                <span className="font-body-md text-sm text-on-surface">API Gateway</span>
              </div>
              <span className="font-status-code text-status-code text-xs text-status-online">OPTIMAL</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Agent Coordination Grid */}
      <div>
        <h3 className="font-headline-md text-headline-md text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">groups</span>
          Agent Coordination Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Coordinator */}
          <div className="bg-surface border border-outline-variant border-t-[3px] border-t-primary rounded p-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-4xl text-primary">route</span>
            </div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-label-sm text-label-sm text-on-surface uppercase">Coordinator</h4>
                <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div>
              </div>
              <div className="font-status-code text-status-code text-xs text-primary mb-4">NODE-ALPHA</div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">TASK</span>
                  <span className="text-on-surface">Orchestrating</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">LOAD</span>
                  <span className="text-on-surface">42%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tech-Analyst */}
          <div className="bg-surface border border-outline-variant border-t-[3px] border-t-secondary rounded p-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-4xl text-secondary">memory</span>
            </div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-label-sm text-label-sm text-on-surface uppercase">Tech-Analyst</h4>
                <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div>
              </div>
              <div className="font-status-code text-status-code text-xs text-secondary mb-4">NODE-BETA</div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">TASK</span>
                  <span className="text-on-surface">Diagnosing FIBA</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">LOAD</span>
                  <span className="text-on-surface">89%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Logistics */}
          <div className="bg-surface border border-outline-variant border-t-[3px] border-t-tertiary rounded p-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-4xl text-tertiary">local_shipping</span>
            </div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-label-sm text-label-sm text-on-surface uppercase">Logistics</h4>
                <div className="w-2 h-2 rounded-full bg-surface-variant border border-outline-variant"></div>
              </div>
              <div className="font-status-code text-status-code text-xs text-tertiary mb-4">NODE-GAMMA</div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">TASK</span>
                  <span className="text-on-surface-variant">Standby</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">LOAD</span>
                  <span className="text-on-surface-variant">5%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Aggregator */}
          <div className="bg-surface border border-outline-variant border-t-[3px] border-t-outline rounded p-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <span className="material-symbols-outlined text-4xl text-outline">data_usage</span>
            </div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-label-sm text-label-sm text-on-surface uppercase">Aggregator</h4>
                <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div>
              </div>
              <div className="font-status-code text-status-code text-xs text-outline mb-4">NODE-DELTA</div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">TASK</span>
                  <span className="text-on-surface">Polling Sensors</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant font-timestamp">LOAD</span>
                  <span className="text-on-surface">24%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
