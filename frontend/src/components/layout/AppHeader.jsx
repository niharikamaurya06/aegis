import React from 'react';
import AegisLogo from '../ui/AegisLogo';
import { Lock, Settings, User } from 'lucide-react';

export default function AppHeader({ activeTab, onNavigate }) {
  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'immunize', label: 'Immunize' },
    { id: 'detect', label: 'Detect' },
    { id: 'report', label: 'Report' }
  ];

  return (
    <header className="h-16 px-6 bg-[#070A12] border-b border-[rgba(255,255,255,0.08)] sticky top-0 z-50 flex items-center justify-between w-full">
      {/* Left: Brand Identity */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('overview')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-lg p-1"
        >
          <AegisLogo size={24} />
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-base tracking-tight text-[#F8FAFC]">AEGIS</span>
            <span className="text-xs text-[#64748B] hidden sm:inline">Image Safety Platform</span>
          </div>
        </button>
      </div>

      {/* Center: Desktop Navigation Bar */}
      <nav className="hidden md:flex items-center gap-1 bg-[#0B1020] p-1 rounded-lg border border-[rgba(255,255,255,0.08)]">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Right: Privacy Indicator & Actions */}
      <div className="flex items-center gap-3">
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-[11px] font-mono text-[#34D399]">
          <Lock className="w-3 h-3 text-[#34D399]" />
          <span>Private Processing</span>
        </div>

        <button
          aria-label="Settings"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827] border border-transparent hover:border-[rgba(255,255,255,0.08)] transition-all"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          aria-label="Profile"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827] border border-transparent hover:border-[rgba(255,255,255,0.08)] transition-all"
        >
          <User className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
