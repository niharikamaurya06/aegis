import React from 'react';
import { Lock, Eye, UserCheck } from 'lucide-react';

export default function PrivacyNotice() {
  const items = [
    {
      icon: Lock,
      title: "Private Processing",
      text: "Images are not retained by default."
    },
    {
      icon: Eye,
      title: "Transparent Results",
      text: "Analysis includes confidence and limitations."
    },
    {
      icon: UserCheck,
      title: "User Controlled",
      text: "You decide what is saved or downloaded."
    }
  ];

  return (
    <div className="w-full py-6 border-t border-[rgba(255,255,255,0.08)]">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)] text-[#6366F1] shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-semibold text-[#F8FAFC]">{item.title}</h4>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{item.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
