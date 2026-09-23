import React from 'react';
import { LayoutDashboard, ShieldCheck, Eye, FileText } from 'lucide-react';

export default function MobileNav({ activeTab, onNavigate }) {
  const items = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'immunize', label: 'Immunize', icon: ShieldCheck },
    { id: 'detect', label: 'Detect', icon: Eye },
    { id: 'report', label: 'Report', icon: FileText }
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 bg-[#070A12] border-t border-[rgba(255,255,255,0.08)] flex justify-around items-center px-2 py-2">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg min-w-[64px] min-h-[44px] transition-all ${
              isActive
                ? 'text-[#2563EB] bg-[#0B1020]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
