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
  CheckCircle2,
  Scale,
  Paperclip,
  X
} from 'lucide-react';

const CHECKLIST_ITEMS = [
  {
    key: 'screenshot',
    label: 'Timestamped screenshot of post',
    inputType: 'photo',
    accept: 'image/*',
    uploadLabel: 'Upload Screenshot Photo'
  },
  {
    key: 'post_url',
    label: 'Direct post permalink URL',
    inputType: 'url',
    placeholder: 'https://platform.com/p/12345'
  },
  {
    key: 'username',
    label: 'Perpetrator account handle',
    inputType: 'text',
    placeholder: '@perpetrator_handle or profile URL'
  },
  {
    key: 'timestamp',
    label: 'Date & time observed log',
    inputType: 'datetime'
  },
  {
    key: 'manipulated_copy',
    label: 'Original / manipulated file copy',
    inputType: 'file',
    accept: 'image/*,.pdf',
    uploadLabel: 'Upload Original / Manipulated File'
  },
  {
    key: 'context_messages',
    label: 'Context messages or direct chats',
    inputType: 'text_and_file',
    placeholder: 'Paste relevant message text, dates, or chat context...',
    accept: 'image/*,.pdf,.txt,.doc,.docx',
    uploadLabel: 'Upload Chat Screenshot / Doc'
  }
];

