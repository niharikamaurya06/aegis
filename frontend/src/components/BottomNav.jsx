import React from 'react';

export default function BottomNav({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'protect', label: 'Protect', icon: 'verified_user' },
    { id: 'detect', label: 'Detect', icon: 'visibility' },
    { id: 'report', label: 'Report', icon: 'report_problem' }
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 bg-slate-950/90 backdrop-blur-xl border-t border-slate-800 flex justify-around items-center px-4 py-2 shadow-2xl">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        let activeBgClass = 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30';
        if (tab.id === 'protect') {
          activeBgClass = 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30';
        } else if (tab.id === 'report') {
          activeBgClass = 'bg-rose-600 text-white shadow-lg shadow-rose-500/30';
        }

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center py-1.5 px-4 transition-all rounded-xl ${
              isActive ? activeBgClass : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className={`material-symbols-outlined text-[20px] ${isActive ? 'filled' : ''}`}>
              {tab.icon}
            </span>
            <span className="text-[11px] font-medium mt-0.5">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
