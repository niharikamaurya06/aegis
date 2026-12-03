import React, { useState } from 'react';
import Button from '../ui/Button';
import PrivacyNotice from '../ui/PrivacyNotice';
import { ShieldCheck, Eye, Shield, Search, FileWarning, User, CheckCircle, Lightbulb, ArrowRight } from 'lucide-react';

const moduleGuides = [
  {
    id: 'immunize',
    category: 'PROTECTION',
    icon: Shield,
    title: 'Immunize Image',
    navigate: 'immunize',
    navLabel: 'Protect an Image',
    color: 'blue',
    summary: 'Helps disrupt AI generators from using your photo to produce deepfakes before it gets misused.',
    whoFor: 'Anyone who posts photos online — especially on social media, dating apps, or professional platforms.',
    howItWorks: [
      { label: 'Upload your photo', desc: 'Select any image of yourself or someone you want to protect.' },
      { label: 'AEGIS applies invisible edits', desc: 'Tiny pixel-level changes — invisible to the human eye — are embedded into the image that confuse AI deepfake generators.' },
      { label: 'Download your protected image', desc: 'The output looks identical to the original and reduces the likelihood of successful AI manipulation.' },
    ],
    outcome: 'Raises the difficulty of unauthorized AI editing. Even if someone feeds your photo into an AI generator, outputs are more likely to be distorted.',
    tip: 'Immunize your profile photos before posting them online to reduce misuse risk at the source.',
  },
  {
    id: 'detect',
    category: 'FORENSICS',
    icon: Search,
    title: 'Detect Manipulation',
    navigate: 'detect',
    navLabel: 'Analyze an Image',
    color: 'cyan',
    summary: 'Tells you if an image has been AI-generated or tampered with — with a confidence score and visual evidence.',
    whoFor: 'Anyone who received a suspicious photo, saw a fake image online, or wants to verify if media is authentic.',
    howItWorks: [
      { label: 'Upload the suspicious image', desc: 'This could be a photo someone sent you, a news image, or content you found online.' },
      { label: 'AEGIS scans for manipulation signals', desc: 'Two independent methods run in parallel: an AI classifier that detects synthetic faces, and a compression heatmap that reveals edited regions.' },
      { label: 'View your results', desc: 'You get a Real / Fake verdict, a confidence percentage, and a highlighted heatmap showing exactly which parts of the image look suspicious.' },
    ],
    outcome: 'Clear, honest results you can understand — no technical background needed.',
    tip: 'If a photo looks "too perfect" or feels off, run it through detection before sharing or trusting it.',
  },
  {
    id: 'report',
    category: 'RESPONSE',
    icon: FileWarning,
    title: 'Report Manipulation',
    navigate: 'report',
    navLabel: 'Start a Report',
    color: 'amber',
    summary: 'Helps you take action — turning your evidence into a structured report ready to file with platforms or authorities.',
    whoFor: 'Victims of deepfake abuse, non-consensual image sharing, identity fraud, or AI-generated harassment.',
    howItWorks: [
      { label: 'Describe your incident', desc: 'Fill in what happened — the platform, the type of abuse, and any evidence you have (URLs, screenshots, detection results).' },
      { label: 'AEGIS builds your case file', desc: 'A structured incident report is automatically generated with an evidence checklist organized for platform submission or formal reporting.' },
      { label: 'Download & file your report', desc: 'Download the report and get direct links to reporting portals for major platforms (Instagram, Twitter/X, Google, etc.).' },
    ],
    outcome: 'A ready-to-file report — no legal knowledge required to get started.',
    tip: 'Use the detection module first to generate evidence, then bring it straight into reporting.',
  },
];

const colorTokens = {
  blue: {
    tab: 'bg-[#2563EB]/15 text-[#60A5FA] border-[#2563EB]/40 ring-[#2563EB]/30',
    tabInactive: 'text-[#64748B] border-[#1E293B] hover:text-[#94A3B8] hover:border-[#334155]',
    step: 'bg-[#2563EB]/10 border-[#2563EB]/30 text-[#60A5FA]',
    divider: 'border-[#2563EB]/15',
    banner: 'bg-[#2563EB]/8 border-[#2563EB]/20 text-[#93C5FD]',
    icon: 'text-[#60A5FA]',
    cta: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
  },
  cyan: {
    tab: 'bg-[#0891B2]/15 text-[#22D3EE] border-[#0891B2]/40 ring-[#0891B2]/30',
    tabInactive: 'text-[#64748B] border-[#1E293B] hover:text-[#94A3B8] hover:border-[#334155]',
    step: 'bg-[#0891B2]/10 border-[#0891B2]/30 text-[#22D3EE]',
    divider: 'border-[#0891B2]/15',
    banner: 'bg-[#0891B2]/8 border-[#0891B2]/20 text-[#67E8F9]',
    icon: 'text-[#22D3EE]',
    cta: 'bg-[#0891B2] hover:bg-[#0E7490] text-white',
  },
  amber: {
    tab: 'bg-[#D97706]/15 text-[#FCD34D] border-[#D97706]/40 ring-[#D97706]/30',
    tabInactive: 'text-[#64748B] border-[#1E293B] hover:text-[#94A3B8] hover:border-[#334155]',
    step: 'bg-[#D97706]/10 border-[#D97706]/30 text-[#FCD34D]',
    divider: 'border-[#D97706]/15',
    banner: 'bg-[#D97706]/8 border-[#D97706]/20 text-[#FDE68A]',
    icon: 'text-[#FCD34D]',
    cta: 'bg-[#D97706] hover:bg-[#B45309] text-white',
  },
};

