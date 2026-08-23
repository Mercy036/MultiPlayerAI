export default function MemoryInspector() {
  return (
    <div className="flex flex-col gap-grid-gutter relative h-full">
      {/* Ambient Background Detail */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: "repeating-linear-gradient(45deg, var(--color-primary) 0, var(--color-primary) 1px, transparent 1px, transparent 10px)" }}></div>
      
      {/* Context Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-end z-10 w-full shrink-0">
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface mb-1">Memory Inspector</h2>
          <p className="font-timestamp text-timestamp text-on-surface-variant">COLLABORATIVE_ARCHIVE // SYS_DEBUG_MODE_ACTIVE</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Local Filter */}
          <div className="relative flex-1 md:w-80 bento-card flex items-center h-10 px-3 bg-surface-container-low">
            <span className="material-symbols-outlined text-on-surface-variant mr-2 text-[18px]">filter_list</span>
            <input className="w-full bg-transparent border-none text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-0 p-0 h-full font-status-code text-sm outline-none" placeholder="Filter fragments (e.g., provenance:alpha)..." type="text" />
          </div>
          {/* View Toggles */}
          <div className="flex bento-card p-1 bg-surface-container-low">
            <button className="px-3 py-1.5 bg-surface-container-high rounded text-on-surface font-label-sm text-label-sm">Grid</button>
            <button className="px-3 py-1.5 text-on-surface-variant hover:text-on-surface rounded font-label-sm text-label-sm">Log</button>
          </div>
        </div>
      </div>
      
      {/* Bento Grid Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-grid-gutter z-10 flex-1 min-h-0">
        {/* Left Column: Memory Stream (Spans 8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-grid-gutter h-full min-h-0">
          {/* Stream Controls */}
          <div className="bento-card p-3 flex justify-between items-center bg-surface-container-lowest shrink-0">
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input defaultChecked className="form-checkbox bg-surface-variant border-outline-variant text-primary rounded-sm focus:ring-0 focus:ring-offset-0 w-4 h-4" type="checkbox" />
                <span className="font-label-sm text-label-sm text-on-surface group-hover:text-primary transition-colors">Shared</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input defaultChecked className="form-checkbox bg-surface-variant border-outline-variant text-tertiary rounded-sm focus:ring-0 focus:ring-offset-0 w-4 h-4" type="checkbox" />
                <span className="font-label-sm text-label-sm text-on-surface group-hover:text-tertiary transition-colors">Private</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input className="form-checkbox bg-surface-variant border-outline-variant text-error rounded-sm focus:ring-0 focus:ring-offset-0 w-4 h-4" type="checkbox" />
                <span className="font-label-sm text-label-sm text-on-surface group-hover:text-error transition-colors">Anomalies</span>
              </label>
            </div>
            <div className="flex items-center gap-2 font-timestamp text-timestamp text-on-surface-variant">
              <span className="w-2 h-2 rounded-full bg-status-online status-pulse"></span>
              STREAM: LIVE
            </div>
          </div>
          
          {/* Stream Scroll Area */}
          <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-3">
            {/* Fragment 1: Normal Shared */}
            <div className="bento-card p-4 hover:border-primary/50 transition-colors cursor-pointer group shrink-0">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-primary-container text-on-primary-container font-status-code text-[10px] rounded uppercase tracking-wider font-bold">SHARED</span>
                  <span className="font-label-sm text-label-sm text-primary uppercase">Agent_Alpha // Sector_7G</span>
                </div>
                <span className="font-timestamp text-timestamp text-on-surface-variant">T-10:45:22.019Z</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface mb-3 line-clamp-2">
                Routine perimeter sweep completed. Visual confirmation of track integrity at mile marker 42. No thermal anomalies detected in adjacent switchgear housing. Uploading telemetry payload for consensus.
              </p>
              <div className="flex gap-4 border-t border-outline-variant pt-3">
                <div className="flex items-center gap-1.5 text-on-surface-variant font-timestamp text-[11px]">
                  <span className="material-symbols-outlined text-[14px]">memory</span>
                  MEM_ID: 0x8F2A
                </div>
                <div className="flex items-center gap-1.5 text-on-surface-variant font-timestamp text-[11px]">
                  <span className="material-symbols-outlined text-[14px]">link</span>
                  REFS: 3
                </div>
              </div>
            </div>
            
            {/* Fragment 2: Critical Private */}
            <div className="bento-card p-4 critical-border bg-error-container/10 hover:border-error/50 transition-colors cursor-pointer group shrink-0">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-surface-variant text-on-surface font-status-code text-[10px] rounded border border-outline-variant uppercase tracking-wider font-bold">PRIVATE</span>
                  <span className="font-label-sm text-label-sm text-error uppercase">Node_Delta // Substation_B</span>
                </div>
                <span className="font-timestamp text-timestamp text-error opacity-80">T-10:42:11.992Z</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface mb-3">
                <span className="bg-error text-on-error px-1 font-status-code text-sm mr-2">WARN_TEMP_SPIKE</span> 
                Local sensor array reporting uncharacteristic heat generation near main transformer array. Suppressing broadcast until secondary confirmation via IR scan completes.
              </p>
              <div className="flex gap-4 border-t border-error-container pt-3">
                <div className="flex items-center gap-1.5 text-error font-timestamp text-[11px]">
                  <span className="material-symbols-outlined text-[14px]">lock</span>
                  ENCRYPTED_BLOB
                </div>
                <button className="ml-auto text-error hover:text-error-critical font-label-sm text-[11px] underline">Force Broadcast</button>
              </div>
            </div>
            
            {/* Fragment 3: Shared Analytics */}
            <div className="bento-card p-4 hover:border-tertiary/50 transition-colors cursor-pointer group shrink-0">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-primary-container text-on-primary-container font-status-code text-[10px] rounded uppercase tracking-wider font-bold">SHARED</span>
                  <span className="font-label-sm text-label-sm text-tertiary uppercase">Analytic_Core // Central</span>
                </div>
                <span className="font-timestamp text-timestamp text-on-surface-variant">T-10:30:00.000Z</span>
              </div>
              
              {/* Telemetry Data block */}
              <div className="bg-surface-container-lowest p-2 rounded border border-outline-variant mb-3 font-status-code text-xs text-on-surface">
                <div className="flex justify-between border-b border-outline-variant py-1"><span className="text-on-surface-variant">CONSENSUS_HITS</span><span className="text-secondary">4,092</span></div>
                <div className="flex justify-between border-b border-outline-variant py-1"><span className="text-on-surface-variant">DIVERGENCE_RATE</span><span className="text-tertiary">0.04%</span></div>
                <div className="flex justify-between py-1"><span className="text-on-surface-variant">NETWORK_LOAD</span><span className="text-secondary">78.2%</span></div>
              </div>
              
              <div className="flex gap-4 border-t border-outline-variant pt-3">
                <div className="flex items-center gap-1.5 text-on-surface-variant font-timestamp text-[11px]">
                  <span className="material-symbols-outlined text-[14px]">analytics</span>
                  AUTO_GENERATED
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Right Column: Inspection Details (Spans 4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-grid-gutter h-full min-h-0">
          {/* Detail Pane Header */}
          <div className="bento-card flex-1 flex flex-col overflow-hidden bg-surface-container-low">
            <div className="p-3 border-b border-outline-variant bg-surface-container flex items-center justify-between shrink-0">
              <h3 className="font-label-sm text-label-sm text-on-surface uppercase">Fragment Detail</h3>
              <button className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined text-[18px]">open_in_new</span>
              </button>
            </div>
            
            {/* Detail Content */}
            <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-6">
              {/* Meta Block */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-10 h-10 bg-primary-container text-on-primary-container rounded-full flex items-center justify-center font-bold text-lg font-status-code shrink-0">A</span>
                  <div>
                    <div className="font-status-code text-sm text-primary font-bold">Agent_Alpha</div>
                    <div className="font-timestamp text-[10px] text-on-surface-variant">ID: AA-883-X9</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex flex-col"><span className="font-timestamp text-[10px] text-on-surface-variant">Provenance</span><span className="font-status-code text-on-surface">Sector_7G</span></div>
                  <div className="flex flex-col"><span className="font-timestamp text-[10px] text-on-surface-variant">State</span><span className="font-status-code text-primary">COMMITTED</span></div>
                  <div className="flex flex-col"><span className="font-timestamp text-[10px] text-on-surface-variant">Hash</span><span className="font-status-code text-on-surface truncate">0x9f8b...2a1</span></div>
                  <div className="flex flex-col"><span className="font-timestamp text-[10px] text-on-surface-variant">Size</span><span className="font-status-code text-on-surface">1.2 KB</span></div>
                </div>
              </div>
              
              {/* Raw Payload */}
              <div className="flex flex-col gap-2">
                <span className="font-label-sm text-[10px] text-on-surface-variant uppercase tracking-wider">Raw Payload (JSON)</span>
                <div className="bg-surface p-3 rounded border border-outline-variant overflow-x-auto">
                  <pre className="font-status-code text-[11px] leading-relaxed text-on-secondary-container">
{`{
  "timestamp": "2024-10-27T10:45:22.019Z",
  "type": "ROUTINE_SWEEP",
  "location": {
    "marker": 42,
    "lat": 34.0522,
    "lon": -118.2437
  },
  "metrics": {
    "thermal_variance": 0.2,
    "vibration_idx": 1.04
  },
  "visual_confirm": true
}`}
                  </pre>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="mt-auto pt-4 flex gap-2 shrink-0">
                <button className="flex-1 py-2 bg-transparent border border-outline-variant text-on-surface font-label-sm text-label-sm uppercase rounded hover:bg-surface-variant transition-colors">Compare</button>
                <button className="flex-1 py-2 bg-secondary-container text-on-secondary-container border border-secondary font-label-sm text-label-sm uppercase rounded hover:bg-secondary hover:text-on-secondary transition-colors">Trace Origin</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
