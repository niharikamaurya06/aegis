import React from 'react';
import { ArrowRight, ShieldCheck, Eye, FileText } from 'lucide-react';

export default function ModuleCard({
  category,
  title,
  description,
  ctaText,
  onClick,
  variant = 'protection' // 'protection' | 'forensics' | 'response'
}) {
  const getIcon = () => {
    switch (variant) {
      case 'protection':
        return <ShieldCheck className="w-5 h-5 text-[#2563EB]" />;
      case 'forensics':
        return <Eye className="w-5 h-5 text-[#38BDF8]" />;
      case 'response':
        return <FileText className="w-5 h-5 text-[#F59E0B]" />;
      default:
        return <ShieldCheck className="w-5 h-5 text-[#2563EB]" />;
    }
  };

  const renderVisualElement = () => {
    if (variant === 'protection') {
      return (
        <div className="w-full h-24 rounded-md bg-[#0B1020] border border-[rgba(255,255,255,0.06)] p-2.5 flex items-center justify-center relative overflow-hidden">
          <div className="w-full h-full border border-dashed border-[#2563EB]/40 rounded flex items-center justify-center bg-[#111827]/60">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#2563EB]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]"></span>
              <span>PROTECTION MASK ACTIVE</span>
            </div>
          </div>
        </div>
      );
    }

    if (variant === 'forensics') {
      return (
        <div className="w-full h-24 rounded-md bg-[#0B1020] border border-[rgba(255,255,255,0.06)] p-2 flex items-center gap-2">
          <div className="flex-1 h-full rounded bg-[#111827] border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
            <span className="text-[10px] font-mono text-[#94A3B8]">ORIGINAL</span>
          </div>
          <div className="text-[#38BDF8] text-xs font-mono">→</div>
          <div className="flex-1 h-full rounded bg-[#070A12] border border-[#38BDF8]/30 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-tr from-[#38BDF8]/20 via-transparent to-[#2563EB]/20"></div>
            <span className="text-[10px] font-mono text-[#38BDF8]">ELA HEATMAP</span>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-24 rounded-md bg-[#0B1020] border border-[rgba(255,255,255,0.06)] p-3 flex flex-col justify-between">
        <div className="space-y-1.5">
          <div className="h-1.5 w-1/3 bg-[#F59E0B]/40 rounded"></div>
          <div className="h-1.5 w-3/4 bg-[rgba(255,255,255,0.1)] rounded"></div>
          <div className="h-1.5 w-1/2 bg-[rgba(255,255,255,0.1)] rounded"></div>
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono text-[#94A3B8]">
          <span>FORMAL INCIDENT DRAFT</span>
          <span className="text-[#F59E0B]">READY</span>
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={onClick}
      className="aegis-card rounded-xl p-6 flex flex-col justify-between gap-5 cursor-pointer group"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="p-2 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)]">
            {getIcon()}
          </div>
          <span className="text-[10px] font-mono tracking-wider text-[#64748B] uppercase font-semibold">
            {category}
          </span>
        </div>

        <div className="space-y-1.5">
          <h3 className="font-semibold text-lg text-[#F8FAFC] tracking-tight group-hover:text-[#F8FAFC]">
            {title}
          </h3>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            {description}
          </p>
        </div>

        {renderVisualElement()}
      </div>

      <div className="flex items-center gap-1.5 text-xs font-medium text-[#2563EB] group-hover:text-[#60A5FA] pt-1">
        <span>{ctaText}</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
      </div>
    </div>
  );
}
