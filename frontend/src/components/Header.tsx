export function Header() {
  return (
    <header className="bg-surface dark:bg-surface w-full h-16 border-b border-outline-variant flex items-center justify-between px-container-padding sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <h2 className="font-display-lg text-display-lg font-bold tracking-tighter text-primary dark:text-primary">RAIL-SEC COMMAND</h2>
      </div>
      <div className="flex items-center gap-6">
        {/* Search */}
        <div className="relative w-64 hidden lg:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input className="w-full bg-surface-container text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded-md py-1.5 pl-10 pr-3 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body-md text-sm transition-colors" placeholder="Search commands..." type="text" />
        </div>
        {/* Actions */}
        <div className="flex items-center gap-2">
          <button className="w-touch-target h-touch-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full cursor-pointer active:opacity-80">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="w-touch-target h-touch-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full cursor-pointer active:opacity-80">
            <span className="material-symbols-outlined">settings</span>
          </button>
          <button className="w-touch-target h-touch-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full cursor-pointer active:opacity-80">
            <span className="material-symbols-outlined">help</span>
          </button>
        </div>
        <button className="bg-primary text-on-primary font-label-sm text-label-sm uppercase px-4 py-2 rounded shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-110 active:scale-95 transition-all">
          INCIDENT REPORT
        </button>
        <div className="w-8 h-8 rounded-full bg-surface-container-high border border-outline overflow-hidden ml-2 cursor-pointer">
          <img alt="Operator Profile" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAkMHJzhzBm-P5bs7aOJEAb4QtIpuXYL2Qgm-FtPtcZm6Z7mX9PRa1Fl2ocfbfNuqbSRTLnoadN0i1Ar-Hgdlve9UfyvcfCxc8dkmypQTIHIaf93ArKsB2qjBBIXjVXTKZ7WX8DDOb7LkFqPQrDnKgmO_Caz77XVg3llmmTqzEjMmdavcYq6tJBtaRQSCeuZvnPfPcWzdRJ-tH6aHHhG5KxTgXI6jQydvOyYTCfaB6Ksx3DeosV-iG3" />
        </div>
      </div>
    </header>
  );
}
