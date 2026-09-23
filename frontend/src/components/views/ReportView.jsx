import React, { useState } from 'react';
import Button from '../ui/Button';
import { submitReport, getFullUrl } from '../../api/client';
import {
  FileText,
  ShieldAlert,
  Globe,
  Download,
  Copy,
  ExternalLink,
  Info,
  Calendar,
  User,
  Link as LinkIcon,
  CheckCircle2,
  AlertCircle,
  Scale,
  ExternalLink as LinkOut
} from 'lucide-react';

export default function ReportView() {
  // Form State
  const [formData, setFormData] = useState({
    platform: 'Instagram',
    region: 'India',
    is_subject: 'Yes',
    description: '',
    content_url: '',
    account_handle: '',
    date_discovered: new Date().toISOString().split('T')[0]
  });

  // Interactive Evidence Checklist
  const [checklist, setChecklist] = useState({
    screenshot: true,
    post_url: true,
    username: true,
    timestamp: true,
    manipulated_copy: false,
    context_messages: false
  });

  // UI Hub Tabs: 'guidance' or 'document'
  const [activeRightTab, setActiveRightTab] = useState('guidance');
  const [loading, setLoading] = useState(false);
  const [reportResult, setReportResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const toggleChecklist = (key) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const checkedCount = Object.values(checklist).filter(Boolean).length;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCompileReport = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      platform: formData.platform,
      region: formData.region,
      is_subject: formData.is_subject === 'Yes',
      evidence_urls: formData.content_url ? [formData.content_url] : [],
      description: formData.description || `Unauthorized synthetic image manipulation reported on ${formData.platform}. Account handle: ${formData.account_handle || 'N/A'}. Date observed: ${formData.date_discovered}.`
    };

    try {
      const res = await submitReport(payload);
      setReportResult(res);
      setActiveRightTab('document');
    } catch (err) {
      setError(err.message || 'Report compilation failed. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const copyReportText = () => {
    const text = `FORMAL INCIDENT COMPLAINT & DEEPFAKE TAKEDOWN NOTICE
Date: ${formData.date_discovered}
Report Ref: ${reportResult?.report_id ? `AEGIS-${reportResult.report_id}` : 'AEGIS-DRAFT'}
Platform: ${formData.platform}
Jurisdiction: ${formData.region}
Subject Person: ${formData.is_subject === 'Yes' ? 'Complainant is direct subject' : 'Third-party report'}
Target Account: ${formData.account_handle || 'Unspecified'}
Content URL: ${formData.content_url || 'Unspecified'}

INCIDENT NARRATIVE:
${formData.description || 'Unauthorized digital manipulation and synthetic media publication.'}

EVIDENCE PRESERVED:
- Screenshot of post: ${checklist.screenshot ? 'VERIFIED' : 'PENDING'}
- Original Post URL: ${checklist.post_url ? 'VERIFIED' : 'PENDING'}
- Account Username: ${checklist.username ? 'VERIFIED' : 'PENDING'}
- Timestamp Logged: ${checklist.timestamp ? 'VERIFIED' : 'PENDING'}
- Manipulated Copy: ${checklist.manipulated_copy ? 'VERIFIED' : 'PENDING'}
- Context Messages: ${checklist.context_messages ? 'VERIFIED' : 'PENDING'}

Notice: Issued for legal and platform takedown compliance documentation.
`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // Platform Takedown Routes Database
  const platformRoutes = {
    Instagram: {
      route: 'Unconsented Likeness / Impersonation Portal',
      url: 'https://help.instagram.com/contact/636216573568653',
      instructions: 'Submit post URL, target handle, and screenshot evidence under Impersonation / Privacy Infringement.'
    },
    'X (formerly Twitter)': {
      route: 'Deceptive Synthetic & Manipulated Media Portal',
      url: 'https://help.twitter.com/en/safety-and-security/report-sensitive-media',
      instructions: 'Select Deceptive or Synthetic Media, provide direct post permalinks, and detail non-consensual likeness usage.'
    },
    Facebook: {
      route: 'Privacy Infringement Takedown Page',
      url: 'https://www.facebook.com/help/contact/274459462613911',
      instructions: 'File under Privacy Rights Violation, attach image proof, and submit requested profile link.'
    },
    YouTube: {
      route: 'Creator Privacy Complaint Form',
      url: 'https://www.youtube.com/reporting/privacy',
      instructions: 'File Privacy Complaint with video timestamps identifying unauthorized synthetic depiction.'
    },
    Other: {
      route: 'General Digital Abuse & Copyright Takedown',
      url: 'https://cybercrime.gov.in',
      instructions: 'File a formal cyber complaint with national authorities or host network DMCA/abuse contacts.'
    }
  };

  // Legal Information Database by Region
  const legalProvisions = {
    India: [
      { title: 'Section 66D, IT Act 2000', detail: 'Punishment for cheating by personation using computer resource (up to 3 years imprisonment).' },
      { title: 'Section 66E, IT Act 2000', detail: 'Punishment for violation of privacy (capturing/publishing private images without consent).' },
      { title: 'Section 67 & 67A, IT Act 2000', detail: 'Transmitting obscene or sexually explicit material in electronic form.' },
      { title: 'Section 318(4) & 356, BNS 2023', detail: 'Digital forgery, cheating, and criminal defamation via synthetic media.' }
    ],
    International: [
      { title: 'FBI IC3 Internet Crime Portal', detail: 'US national center for reporting online fraud, identity theft, and deepfake exploitation (ic3.gov).' },
      { title: 'Europol Cybercrime Centre (EC3)', detail: 'EU law enforcement channel for cross-border digital identity theft and harassment.' },
      { title: 'DMCA Takedown Provisions', detail: 'Section 512(c) digital copyright notice for unconsented personal image hosting removal.' }
    ]
  };

  const selectedPlatformInfo = platformRoutes[formData.platform] || platformRoutes.Instagram;
  const activeLegalItems = legalProvisions[formData.region] || legalProvisions.India;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 pb-28 md:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(255,255,255,0.08)] pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono tracking-widest text-[#F59E0B] font-semibold uppercase">
              MODULE C: REPORT & TAKEDOWN
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F59E0B]/10 text-[#F59E0B] border border-[#F59E0B]/20">
              EVIDENTIARY FRAMEWORK
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Incident Documentation & Takedown Center
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
            Preserve digital evidence, access verified platform reporting forms, and generate an official legal complaint document.
          </p>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveRightTab('guidance')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeRightTab === 'guidance'
                ? 'bg-[#111827] text-[#F8FAFC] border border-[rgba(255,255,255,0.12)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Takedown Guidance
          </button>
          <button
            onClick={() => setActiveRightTab('document')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeRightTab === 'document'
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {reportResult ? 'View Compiled PDF' : 'Document Preview'}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-[#111827] border border-[#F87171]/40 text-xs text-[#F87171] flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-[#F87171] hover:underline font-mono">Dismiss</button>
        </div>
      )}

      {/* Main 60 / 40 Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Incident Details & Evidence Builder (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleCompileReport} className="space-y-6">
            
            {/* Card 1: Incident Profile */}
            <div className="p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[rgba(255,255,255,0.06)]">
                <h2 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#2563EB]" />
                  <span>1. Incident Profile</span>
                </h2>
                <span className="text-[11px] font-mono text-[#64748B]">STEP 1 OF 2</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Platform */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Target Platform</label>
                  <select
                    name="platform"
                    value={formData.platform}
                    onChange={handleInputChange}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="X (formerly Twitter)">X (formerly Twitter)</option>
                    <option value="Facebook">Facebook</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Other">Other Platform</option>
                  </select>
                </div>

                {/* Region */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Jurisdiction / Legal Region</label>
                  <select
                    name="region"
                    value={formData.region}
                    onChange={handleInputChange}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="India">India (cybercrime.gov.in & IT Act)</option>
                    <option value="International">International (IC3 / Europol)</option>
                  </select>
                </div>

                {/* Person Shown */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Are you the person depicted?</label>
                  <div className="flex gap-4 pt-1.5">
                    {['Yes', 'No'].map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-xs text-[#F8FAFC] cursor-pointer">
                        <input
                          type="radio"
                          name="is_subject"
                          value={opt}
                          checked={formData.is_subject === opt}
                          onChange={handleInputChange}
                          className="text-[#2563EB] focus:ring-0 bg-[#0B1020] border-[rgba(255,255,255,0.2)]"
                        />
                        <span>{opt === 'Yes' ? 'Yes (Direct Victim)' : 'No (3rd Party Report)'}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Date Discovered */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Date Discovered</label>
                  <input
                    type="date"
                    name="date_discovered"
                    value={formData.date_discovered}
                    onChange={handleInputChange}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {/* URL */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Content Permalink URL</label>
                  <input
                    type="url"
                    name="content_url"
                    placeholder="https://platform.com/p/12345"
                    value={formData.content_url}
                    onChange={handleInputChange}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {/* Handle */}
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Perpetrator Account / Handle</label>
                  <input
                    type="text"
                    name="account_handle"
                    placeholder="@perpetrator_handle"
                    value={formData.account_handle}
                    onChange={handleInputChange}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8] font-medium">Incident Statement & Context</label>
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Detail how the image was generated, manipulated, or distributed without authorization..."
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full p-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#2563EB] resize-y"
                ></textarea>
              </div>
            </div>

            {/* Card 2: Evidence Preservation Checklist */}
            <div className="p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[rgba(255,255,255,0.06)]">
                <h2 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                  <span>2. Evidence Preservation Checklist</span>
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-[#94A3B8]">Preservation Rating:</span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                    checkedCount >= 5 ? 'bg-[#34D399]/20 text-[#34D399]' : 'bg-[#F59E0B]/20 text-[#F59E0B]'
                  }`}>
                    {checkedCount} / 6 Verified
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { key: 'screenshot', label: 'Timestamped screenshot of post' },
                  { key: 'post_url', label: 'Direct post permalink URL' },
                  { key: 'username', label: 'Perpetrator account handle' },
                  { key: 'timestamp', label: 'Date & time observed log' },
                  { key: 'manipulated_copy', label: 'Original / manipulated file copy' },
                  { key: 'context_messages', label: 'Context messages or direct chats' }
                ].map((item) => (
                  <label
                    key={item.key}
                    onClick={() => toggleChecklist(item.key)}
                    className="flex items-center gap-3 p-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)] cursor-pointer transition-all"
                  >
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center text-[10px] ${
                        checklist[item.key]
                          ? 'bg-[#34D399] text-[#070A12] font-bold'
                          : 'border border-[rgba(255,255,255,0.2)] bg-[#070A12]'
                      }`}
                    >
                      {checklist[item.key] ? '✓' : ''}
                    </div>
                    <span className="text-xs text-[#F8FAFC]">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Submit / Compile Action */}
            <div className="p-4 rounded-xl bg-[#0B1020] border border-[rgba(255,255,255,0.08)] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#94A3B8]">
                Clicking compile builds a formal PDF complaint document and logs evidentiary hashes.
              </div>
              <Button
                type="submit"
                variant="primary"
                icon={FileText}
                loading={loading}
                className="w-full sm:w-auto"
              >
                Compile PDF & Generate Report
              </Button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: Dynamic Guidance & Document Hub (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Hub Navigation Tabs */}
          <div className="flex bg-[#0B1020] p-1 rounded-xl border border-[rgba(255,255,255,0.08)]">
            <button
              onClick={() => setActiveRightTab('guidance')}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                activeRightTab === 'guidance'
                  ? 'bg-[#111827] text-[#F8FAFC] shadow-sm border border-[rgba(255,255,255,0.08)]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Takedown Guidance
            </button>
            <button
              onClick={() => setActiveRightTab('document')}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                activeRightTab === 'document'
                  ? 'bg-[#111827] text-[#F8FAFC] shadow-sm border border-[rgba(255,255,255,0.08)]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Official Complaint Doc {reportResult && <span className="w-2 h-2 rounded-full bg-[#34D399] inline-block ml-1"></span>}
            </button>
          </div>

          {/* RIGHT TAB A: TAKEDOWN GUIDANCE & LEGAL PROVISIONS */}
          {activeRightTab === 'guidance' && (
            <div className="space-y-5">
              
              {/* Target Platform Takedown Route */}
              <div className="p-5 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-3">
                <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-2.5">
                  <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#2563EB]" />
                    <span>{formData.platform} Takedown Portal</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#34D399] uppercase bg-[#34D399]/10 px-2 py-0.5 rounded">
                    DIRECT ROUTE
                  </span>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-medium text-[#F8FAFC]">{selectedPlatformInfo.route}</h4>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    {selectedPlatformInfo.instructions}
                  </p>
                </div>

                <a href={selectedPlatformInfo.url} target="_blank" rel="noopener noreferrer" className="block pt-1">
                  <Button size="sm" variant="outline" icon={ExternalLink} className="w-full justify-center">
                    Open {formData.platform} Reporting Form
                  </Button>
                </a>
              </div>

              {/* Statutory Provisions (India / International) */}
              <div className="p-5 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-3">
                <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-2.5">
                  <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-[#F59E0B]" />
                    <span>Statutory Provisions ({formData.region})</span>
                  </span>
                </div>

                <div className="space-y-2.5">
                  {activeLegalItems.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.04)] space-y-1">
                      <span className="text-xs font-medium text-[#F8FAFC] block">{item.title}</span>
                      <p className="text-[11px] text-[#94A3B8] leading-normal">{item.detail}</p>
                    </div>
                  ))}
                </div>

                {formData.region === 'India' && (
                  <div className="p-3 rounded-lg bg-[#2563EB]/10 border border-[#2563EB]/20 text-[11px] text-[#94A3B8] space-y-1">
                    <span className="font-semibold text-[#F8FAFC] block">National Cybercrime Reporting Portal</span>
                    <p>Official Portal: <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="text-[#2563EB] underline">cybercrime.gov.in</a> | Toll-Free Helpline: <span className="font-mono text-[#F8FAFC]">1930</span></p>
                  </div>
                )}
              </div>

              {/* Legal Disclaimer */}
              <div className="p-3 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.06)] text-[11px] text-[#64748B] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                <span>Informational guidance only. This framework does not constitute formal legal counsel.</span>
              </div>
            </div>
          )}

          {/* RIGHT TAB B: OFFICIAL COMPILED COMPLAINT DOCUMENT */}
          {activeRightTab === 'document' && (
            <div className="space-y-5">
              <div className="p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.12)] space-y-5">
                
                {/* Document Header */}
                <div className="flex justify-between items-start pb-4 border-b border-[rgba(255,255,255,0.08)]">
                  <div>
                    <span className="text-[10px] font-mono text-[#2563EB] font-semibold uppercase tracking-wider">
                      FORMAL INCIDENT RECORD
                    </span>
                    <h3 className="text-base font-bold text-[#F8FAFC] mt-0.5">
                      AI Deepfake & Takedown Complaint
                    </h3>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    reportResult
                      ? 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/30'
                      : 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30'
                  }`}>
                    {reportResult ? `ID: AEGIS-${reportResult.report_id}` : 'DRAFT PREVIEW'}
                  </span>
                </div>

                {/* Formatted Summary */}
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)] font-mono text-[11px]">
                    <div>
                      <span className="text-[#64748B] block text-[10px]">PLATFORM</span>
                      <span className="text-[#F8FAFC]">{formData.platform}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[10px]">JURISDICTION</span>
                      <span className="text-[#F8FAFC]">{formData.region}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[10px]">SUBJECT STATUS</span>
                      <span className="text-[#F8FAFC]">{formData.is_subject === 'Yes' ? 'Direct Victim' : '3rd Party'}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block text-[10px]">DATE LOGGED</span>
                      <span className="text-[#F8FAFC]">{formData.date_discovered}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[#64748B] font-mono text-[10px] uppercase">Target Handle & URL</span>
                    <p className="text-[#F8FAFC] font-mono truncate bg-[#0B1020] p-2.5 rounded border border-[rgba(255,255,255,0.06)]">
                      {formData.account_handle || 'Handle unspecified'} | {formData.content_url || 'URL unspecified'}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[#64748B] font-mono text-[10px] uppercase">Incident Narrative</span>
                    <p className="text-[#94A3B8] leading-relaxed bg-[#0B1020] p-3 rounded-lg border border-[rgba(255,255,255,0.06)] text-[11px]">
                      {formData.description || 'Unauthorized deepfake manipulation and distribution statement.'}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[#64748B] font-mono text-[10px] uppercase">Evidence Verified</span>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-[#34D399]">
                      <div>{checklist.screenshot ? '✓' : '✗'} Screenshot</div>
                      <div>{checklist.post_url ? '✓' : '✗'} Post URL</div>
                      <div>{checklist.username ? '✓' : '✗'} Account Username</div>
                      <div>{checklist.timestamp ? '✓' : '✗'} Logged Timestamp</div>
                    </div>
                  </div>
                </div>

                {/* Export & Download Actions */}
                <div className="space-y-2 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                  {reportResult?.generated_template_url ? (
                    <a
                      href={getFullUrl(reportResult.generated_template_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <Button variant="primary" icon={Download} className="w-full justify-center">
                        Download Official PDF Report
                      </Button>
                    </a>
                  ) : (
                    <Button
                      variant="primary"
                      icon={FileText}
                      loading={loading}
                      onClick={handleCompileReport}
                      className="w-full justify-center"
                    >
                      Compile Official PDF Document
                    </Button>
                  )}

                  <Button
                    variant="secondary"
                    icon={Copy}
                    onClick={copyReportText}
                    className="w-full justify-center"
                  >
                    {copied ? 'Takedown Notice Copied!' : 'Copy Text Notice'}
                  </Button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
