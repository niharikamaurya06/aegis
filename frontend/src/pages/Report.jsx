import React, { useState, useEffect } from 'react';
import { submitReport, getFullUrl } from '../api/client';

export default function Report() {
  const [formData, setFormData] = useState({
    platform: 'Instagram',
    region: 'India',
    is_subject: true,
    evidence_urls: '',
    description: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reportResult, setReportResult] = useState(null);

  const [cachedPlatforms, setCachedPlatforms] = useState([]);
  const [cachedLegal, setCachedLegal] = useState([]);

  useEffect(() => {
    try {
      const storedPlatforms = localStorage.getItem('aegis_cached_platform_links');
      const storedLegal = localStorage.getItem('aegis_cached_legal_info');
      if (storedPlatforms) setCachedPlatforms(JSON.parse(storedPlatforms));
      if (storedLegal) setCachedLegal(JSON.parse(storedLegal));
    } catch (e) {
      console.warn("Could not load cached report data", e);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.description.trim()) {
      setError('Please provide a description of the incident.');
      return;
    }

    setLoading(true);
    setError(null);

    const evidenceArray = formData.evidence_urls
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const payload = {
      platform: formData.platform,
      region: formData.region,
      is_subject: formData.is_subject,
      evidence_urls: evidenceArray,
      description: formData.description
    };

    try {
      const res = await submitReport(payload);
      setReportResult(res);
      if (res.platform_links) setCachedPlatforms(res.platform_links);
      if (res.legal_info) setCachedLegal(res.legal_info);
    } catch (err) {
      setError(err.message || 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setReportResult(null);
    setError(null);
    setFormData({
      platform: 'Instagram',
      region: 'India',
      is_subject: true,
      evidence_urls: '',
      description: ''
    });
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 pb-32 flex flex-col gap-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>
          <span>FORMAL TAKEDOWN & CYBERCRIME DOCUMENTATION</span>
        </div>
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
          Report Suspected Fraud
        </h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
          Generate official formal complaint PDFs, review evidence checklists, and access direct social platform takedown channels.
        </p>
      </div>

      {error && (
        <div className="glass-card bg-rose-950/40 border-rose-800/80 p-4 rounded-xl text-rose-300 text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-rose-400">error</span>
          <span>{error}</span>
        </div>
      )}

      {!reportResult ? (
        /* Intake Form */
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 border border-slate-800/80 shadow-2xl space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-300">
              Target Social Platform
            </label>
            <select
              name="platform"
              value={formData.platform}
              onChange={handleChange}
              className="w-full h-12 px-4 rounded-xl border border-slate-700 bg-slate-900 text-slate-100 font-sans text-sm focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none"
            >
              <option value="Instagram">Instagram</option>
              <option value="X (formerly Twitter)">X (formerly Twitter)</option>
              <option value="Facebook">Facebook</option>
              <option value="YouTube">YouTube</option>
              <option value="WhatsApp / Messaging">WhatsApp / Messaging</option>
              <option value="Other / Web">Other Platform / Web</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-300">
              Jurisdiction / Region
            </label>
            <select
              name="region"
              value={formData.region}
              onChange={handleChange}
              className="w-full h-12 px-4 rounded-xl border border-slate-700 bg-slate-900 text-slate-100 font-sans text-sm focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none"
            >
              <option value="India">India (cybercrime.gov.in & IT Act 2000)</option>
              <option value="International">International (IC3 / Europol / Generic)</option>
            </select>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <input
              type="checkbox"
              id="is_subject"
              name="is_subject"
              checked={formData.is_subject}
              onChange={handleChange}
              className="w-5 h-5 rounded border-slate-700 bg-slate-900 text-rose-500 focus:ring-rose-500"
            />
            <label htmlFor="is_subject" className="text-xs text-slate-300 cursor-pointer">
              I am the direct subject of the image manipulation or impersonation
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-300">
              Evidence Links (One per line)
            </label>
            <textarea
              name="evidence_urls"
              rows={3}
              value={formData.evidence_urls}
              onChange={handleChange}
              placeholder="https://instagram.com/p/xxx&#10;https://x.com/user/status/123"
              className="w-full p-3 rounded-xl border border-slate-700 bg-slate-900 text-slate-100 font-mono text-xs focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none"
            ></textarea>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-300">
              Incident Description *
            </label>
            <textarea
              name="description"
              required
              rows={4}
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe how the deepfake or manipulated image was posted, who posted it, and the fraud or harm caused..."
              className="w-full p-3 rounded-xl border border-slate-700 bg-slate-900 text-slate-100 font-sans text-xs focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none"
            ></textarea>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 mt-2 bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-semibold text-base rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">description</span>
            <span>{loading ? 'Compiling Legal Report PDF...' : 'Generate Formal Report PDF'}</span>
          </button>
        </form>
      ) : (
        /* Report Results */
        <div className="flex flex-col gap-6">
          {/* PDF Download Card */}
          <div className="glass-card bg-emerald-950/40 border-emerald-800/80 p-6 rounded-2xl space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-emerald-400 text-[32px] filled">check_circle</span>
              <div>
                <h2 className="font-heading font-bold text-xl text-white">Formal Report Generated</h2>
                <span className="text-xs text-emerald-400 font-mono">Reference ID: AEGIS-{reportResult.report_id}</span>
              </div>
            </div>

            <a
              href={getFullUrl(reportResult.generated_template_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-14 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">download</span>
              <span>Download Incident Complaint PDF</span>
            </a>
          </div>

          {/* Evidence Checklist */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-white font-heading font-bold text-base">
              <span className="material-symbols-outlined text-indigo-400">checklist</span>
              <span>Recommended Evidence Checklist</span>
            </div>
            <ul className="space-y-2.5">
              {reportResult.evidence_checklist.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs text-slate-300">
                  <span className="material-symbols-outlined text-indigo-400 text-[18px]">check_box</span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Official Takedown Portals */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-white font-heading font-bold text-base">
              <span className="material-symbols-outlined text-rose-400">open_in_new</span>
              <span>Official Platform Reporting Portals</span>
            </div>
            <div className="space-y-3">
              {(reportResult.platform_links || cachedPlatforms).map((platform, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 hover:border-slate-700 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-sm text-white">{platform.name}</span>
                    <a
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <span>Open Takedown Form</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_outward</span>
                    </a>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{platform.instructions}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Legal Info */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-white font-heading font-bold text-base">
              <span className="material-symbols-outlined text-amber-400">gavel</span>
              <span>Legal Provisions & Regulatory Framework</span>
            </div>
            <div className="space-y-2.5">
              {(reportResult.legal_info || cachedLegal).map((info, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="font-heading font-bold text-xs text-indigo-300">{info.title}</span>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{info.details}</p>
                </div>
              ))}
            </div>
            <span className="text-[11px] text-slate-500 italic block pt-1">
              Notice: Information provided is for incident reporting and documentation purposes only, not formal legal advice.
            </span>
          </div>

          <button
            onClick={resetForm}
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 border border-slate-800 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            <span>Create Another Incident Report</span>
          </button>
        </div>
      )}
    </div>
  );
}
