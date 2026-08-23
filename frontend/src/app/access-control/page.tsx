export default function AccessControl() {
  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-headline-md text-headline-md text-on-surface">Bipartite Access Graph Topology (G_UA & G_AR)</h2>
        <div className="flex gap-2">
          <span className="flex items-center gap-1 font-timestamp text-timestamp text-status-online">
            <div className="w-2 h-2 rounded-full bg-status-online animate-pulse"></div> SYNC ACTIVE
          </span>
        </div>
      </div>
      
      {/* Bento Grid Layout */}
      <div className="grid grid-cols-12 gap-grid-gutter flex-1 min-h-0">
        {/* Graph Visualization Container */}
        <div className="col-span-8 bento-card flex flex-col overflow-hidden relative">
          <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
            <span className="font-label-sm text-label-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">account_tree</span>
              Identity-Resource Mapping
            </span>
            <div className="flex gap-2">
              <button className="text-xs font-label-sm uppercase px-2 py-1 rounded border border-outline-variant hover:bg-surface-container-highest">Roles</button>
              <button className="text-xs font-label-sm uppercase px-2 py-1 rounded border border-primary text-primary bg-primary-fixed-dim bg-opacity-10">Agents</button>
              <button className="text-xs font-label-sm uppercase px-2 py-1 rounded border border-outline-variant hover:bg-surface-container-highest">Resources</button>
            </div>
          </div>
          
          {/* Graph Canvas Placeholder */}
          <div className="flex-1 bg-surface-dim relative flex items-center justify-between px-16 py-8 overflow-hidden">
            {/* Decorative SVG for Graph Edges */}
            <svg className="edge-svg">
              <path className="edge-path active" d="M 120,100 C 250,100 250,150 400,150"></path>
              <path className="edge-path" d="M 120,100 C 250,100 250,250 400,250"></path>
              <path className="edge-path active" d="M 120,200 C 250,200 250,150 400,150"></path>
              <path className="edge-path" d="M 120,200 C 250,200 250,350 400,350"></path>
              <path className="edge-path" d="M 120,300 C 250,300 250,250 400,250"></path>
              
              <path className="edge-path active" d="M 440,150 C 550,150 550,120 700,120"></path>
              <path className="edge-path active" d="M 440,150 C 550,150 550,220 700,220"></path>
              <path className="edge-path" d="M 440,250 C 550,250 550,220 700,220"></path>
              <path className="edge-path" d="M 440,250 C 550,250 550,320 700,320"></path>
              <path className="edge-path" d="M 440,350 C 550,350 550,320 700,320"></path>
            </svg>
            
            {/* Column 1: Roles (U) */}
            <div className="flex flex-col gap-12 z-10">
              <div className="text-center mb-2 font-timestamp text-timestamp text-on-surface-variant">U (Roles)</div>
              <div className="flex items-center gap-3">
                <div className="node role text-primary"><span className="material-symbols-outlined text-[20px]">badge</span></div>
                <div className="font-status-code text-status-code text-sm">ADMIN</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="node role text-primary"><span className="material-symbols-outlined text-[20px]">badge</span></div>
                <div className="font-status-code text-status-code text-sm">OPERATOR</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="node role text-primary"><span className="material-symbols-outlined text-[20px]">badge</span></div>
                <div className="font-status-code text-status-code text-sm">MAINT_T1</div>
              </div>
            </div>
            
            {/* Column 2: Agents (A) */}
            <div className="flex flex-col gap-12 z-10 translate-y-12">
              <div className="text-center mb-2 font-timestamp text-timestamp text-on-surface-variant">A (Agents)</div>
              <div className="flex flex-col items-center gap-1">
                <div className="node agent text-tertiary-fixed"><span className="material-symbols-outlined text-[20px]">smart_toy</span></div>
                <div className="font-status-code text-status-code text-xs text-on-surface-variant">NODE-01</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="node agent text-tertiary-fixed border-primary shadow-[0_0_10px_rgba(218,226,253,0.3)]"><span className="material-symbols-outlined text-[20px]">person</span></div>
                <div className="font-status-code text-status-code text-xs text-primary">USR-742</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="node agent text-tertiary-fixed"><span className="material-symbols-outlined text-[20px]">sensor_door</span></div>
                <div className="font-status-code text-status-code text-xs text-on-surface-variant">GATE-B</div>
              </div>
            </div>
            
            {/* Column 3: Resources (R) */}
            <div className="flex flex-col gap-12 z-10">
              <div className="text-center mb-2 font-timestamp text-timestamp text-on-surface-variant">R (Resources)</div>
              <div className="flex items-center gap-3 justify-end flex-row-reverse">
                <div className="node resource text-secondary"><span className="material-symbols-outlined text-[20px]">dns</span></div>
                <div className="font-status-code text-status-code text-sm text-right">DB_CORE</div>
              </div>
              <div className="flex items-center gap-3 justify-end flex-row-reverse">
                <div className="node resource text-secondary"><span className="material-symbols-outlined text-[20px]">router</span></div>
                <div className="font-status-code text-status-code text-sm text-right">SWITCH_09</div>
              </div>
              <div className="flex items-center gap-3 justify-end flex-row-reverse">
                <div className="node resource text-secondary"><span className="material-symbols-outlined text-[20px]">video_camera_front</span></div>
                <div className="font-status-code text-status-code text-sm text-right">CAM_NET</div>
              </div>
            </div>
          </div>
        </div>

        {/* Policy Management Panel */}
        <div className="col-span-4 flex flex-col gap-grid-gutter h-full">
          {/* Active Context Card */}
          <div className="bento-card p-4 flex-shrink-0">
            <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-2">Selected Context</div>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded bg-surface-container-highest flex items-center justify-center border border-primary">
                <span className="material-symbols-outlined text-primary text-[24px]">person</span>
              </div>
              <div>
                <div className="font-status-code text-status-code text-primary">USR-742</div>
                <div className="font-timestamp text-timestamp text-on-surface-variant">ROLE: OPERATOR (Inherited)</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-surface-container-highest p-2 rounded border border-outline-variant">
                <div className="font-timestamp text-timestamp text-on-surface-variant mb-1">Clearance</div>
                <div className="font-status-code text-status-code text-sm">L2-SECURE</div>
              </div>
              <div className="bg-surface-container-highest p-2 rounded border border-outline-variant">
                <div className="font-timestamp text-timestamp text-on-surface-variant mb-1">Status</div>
                <div className="font-status-code text-status-code text-sm text-status-online flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-status-online"></span> ACTIVE</div>
              </div>
            </div>
          </div>
          
          {/* Policy Table */}
          <div className="bento-card flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
              <span className="font-label-sm text-label-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">policy</span>
                Explicit Grants
              </span>
              <button className="text-primary hover:bg-surface-container-highest p-1 rounded transition-colors"><span className="material-symbols-outlined text-[18px]">add</span></button>
            </div>
            <div className="flex-1 overflow-y-auto p-0">
              {/* Table Header */}
              <div className="grid grid-cols-12 gap-2 px-4 py-2 border-b border-outline-variant bg-surface-container sticky top-0">
                <div className="col-span-5 font-timestamp text-timestamp text-on-surface-variant">Resource</div>
                <div className="col-span-4 font-timestamp text-timestamp text-on-surface-variant">Action</div>
                <div className="col-span-3 font-timestamp text-timestamp text-on-surface-variant text-right">Revoke</div>
              </div>
              {/* Rows */}
              <div className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-outline-variant items-center hover:bg-surface-container-highest transition-colors">
                <div className="col-span-5 font-status-code text-status-code text-sm text-secondary truncate">DB_CORE</div>
                <div className="col-span-4 font-timestamp text-timestamp text-on-surface bg-surface-container px-2 py-0.5 rounded border border-outline-variant inline-block w-fit">READ_ONLY</div>
                <div className="col-span-3 text-right">
                  <button className="text-error hover:text-error-critical transition-colors"><span className="material-symbols-outlined text-[18px]">close</span></button>
                </div>
              </div>
              <div className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-outline-variant items-center hover:bg-surface-container-highest transition-colors">
                <div className="col-span-5 font-status-code text-status-code text-sm text-secondary truncate">SWITCH_09</div>
                <div className="col-span-4 font-timestamp text-timestamp text-on-surface bg-surface-container px-2 py-0.5 rounded border border-outline-variant inline-block w-fit">CONFIG_GET</div>
                <div className="col-span-3 text-right">
                  <button className="text-error hover:text-error-critical transition-colors"><span className="material-symbols-outlined text-[18px]">close</span></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
