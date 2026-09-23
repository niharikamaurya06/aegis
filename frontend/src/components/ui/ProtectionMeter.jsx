import React from 'react';
import { Info, ShieldAlert } from 'lucide-react';

export default function ProtectionMeter({
  strength = 'MODERATE',
  similarity = '98.7%',
  mask = 'Automatic Subject Detection',
  processingTime = '1.8s'
}) {
  const getStrengthBar = () => {
    switch (strength.toUpperCase()) {
      case 'LOW':
        return { width: '33%', color: 'bg-[#F59E0B]', label: 'LOW' };
      case 'STRONG':
      case 'HIGH':
        return { width: '100%', color: 'bg-[#34D399]', label: 'STRONG' };
      default:
        return { width: '66%', color: 'bg-[#6366F1]', label: 'MODERATE' };
    }
  };

  const barInfo = getStrengthBar();

  return (
    <div className="w-full space-y-4">
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="text-[#94A3B8] font-medium">Protection Strength</span>
          <span className="font-mono font-semibold text-[#F8FAFC]">{barInfo.label}</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#0B1020] border border-[rgba(255,255,255,0.08)] overflow-hidden">
          <div className={`h-full ${barInfo.color} transition-all duration-500`} style={{ width: barInfo.width }}></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-2.5 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)]">
          <span className="text-[#64748B] block text-[11px] mb-0.5">Visual Similarity</span>
          <span className="font-mono font-semibold text-[#34D399]">{similarity}</span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)]">
          <span className="text-[#64748B] block text-[11px] mb-0.5">Processing Time</span>
          <span className="font-mono font-semibold text-[#F8FAFC]">{processingTime}</span>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)] space-y-1">
        <span className="text-[11px] font-medium text-[#94A3B8] block">Applied Protection Mask</span>
        <span className="text-xs text-[#F8FAFC]">{mask}</span>
      </div>

      <div className="flex items-start gap-2 text-[11px] text-[#94A3B8] bg-[#070A12] p-3 rounded-lg border border-[rgba(255,255,255,0.06)]">
        <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Protection effectiveness can decrease after screenshots, resizing, or heavy compression.
        </p>
      </div>
    </div>
  );
}