async function computeSha256(file) {
  try {
    if (window.crypto?.subtle) {
      const buf = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Ignore on non-HTTPS origins where crypto.subtle may be unavailable
  }
  return null;
}

function resizeImageToDataUrl(file, maxDim = 1200) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function ReportView() {
  const [formData, setFormData] = useState({
    platform: 'Instagram',
    region: 'India',
    is_subject: 'Yes',
    description: '',
    content_url: '',
    account_handle: '',
    date_discovered: new Date().toISOString().split('T')[0]
  });

  const [checklist, setChecklist] = useState({
    screenshot: true,
    post_url: true,
    username: true,
    timestamp: true,
    manipulated_copy: false,
    context_messages: false
  });

  // Per-header note/link and attached documents/photos
  const [evidenceInputs, setEvidenceInputs] = useState(() =>
    Object.fromEntries(CHECKLIST_ITEMS.map((item) => [item.key, { note: '', files: [] }]))
  );

  const [activeRightTab, setActiveRightTab] = useState('guidance');
  const [loading, setLoading] = useState(false);
  const [reportResult, setReportResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const toggleChecklist = (key) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
    setReportResult(null);
  };

  const handleEvidenceNoteChange = (key, value) => {
    setEvidenceInputs((prev) => ({
      ...prev,
      [key]: { ...prev[key], note: value }
    }));
    setReportResult(null);
  };

  const handleEvidenceFilesAdded = async (key, fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const processed = await Promise.all(
      incoming.map(async (file) => {
        const sha256 = await computeSha256(file);
        const isImage = file.type.startsWith('image/');
        const image_data_url = isImage ? await resizeImageToDataUrl(file) : null;
        return {
          name: file.name,
          mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size || 0,
          sha256,
          image_data_url
        };
      })
    );

    setEvidenceInputs((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        files: [...prev[key].files, ...processed]
      }
    }));
    setChecklist((prev) => ({ ...prev, [key]: true }));
    setReportResult(null);
  };

  const removeEvidenceFile = (key, idx) => {
    setEvidenceInputs((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        files: prev[key].files.filter((_, i) => i !== idx)
      }
    }));
    setReportResult(null);
  };

  const selectedEvidenceItems = CHECKLIST_ITEMS.filter((item) => checklist[item.key]).map((item) => ({
    key: item.key,
    label: item.label,
    note_or_link: (evidenceInputs[item.key]?.note || '').trim(),
    attachments: evidenceInputs[item.key]?.files || []
  }));

  const checkedCount = selectedEvidenceItems.length;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setReportResult(null);
  };

  const collectAllUrls = () => {
    const urls = [];
    if (formData.content_url?.trim()) urls.push(formData.content_url.trim());
    for (const item of selectedEvidenceItems) {
      if (item.note_or_link && /^https?:\/\//i.test(item.note_or_link)) {
        if (!urls.includes(item.note_or_link)) urls.push(item.note_or_link);
      }
    }
    return urls;
  };

  const buildReportPayload = () => ({
    platform: formData.platform,
    region: formData.region,
    is_subject: formData.is_subject === 'Yes',
    evidence_urls: collectAllUrls(),
    account_handle: formData.account_handle || undefined,
    date_discovered: formData.date_discovered || undefined,
    evidence_provided: selectedEvidenceItems.map((i) => i.label),
    evidence_details: selectedEvidenceItems.map(({ label, note_or_link, attachments }) => ({
      label,
      note_or_link: note_or_link || undefined,
      attachments
    })),
    description:
      formData.description ||
      `Unauthorized synthetic image manipulation reported on ${formData.platform}. Account handle: ${formData.account_handle || 'N/A'}. Date observed: ${formData.date_discovered}.`
  });

  const handleCompileReport = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await submitReport(buildReportPayload());
      setReportResult(res);
      setActiveRightTab('document');
    } catch (err) {
      setError(err.message || 'Report compilation failed. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const buildReportText = () => {
    const portalLine =
      formData.region === 'India'
        ? 'India - National Cyber Crime Reporting Portal (https://cybercrime.gov.in | Helpline 1930)'
        : 'International - Cybercrime Reporting Agencies (FBI IC3 / Europol EC3)';

    const evidenceLines =
      selectedEvidenceItems.length > 0
        ? selectedEvidenceItems
            .map((item) => {
              const parts = [`- ${item.label}`];
              if (item.note_or_link) parts.push(`  Details / Link: ${item.note_or_link}`);
              for (const f of item.attachments) {
                parts.push(
                  `  Attached File: ${f.name} (${(f.size_bytes / 1024).toFixed(1)} KB${f.mime_type ? `, ${f.mime_type}` : ''})${
                    f.sha256 ? ` [SHA-256: ${f.sha256.slice(0, 16)}...]` : ''
                  }`
                );
              }
              return parts.join('\n');
            })
            .join('\n')
        : '- None selected';

    const allUrls = collectAllUrls();

    return `CYBERCRIME INCIDENT REPORT - SYNTHETIC / MANIPULATED MEDIA
Prepared for Submission to Cybercrime Reporting Portal & Platform Trust/Safety

REPORT METADATA
Report Reference ID: ${reportResult?.report_id ? `AEGIS-${reportResult.report_id}` : 'AEGIS-DRAFT'}
Date Observed: ${formData.date_discovered}
Jurisdiction / Portal: ${portalLine}

1. COMPLAINANT & SUSPECT DETAILS
Complainant Capacity: ${formData.is_subject === 'Yes' ? 'Direct Victim / Person Depicted' : 'Third-Party / Authorized Reporter'}
Platform / Service Involved: ${formData.platform}
Suspect Account / Handle: ${formData.account_handle || 'Not specified'}
Reported Content URL(s): ${allUrls.length > 0 ? allUrls.join(', ') : 'Not specified'}

2. INCIDENT NARRATIVE & STATEMENT OF FACTS
${formData.description || 'Unauthorized digital manipulation and synthetic media publication.'}

3. EVIDENCE PROVIDED
${evidenceLines}

4. DECLARATION & DISCLAIMER
The complainant states that the details above are accurate to the best of their knowledge and are submitted for cybercrime investigation and content takedown review.
Disclaimer: Informational only; this document does not constitute formal legal advice.
`;
  };

  const triggerBlobDownload = (blob, filename) => {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  };

  const handleDownloadReport = async () => {
    setDownloading(true);
    setError(null);
    try {
      let result = reportResult;
      if (!result?.generated_template_url) {
        result = await submitReport(buildReportPayload());
        setReportResult(result);
      }

      if (result?.generated_template_url) {
        const fullUrl = getFullUrl(result.generated_template_url);
        const resp = await fetch(fullUrl);
        if (!resp.ok) throw new Error(`Download failed (${resp.status})`);
        const blob = await resp.blob();
        const urlName = result.generated_template_url.split('/').pop() || `AEGIS_Report_${result.report_id || 'draft'}.pdf`;
        triggerBlobDownload(blob, urlName);
        return;
      }
      throw new Error('No report file URL returned.');
    } catch {
      const textBlob = new Blob([buildReportText()], { type: 'text/plain;charset=utf-8' });
      triggerBlobDownload(textBlob, `AEGIS_Cybercrime_Report_${formData.date_discovered}.txt`);
    } finally {
      setDownloading(false);
    }
  };

  const copyReportText = () => {
    navigator.clipboard.writeText(buildReportText());
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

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
            Preserve digital evidence, attach supporting files or links, and generate an official cybercrime reporting document.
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
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleCompileReport} noValidate className="space-y-6">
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

                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8] font-medium">Content Permalink URL</label>
                  <input
                    type="text"
                    name="content_url"
                    inputMode="url"
                    autoComplete="url"
                    placeholder="https://platform.com/p/12345"
                    value={formData.content_url}
                    onChange={handleInputChange}
                    className="w-full h-10 px-3 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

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

            {/* Card 2: Evidence Provided (with per-header inputs & document/photo upload) */}
            <div className="p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[rgba(255,255,255,0.06)]">
                <h2 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                  <span>2. Evidence Provided</span>
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-[#94A3B8]">Selected:</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                      checkedCount >= 4
                        ? 'bg-[#34D399]/10 text-[#34D399]'
                        : checkedCount >= 2
                        ? 'bg-[#F59E0B]/10 text-[#F59E0B]'
                        : 'bg-[#F87171]/10 text-[#F87171]'
                    }`}
                  >
                    {checkedCount} / {CHECKLIST_ITEMS.length}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-[#94A3B8]">
                Select the evidence items you have and attach supporting links, notes, photos, or documents for each. Only selected items appear in the compiled cybercrime report.
              </p>

              <div className="space-y-3">
                {CHECKLIST_ITEMS.map((item) => {
                  const isChecked = checklist[item.key];
                  const entry = evidenceInputs[item.key] || { note: '', files: [] };

                  return (
                    <div
                      key={item.key}
                      className={`rounded-lg border transition-all ${
                        isChecked
                          ? 'bg-[#0B1020] border-[rgba(52,211,153,0.3)]'
                          : 'bg-[#0B1020]/60 border-[rgba(255,255,255,0.06)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleChecklist(item.key)}
                        className="w-full flex items-center justify-between gap-3 p-3 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 ${
                              isChecked
                                ? 'bg-[#34D399] text-[#070A12] font-bold'
                                : 'border border-[rgba(255,255,255,0.2)] bg-[#070A12]'
                            }`}
                          >
                            {isChecked ? '✓' : ''}
                          </div>
                          <span className="text-xs font-medium text-[#F8FAFC]">{item.label}</span>
                        </div>
                        {entry.files.length > 0 && (
                          <span className="text-[10px] font-mono text-[#38BDF8]">
                            {entry.files.length} file{entry.files.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </button>

                      {isChecked && (
                        <div className="px-3 pb-3 pt-2 space-y-2 border-t border-[rgba(255,255,255,0.05)]">
                          {item.inputType === 'url' && (
                            <input
                              type="url"
                              inputMode="url"
                              value={entry.note}
                              onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                              placeholder={item.placeholder}
                              className="w-full h-9 px-3 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.08)] text-xs font-mono text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB]"
                            />
                          )}

                          {item.inputType === 'text' && (
                            <input
                              type="text"
                              value={entry.note}
                              onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                              placeholder={item.placeholder}
                              className="w-full h-9 px-3 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB]"
                            />
                          )}

                          {item.inputType === 'datetime' && (
                            <input
                              type="datetime-local"
                              value={entry.note}
                              onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                              className="w-full h-9 px-3 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.08)] text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                            />
                          )}

                          {(item.inputType === 'photo' || item.inputType === 'file') && (
                            <label className="h-9 px-3 rounded-lg bg-[#151B2B] hover:bg-[#1F2937] border border-[rgba(255,255,255,0.1)] text-[11px] font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                              <Paperclip className="w-3.5 h-3.5 text-[#38BDF8]" />
                              <span>{item.uploadLabel}</span>
                              <input
                                type="file"
                                multiple
                                accept={item.accept}
                                onChange={(e) => {
                                  handleEvidenceFilesAdded(item.key, e.target.files);
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                          )}

                          {item.inputType === 'text_and_file' && (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                value={entry.note}
                                onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                                placeholder={item.placeholder}
                                className="w-full p-2.5 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.08)] text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB] resize-y"
                              />
                              <label className="h-9 px-3 rounded-lg bg-[#151B2B] hover:bg-[#1F2937] border border-[rgba(255,255,255,0.1)] text-[11px] font-medium text-[#F8FAFC] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                                <Paperclip className="w-3.5 h-3.5 text-[#38BDF8]" />
                                <span>{item.uploadLabel}</span>
                                <input
                                  type="file"
                                  multiple
                                  accept={item.accept}
                                  onChange={(e) => {
                                    handleEvidenceFilesAdded(item.key, e.target.files);
                                    e.target.value = '';
                                  }}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          )}

                          {entry.files.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {entry.files.map((f, idx) => (
                                <div
                                  key={`${f.name}-${idx}`}
                                  className="flex items-center gap-2 px-2 py-1 rounded bg-[#111827] border border-[rgba(255,255,255,0.08)] text-[11px]"
                                >
                                  {f.image_data_url && (
                                    <img
                                      src={f.image_data_url}
                                      alt={f.name}
                                      className="w-5 h-5 rounded object-cover"
                                    />
                                  )}
                                  <span className="font-mono text-[#F8FAFC] max-w-[160px] truncate">{f.name}</span>
                                  <span className="text-[#64748B] font-mono">
                                    {(f.size_bytes / 1024).toFixed(0)}KB
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeEvidenceFile(item.key, idx)}
                                    className="text-[#94A3B8] hover:text-[#F87171]"
                                    aria-label={`Remove ${f.name}`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Submit / Compile Action */}
            <div className="p-4 rounded-xl bg-[#0B1020] border border-[rgba(255,255,255,0.08)] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#94A3B8]">
                Compiles a cybercrime-portal-ready PDF including all selected evidence, links, and attached photos.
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

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-5 space-y-6">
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

          {activeRightTab === 'guidance' && (
            <div className="space-y-5">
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

                <Button
                  size="sm"
                  variant="outline"
                  icon={ExternalLink}
                  href={selectedPlatformInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full justify-center"
                >
                  Open {formData.platform} Reporting Form
                </Button>
              </div>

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

              <div className="p-3 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.06)] text-[11px] text-[#64748B] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                <span>Informational guidance only. This framework does not constitute formal legal counsel.</span>
              </div>
            </div>
          )}

          {activeRightTab === 'document' && (
            <div className="space-y-5">
              <div className="p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.12)] space-y-5">
                <div className="flex justify-between items-start pb-4 border-b border-[rgba(255,255,255,0.08)]">
                  <div>
                    <span className="text-[10px] font-mono text-[#2563EB] font-semibold uppercase tracking-wider">
                      CYBERCRIME PORTAL SUBMISSION
                    </span>
                    <h3 className="text-base font-bold text-[#F8FAFC] mt-0.5">
                      Cybercrime Incident & Synthetic Media Report
                    </h3>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      reportResult
                        ? 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/30'
                        : 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30'
                    }`}
                  >
                    {reportResult ? `ID: AEGIS-${reportResult.report_id}` : 'DRAFT PREVIEW'}
                  </span>
                </div>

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
                    <span className="text-[#64748B] font-mono text-[10px] uppercase">Evidence Provided</span>
                    {selectedEvidenceItems.length > 0 ? (
                      <ul className="space-y-2 text-[11px] bg-[#0B1020] p-3 rounded border border-[rgba(255,255,255,0.06)]">
                        {selectedEvidenceItems.map((item) => (
                          <li key={item.key} className="space-y-1">
                            <span className="font-mono text-[#34D399] block">✓ {item.label}</span>
                            {item.note_or_link && (
                              <span className="text-[#94A3B8] block pl-4 break-all">
                                {item.note_or_link}
                              </span>
                            )}
                            {item.attachments.length > 0 && (
                              <div className="pl-4 flex flex-wrap gap-1.5 pt-0.5">
                                {item.attachments.map((f, idx) => (
                                  <span
                                    key={`${f.name}-${idx}`}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#111827] border border-[rgba(255,255,255,0.08)] font-mono text-[10px] text-[#38BDF8]"
                                  >
                                    {f.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] font-mono text-[#64748B] bg-[#0B1020] p-2.5 rounded border border-[rgba(255,255,255,0.06)]">
                        No evidence items selected.
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                  <Button
                    variant="primary"
                    icon={Download}
                    loading={downloading || loading}
                    onClick={handleDownloadReport}
                    className="w-full justify-center"
                  >
                    {reportResult?.generated_template_url ? 'Download Official Report (PDF)' : 'Compile & Download Report (PDF)'}
                  </Button>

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
