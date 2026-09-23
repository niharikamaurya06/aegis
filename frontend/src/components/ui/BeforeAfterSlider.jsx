import React, { useState } from 'react';
import { SlidersHorizontal, Eye, ShieldCheck } from 'lucide-react';

export default function BeforeAfterSlider({ originalUrl, protectedUrl }) {
  const [mode, setMode] = useState('protected'); // 'original' | 'protected' | 'visualization'
  const [sliderPos, setSliderPos] = useState(50); // percentage for split view

  return (
    <div className="w-full flex flex-col gap-3">
      {/* View Mode Controls */}
      <div className="flex items-center justify-between bg-[#0B1020] p-1.5 rounded-lg border border-[rgba(255,255,255,0.08)]">
        <span className="text-xs font-mono text-[#94A3B8] px-2 hidden sm:inline">Image Viewer:</span>
        <div className="flex items-center gap-1 w-full sm:w-auto">
          <button
            onClick={() => setMode('original')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'original'
                ? 'bg-[#151B2B] text-[#F8FAFC] border border-[rgba(255,255,255,0.12)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Original
          </button>
          <button
            onClick={() => setMode('protected')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'protected'
                ? 'bg-[#6366F1] text-white shadow-sm'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Protected
          </button>
          <button
            onClick={() => setMode('visualization')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'visualization'
                ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Protection Visualization
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
        {mode === 'original' && (
          <img src={originalUrl} alt="Original" className="object-contain w-full h-full" />
        )}

        {mode === 'protected' && (
          <img src={protectedUrl || originalUrl} alt="Protected" className="object-contain w-full h-full" />
        )}

        {mode === 'visualization' && (
          <div className="relative w-full h-full flex items-center justify-center">
            <img src={protectedUrl || originalUrl} alt="Visualization" className="object-contain w-full h-full filter contrast-125" />
            <div className="absolute inset-0 bg-indigo-500/10 mix-blend-color-dodge pointer-events-none"></div>
            <div className="absolute top-3 left-3 bg-[#0B1020]/90 backdrop-blur-md px-2.5 py-1 rounded border border-[#38BDF8]/40 text-[10px] font-mono text-[#38BDF8]">
              Exaggerated Perturbation Layer (High-Frequency Mesh)
            </div>
          </div>
        )}

        {/* Badge Overlay */}
        <div className="absolute bottom-3 left-3 bg-[#070A12]/90 backdrop-blur-md px-2.5 py-1 rounded border border-[rgba(255,255,255,0.08)] text-[11px] font-mono text-[#F8FAFC] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
          <span>{mode === 'original' ? 'Original Source' : mode === 'protected' ? 'AEGIS Protected' : 'PERTURBATION MAP'}</span>
        </div>
      </div>
    </div>
  );
}
