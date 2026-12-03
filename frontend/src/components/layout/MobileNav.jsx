import React from 'react';
import { Home, Shield, ShieldCheck, Flag } from 'lucide-react';

export default function MobileNav({ activeTab, onNavigate }) {
  const items = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'immunize', label: 'Immunize', icon: Shield },
    { id: 'detect', label: 'Detect', icon: ShieldCheck },
    { id: 'report', label: 'Report', icon: Flag }
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low transition-colors duration-theme-switch"
    >
      <div className="grid grid-cols-4 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-gutter-xs transition-colors duration-state-change ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-label-sm">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
