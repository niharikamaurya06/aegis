import React from 'react';

export default function Home({ onNavigate }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12 pb-32">
      {/* Hero Banner Section */}
      <section className="text-center space-y-5 relative">
        {/* Glow backdrop behind hero */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-[0_0_30px_rgba(99,102,241,0.25)]">
          <svg className="w-9 h-9 stroke-indigo-400 fill-none" viewBox="0 0 24 24" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
        </div>

        <h1 className="font-heading font-extrabold text-4xl sm:text-5xl md:text-6xl text-white tracking-tight max-w-4xl mx-auto leading-tight">
          Defend Your Digital Likeness Against <span className="gradient-text-indigo">AI Exploitation</span>
        </h1>

        <p className="font-sans text-slate-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          AEGIS combines deepfake classification, error-level analysis, adversarial image immunization, and formal cybercrime report generation into a unified safety utility.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            onClick={() => onNavigate('protect')}
            className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold text-sm shadow-lg shadow-emerald-500/25 flex items-center gap-2 transition-all hover:scale-[1.02]"
          >
            <span className="material-symbols-outlined text-[20px] filled">shield</span>
            <span>Protect an Image</span>
          </button>
          <button
            onClick={() => onNavigate('detect')}
            className="px-6 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-semibold text-sm flex items-center gap-2 transition-all hover:scale-[1.02]"
          >
            <span className="material-symbols-outlined text-[20px]">search</span>
            <span>Check for Deepfakes</span>
          </button>
        </div>
      </section>

      {/* Feature Modules Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Immunization Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between items-start gap-5 transition-all duration-300 group">
          <div className="w-full flex items-center justify-between">
            <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[26px] filled">shield</span>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              Module A
            </span>
          </div>

          <div>
            <h2 className="font-heading text-xl text-white font-bold mb-2 group-hover:text-emerald-300 transition-colors">
              Image Immunization
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Applies lightweight adversarial PGD perturbation with SSIM quality guardrails to disrupt AI inpainting before sharing online.
            </p>
          </div>

          <button
            onClick={() => onNavigate('protect')}
            className="w-full mt-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-semibold text-xs py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <span>Protect Image</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* Detection Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between items-start gap-5 transition-all duration-300 group">
          <div className="w-full flex items-center justify-between">
            <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[26px] filled">search</span>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              Module B
            </span>
          </div>

          <div>
            <h2 className="font-heading text-xl text-white font-bold mb-2 group-hover:text-indigo-300 transition-colors">
              AI Deepfake Detection
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Runs SigLIP neural classification & Error Level Analysis (ELA) to expose synthetic generation & JPEG compression anomalies.
            </p>
          </div>

          <button
            onClick={() => onNavigate('detect')}
            className="w-full mt-2 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 font-semibold text-xs py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <span>Scan Photo</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* Report Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between items-start gap-5 transition-all duration-300 group">
          <div className="w-full flex items-center justify-between">
            <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[26px] filled">report</span>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">
              Module C
            </span>
          </div>

          <div>
            <h2 className="font-heading text-xl text-white font-bold mb-2 group-hover:text-rose-300 transition-colors">
              Cyber Fraud Reporting
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Compiles formal legal complaint PDFs, structures evidence checklists, and provides direct platform takedown portal shortcuts.
            </p>
          </div>

          <button
            onClick={() => onNavigate('report')}
            className="w-full mt-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold text-xs py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <span>Report Incident</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>
      </section>

      {/* Interactive Workflow Steps */}
      <section className="glass-panel rounded-2xl p-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-mono uppercase text-indigo-400 tracking-wider">End-To-End Architecture</span>
          <h2 className="font-heading text-2xl sm:text-3xl text-white font-bold">
            How AEGIS Secures Your Digital Media
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-xl p-5 space-y-3 relative border-indigo-500/20">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 font-mono font-bold text-xs flex items-center justify-center border border-indigo-500/40">
              01
            </div>
            <h3 className="font-heading font-semibold text-white text-base">Select & Upload</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Upload photos securely. All data is processed synchronously on local servers without cloud logging.
            </p>
          </div>

          <div className="glass-card rounded-xl p-5 space-y-3 relative border-emerald-500/20">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold text-xs flex items-center justify-center border border-emerald-500/40">
              02
            </div>
            <h3 className="font-heading font-semibold text-white text-base">Process & Analyze</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Run ResNet PGD perturbation, SigLIP deepfake scoring, and ELA re-compression heatmaps in real-time.
            </p>
          </div>

          <div className="glass-card rounded-xl p-5 space-y-3 relative border-rose-500/20">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 font-mono font-bold text-xs flex items-center justify-center border border-rose-500/40">
              03
            </div>
            <h3 className="font-heading font-semibold text-white text-base">Takedown & Defend</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Download immunized PNG files or file formal IT Act / IC3 legal complaint PDFs to social platforms.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
