import React, { useState, useEffect } from 'react';

export default function Header({ activeTab, onNavigate }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header className="h-16 px-4 md:px-8 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50 w-full transition-all">
      <div className="flex items-center gap-3">
        {/* Brand Shield Icon with Glow */}
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2.5 focus:outline-none group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-emerald-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 group-hover:border-indigo-400 transition-all shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <svg className="w-5 h-5 stroke-indigo-400 fill-none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div className="flex flex-col text-left">
            <span className="font-heading font-extrabold text-lg tracking-wider text-white flex items-center gap-1.5">
              AEGIS <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">v1.0</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono tracking-tight hidden sm:inline">CYBER IMAGE SECURITY</span>
          </div>
        </button>
      </div>

      {/* Desktop Navigation Navigation Shortcuts */}
      <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'home', label: 'Home', icon: 'home' },
          { id: 'protect', label: 'Protect', icon: 'verified_user' },
          { id: 'detect', label: 'Detect', icon: 'visibility' },
          { id: 'report', label: 'Report', icon: 'report_problem' }
        ].map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <span className={`material-symbols-outlined text-[18px] ${isActive ? 'filled' : ''}`}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Connection Pill */}
      <div className="flex items-center gap-2">
        <div className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium border flex items-center gap-1.5 ${
          isOnline
            ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60'
            : 'bg-amber-950/40 text-amber-400 border-amber-800/60'
        }`}>
          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
          <span className="text-[11px]">{isOnline ? 'SYSTEM ONLINE' : 'OFFLINE MODE'}</span>
        </div>
      </div>
    </header>
  );
}
