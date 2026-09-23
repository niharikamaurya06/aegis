import React, { useState } from 'react';
import { Eye, Info, CheckCircle, AlertTriangle } from 'lucide-react';

export default function ELAViewer({ originalUrl, heatmapUrl, cnnScore = 0.87, confidenceBand = 'High likelihood' }) {
  const [activeTab, setActiveTab] = useState('ela'); // 'original' | 'ela'

  return (
    <div className="w-full space-y-4">
      {/* Tabs */}
      <div className="flex items-center justify-between bg-[#0B1020] p-1.5 rounded-lg border border-[rgba(255,255,255,0.08)]">
        <span className="text-xs font-mono text-[#94A3B8] px-2">Forensic Viewer:</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('original')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'original'
                ? 'bg-[#151B2B] text-[#F8FAFC] border border-[rgba(255,255,255,0.12)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Original
          </button>
          <button
            onClick={() => setActiveTab('ela')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'ela'
                ? 'bg-[#6366F1] text-white shadow-sm'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            ELA Analysis
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
        <img
          src={activeTab === 'ela' ? (heatmapUrl || originalUrl) : originalUrl}
          alt={activeTab === 'ela' ? 'ELA Analysis' : 'Original Image'}
          className="object-contain w-full h-full"
        />

        <div className="absolute bottom-3 left-3 bg-[#070A12]/90 backdrop-blur-md px-2.5 py-1 rounded border border-[rgba(255,255,255,0.08)] text-[11px] font-mono text-[#F8FAFC] flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>{activeTab === 'ela' ? 'Error Level Analysis (Quality 90)' : 'Original Source'}</span>
        </div>
      </div>

      {/* Explanation Text & Caveat */}
      <div className="p-3.5 rounded-xl bg-[#0B1020] border border-[rgba(255,255,255,0.06)] space-y-2">
        <h4 className="text-xs font-semibold text-[#F8FAFC]">Error Level Analysis</h4>
        <p className="text-xs text-[#94A3B8] leading-relaxed">
          ELA highlights differences in compression behavior across an image. Unusual regions can indicate editing, but compression artifacts alone do not prove manipulation.
        </p>
        <p className="text-[11px] text-[#94A3B8]/80 leading-relaxed pt-1 border-t border-[rgba(255,255,255,0.04)] font-sans">
          ELA is most reliable on images that have gone through few compression cycles. Heavily compressed or previously re-saved images (e.g. screenshots, images re-uploaded multiple times) can show diffuse noise across the whole frame rather than isolating edited regions.
        </p>
      </div>

      {/* Analysis Signals */}
      <div className="p-4 rounded-xl bg-[#0B1020] border border-[rgba(255,255,255,0.08)] space-y-3">
        <h4 className="text-xs font-mono text-[#94A3B8] uppercase">Analysis Signals</h4>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-2 rounded bg-[#111827] border border-[rgba(255,255,255,0.06)]">
            <span className="text-[10px] text-[#64748B] block">Classifier</span>
            <span className="font-mono font-semibold text-[#F87171]">{confidenceBand.split(' ')[0]}</span>
          </div>
          <div className="p-2 rounded bg-[#111827] border border-[rgba(255,255,255,0.06)]">
            <span className="text-[10px] text-[#64748B] block">ELA Matrix</span>
            <span className="font-mono font-semibold text-[#F59E0B]">Anomalous</span>
          </div>
          <div className="p-2 rounded bg-[#111827] border border-[rgba(255,255,255,0.06)]">
            <span className="text-[10px] text-[#64748B] block">Confidence</span>
            <span className="font-mono font-semibold text-[#F8FAFC]">{(cnnScore * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