export default function OverviewView({ onNavigate }) {
  const [activeModule, setActiveModule] = useState('immunize');
  const active = moduleGuides.find(m => m.id === activeModule);
  const c = colorTokens[active.color];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10 pb-28 md:pb-12">
      {/* Compact Application Hero Header */}
      <div className="space-y-4 max-w-3xl">
        <span className="text-[11px] font-mono tracking-widest text-[#2563EB] font-semibold uppercase">
          AEGIS
        </span>

        <h1 className="text-3xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight leading-tight">
          Protect your images.<br />
          <span className="text-[#94A3B8]">Verify what you see.</span>
        </h1>

        <p className="text-sm text-[#94A3B8] max-w-xl leading-relaxed">
          Protection, forensic analysis, and reporting tools for manipulated digital imagery.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button variant="primary" icon={ShieldCheck} onClick={() => onNavigate('immunize')}>
            Protect an Image
          </Button>
          <Button variant="secondary" icon={Eye} onClick={() => onNavigate('detect')}>
            Analyze an Image
          </Button>
        </div>
      </div>


      {/* ── What Each Module Does ── */}
      <div className="rounded-2xl border border-[#1E293B] bg-[#0D1117] overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-5 border-b border-[#1E293B] space-y-4">
          <div>
            <p className="text-[10px] font-mono tracking-widest text-[#475569] uppercase mb-1">New to AEGIS?</p>
            <h2 className="text-xl font-bold text-[#F8FAFC]">What Each Module Does</h2>
            <p className="text-sm text-[#64748B] mt-1 max-w-lg">
              Select a module to learn exactly how it works, who it's for, and what you'll get.
            </p>
          </div>

          {/* Tab switcher */}
          <div className="flex flex-wrap gap-2">
            {moduleGuides.map((m) => {
              const mc = colorTokens[m.color];
              const isActive = activeModule === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveModule(m.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all duration-200
                    ${isActive
                      ? `${mc.tab} ring-1 scale-[1.02]`
                      : `bg-transparent ${mc.tabInactive}`
                    }`}
                >
                  <Icon size={14} />
                  <span>{m.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active module detail */}
        <div className="p-6 space-y-5">
          {/* Summary */}
          <p className="text-[#CBD5E1] text-sm leading-relaxed font-medium">
            {active.summary}
          </p>

          {/* Who it's for */}
          <div className={`flex items-start gap-3 rounded-xl px-4 py-3 border ${c.banner}`}>
            <User size={15} className="mt-0.5 shrink-0 opacity-70" />
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider opacity-50 mb-0.5">Who is this for?</p>
              <p className="text-sm leading-relaxed">{active.whoFor}</p>
            </div>
          </div>

          {/* Step-by-step */}
          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#475569]">How It Works</p>
            <div className="space-y-0">
              {active.howItWorks.map((s, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`shrink-0 w-6 h-6 rounded-md border ${c.step} font-mono font-bold text-[10px] flex items-center justify-center mt-3`}>
                      {i + 1}
                    </div>
                    {i < active.howItWorks.length - 1 && (
                      <div className={`w-px flex-1 min-h-[12px] border-l ${c.divider} my-1`} />
                    )}
                  </div>
                  <div className={`flex-1 py-3 ${i < active.howItWorks.length - 1 ? '' : ''}`}>
                    <p className="text-[#F8FAFC] text-sm font-semibold leading-snug">{s.label}</p>
                    <p className="text-[#64748B] text-xs leading-relaxed mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Outcome */}
          <div className={`flex items-start gap-3 rounded-xl px-4 py-3 border ${c.banner}`}>
            <CheckCircle size={15} className="mt-0.5 shrink-0 opacity-70" />
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider opacity-50 mb-0.5">What You'll Get</p>
              <p className="text-sm leading-relaxed">{active.outcome}</p>
            </div>
          </div>

          {/* Tip + CTA row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-start gap-2 text-xs text-[#475569] max-w-sm">
              <Lightbulb size={13} className={`shrink-0 mt-0.5 ${c.icon} opacity-70`} />
              <span>{active.tip}</span>
            </div>
            <button
              onClick={() => onNavigate(active.navigate)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all hover:scale-[1.02] ${c.cta}`}
            >
              <span>{active.navLabel}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Understated Privacy & Trust Strip */}
      <PrivacyNotice />
    </div>
  );
}
