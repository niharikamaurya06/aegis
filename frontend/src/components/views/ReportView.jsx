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

const inputClasses =
  'w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-2.5 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary';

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
    <div className="max-w-[1200px] w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section flex flex-col gap-gutter-lg md:gap-gutter-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md pb-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-label-sm tracking-wider uppercase text-warning dark:text-dark-tertiary">
              Report &amp; Takedown
            </span>
            <span className="px-2 py-0.5 rounded-sm text-label-sm font-mono bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cybercrime Ready
            </span>
          </div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Report unauthorized use
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Preserve digital evidence, attach supporting files or links, and compile an official cybercrime reporting PDF.
          </p>
        </div>

        {/* Right Panel Switcher */}
        <div className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveRightTab('guidance')}
            className={`px-3 py-1.5 rounded-sm text-label-sm transition-colors duration-state-change ${
              activeRightTab === 'guidance'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Takedown Guidance
          </button>
          <button
            type="button"
            onClick={() => setActiveRightTab('document')}
            className={`px-3 py-1.5 rounded-sm text-label-sm transition-colors duration-state-change ${
              activeRightTab === 'document'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {reportResult ? 'View Compiled PDF' : 'Document Preview'}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-gutter-md rounded border border-light-error/50 dark:border-dark-error/50 bg-light-error-container/50 dark:bg-dark-error-container/30 text-body-md text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-between gap-gutter-md">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="font-mono text-label-sm underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 7 / 5 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* LEFT COLUMN */}
        <div className="col-span-1 lg:col-span-7">
          <form onSubmit={handleCompileReport} noValidate className="flex flex-col gap-gutter-lg">
            {/* Card 1: Incident Profile */}
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-sm">
                  <ShieldAlert className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                  <span>1. Incident profile</span>
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  STEP 1 OF 2
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Target platform
                  </label>
                  <select
                    name="platform"
                    value={formData.platform}
                    onChange={handleInputChange}
                    className={inputClasses}
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="X (formerly Twitter)">X (formerly Twitter)</option>
                    <option value="Facebook">Facebook</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Other">Other Platform</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Jurisdiction / legal region
                  </label>
                  <select
                    name="region"
                    value={formData.region}
                    onChange={handleInputChange}
                    className={inputClasses}
                  >
                    <option value="India">India (cybercrime.gov.in &amp; IT Act)</option>
                    <option value="International">International (IC3 / Europol)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Are you the person depicted?
                  </label>
                  <div className="flex flex-wrap gap-gutter-md pt-2">
                    {['Yes', 'No'].map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-gutter-xs text-body-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="is_subject"
                          value={opt}
                          checked={formData.is_subject === opt}
                          onChange={handleInputChange}
                          className="text-light-primary dark:text-dark-primary focus:ring-light-primary dark:focus:ring-dark-primary"
                        />
                        <span>{opt === 'Yes' ? 'Yes (Direct victim)' : 'No (3rd party)'}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Date discovered
                  </label>
                  <input
                    type="date"
                    name="date_discovered"
                    value={formData.date_discovered}
                    onChange={handleInputChange}
                    className={inputClasses}
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Content permalink URL
                  </label>
                  <input
                    type="text"
                    name="content_url"
                    inputMode="url"
                    autoComplete="url"
                    placeholder="https://platform.com/p/12345"
                    value={formData.content_url}
                    onChange={handleInputChange}
                    className={`${inputClasses} font-mono text-mono-md`}
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Perpetrator account / handle
                  </label>
                  <input
                    type="text"
                    name="account_handle"
                    placeholder="@perpetrator_handle"
                    value={formData.account_handle}
                    onChange={handleInputChange}
                    className={inputClasses}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Incident statement &amp; context
                </label>
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Detail how the image was generated, manipulated, or distributed without authorization..."
                  value={formData.description}
                  onChange={handleInputChange}
                  className={`${inputClasses} resize-y`}
                />
              </div>
            </div>

            {/* Card 2: Evidence Provided */}
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-sm">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span>2. Evidence Provided</span>
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm font-mono ${
                    checkedCount >= 4
                      ? 'bg-success text-on-success'
                      : checkedCount >= 2
                      ? 'bg-warning text-on-warning'
                      : 'bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error'
                  }`}
                >
                  {checkedCount} / {CHECKLIST_ITEMS.length} selected
                </span>
              </div>

              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select the evidence items you have and attach supporting links, notes, photos, or documents for each. Only selected items appear in the compiled cybercrime report.
              </p>

              <div className="flex flex-col gap-gutter-sm">
                {CHECKLIST_ITEMS.map((item) => {
                  const isChecked = checklist[item.key];
                  const entry = evidenceInputs[item.key] || { note: '', files: [] };

                  return (
                    <div
                      key={item.key}
                      className={`rounded border transition-colors duration-state-change ${
                        isChecked
                          ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleChecklist(item.key)}
                        className="w-full flex items-center justify-between gap-gutter-sm p-gutter-md text-left"
                      >
                        <div className="flex items-center gap-gutter-sm">
                          <span
                            className={`w-4 h-4 rounded-sm flex items-center justify-center text-[11px] shrink-0 ${
                              isChecked
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold'
                                : 'border border-light-outline dark:border-dark-outline'
                            }`}
                          >
                            {isChecked ? '✓' : ''}
                          </span>
                          <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                            {item.label}
                          </span>
                        </div>
                        {entry.files.length > 0 && (
                          <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                            {entry.files.length} file{entry.files.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </button>

                      {isChecked && (
                        <div className="px-gutter-md pb-gutter-md pt-gutter-sm space-y-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                          {item.inputType === 'url' && (
                            <input
                              type="url"
                              inputMode="url"
                              value={entry.note}
                              onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                              placeholder={item.placeholder}
                              className={`${inputClasses} font-mono text-mono-md`}
                            />
                          )}

                          {item.inputType === 'text' && (
                            <input
                              type="text"
                              value={entry.note}
                              onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                              placeholder={item.placeholder}
                              className={inputClasses}
                            />
                          )}

                          {item.inputType === 'datetime' && (
                            <input
                              type="datetime-local"
                              value={entry.note}
                              onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                              className={`${inputClasses} font-mono text-mono-md`}
                            />
                          )}

                          {(item.inputType === 'photo' || item.inputType === 'file') && (
                            <label className="min-h-[40px] px-gutter-md py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary text-label-sm text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-gutter-xs cursor-pointer">
                              <Paperclip className="w-4 h-4 text-light-primary dark:text-dark-primary" />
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
                            <div className="space-y-gutter-sm">
                              <textarea
                                rows={2}
                                value={entry.note}
                                onChange={(e) => handleEvidenceNoteChange(item.key, e.target.value)}
                                placeholder={item.placeholder}
                                className={`${inputClasses} resize-y`}
                              />
                              <label className="min-h-[40px] px-gutter-md py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary text-label-sm text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-gutter-xs cursor-pointer">
                                <Paperclip className="w-4 h-4 text-light-primary dark:text-dark-primary" />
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
                            <div className="flex flex-wrap gap-gutter-sm pt-1">
                              {entry.files.map((f, idx) => (
                                <div
                                  key={`${f.name}-${idx}`}
                                  className="flex items-center gap-gutter-xs px-2.5 py-1 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-label-sm"
                                >
                                  {f.image_data_url && (
                                    <img
                                      src={f.image_data_url}
                                      alt={f.name}
                                      className="w-5 h-5 rounded-sm object-cover"
                                    />
                                  )}
                                  <span className="font-mono text-light-on-surface dark:text-dark-on-surface max-w-[160px] truncate">
                                    {f.name}
                                  </span>
                                  <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                    {(f.size_bytes / 1024).toFixed(0)}KB
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeEvidenceFile(item.key, idx)}
                                    className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error"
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
            <div className="p-gutter-lg rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Compiles a cybercrime-portal-ready PDF including all selected evidence, links, and attached photos.
              </p>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                icon={FileText}
                loading={loading}
                className="w-full sm:w-auto shrink-0"
              >
                Compile PDF &amp; Generate Report
              </Button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-1 lg:col-span-5 flex flex-col gap-gutter-lg">
          {activeRightTab === 'guidance' && (
            <div className="flex flex-col gap-gutter-lg">
              <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-xs">
                    <Globe className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                    <span>{formData.platform} takedown portal</span>
                  </span>
                  <span className="font-mono text-label-sm px-2.5 py-0.5 rounded-full bg-success text-on-success">
                    Direct Route
                  </span>
                </div>

                <div className="space-y-gutter-xs">
                  <h4 className="font-headline text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {selectedPlatformInfo.route}
                  </h4>
                  <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {selectedPlatformInfo.instructions}
                  </p>
                </div>

                <Button
                  variant="secondary"
                  icon={ExternalLink}
                  href={selectedPlatformInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  Open {formData.platform} Reporting Form
                </Button>
              </article>

              <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-xs pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <Scale className="w-4 h-4 text-warning dark:text-dark-tertiary" />
                  <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Statutory provisions ({formData.region})
                  </h3>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  {activeLegalItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container space-y-1"
                    >
                      <span className="font-headline text-label-lg text-light-on-surface dark:text-dark-on-surface block">
                        {item.title}
                      </span>
                      <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {formData.region === 'India' && (
                  <div className="p-gutter-md rounded border border-light-primary/30 dark:border-dark-primary/30 bg-light-surface-container dark:bg-dark-surface-container text-body-md space-y-1">
                    <span className="font-headline text-label-lg text-light-on-surface dark:text-dark-on-surface block">
                      National Cybercrime Reporting Portal
                    </span>
                    <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Portal:{' '}
                      <a
                        href="https://cybercrime.gov.in"
                        target="_blank"
                        rel="noreferrer"
                        className="text-light-primary dark:text-dark-primary underline"
                      >
                        cybercrime.gov.in
                      </a>{' '}
                      | Helpline: <span className="font-mono text-mono-md">1930</span>
                    </p>
                  </div>
                )}
              </article>

              <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-start gap-gutter-xs">
                <Info className="w-4 h-4 text-warning dark:text-dark-tertiary shrink-0 mt-0.5" />
                <span>Informational guidance only. This document does not constitute formal legal advice.</span>
              </div>
            </div>
          )}

          {activeRightTab === 'document' && (
            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="flex justify-between items-start gap-gutter-sm pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary uppercase tracking-wider">
                    Cybercrime Portal Submission
                  </span>
                  <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    Cybercrime Incident &amp; Synthetic Media Report
                  </h3>
                </div>
                <span
                  className={`font-mono text-label-sm px-3 py-1 rounded-full shrink-0 ${
                    reportResult ? 'bg-success text-on-success' : 'bg-warning text-on-warning'
                  }`}
                >
                  {reportResult ? `AEGIS-${reportResult.report_id}` : 'Draft'}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                <div className="grid grid-cols-2 gap-gutter-sm p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-mono-md">
                  <div>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Platform
                    </span>
                    <span className="text-light-on-surface dark:text-dark-on-surface">{formData.platform}</span>
                  </div>
                  <div>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Jurisdiction
                    </span>
                    <span className="text-light-on-surface dark:text-dark-on-surface">{formData.region}</span>
                  </div>
                  <div>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Complainant
                    </span>
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {formData.is_subject === 'Yes' ? 'Direct Victim' : '3rd Party'}
                    </span>
                  </div>
                  <div>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      Date logged
                    </span>
                    <span className="text-light-on-surface dark:text-dark-on-surface">{formData.date_discovered}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Target Handle &amp; URL
                  </span>
                  <p className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface truncate bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md rounded">
                    {formData.account_handle || 'Handle unspecified'} | {formData.content_url || 'URL unspecified'}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Incident Narrative
                  </span>
                  <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md rounded">
                    {formData.description || 'Unauthorized deepfake manipulation and distribution statement.'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Evidence Provided
                  </span>
                  {selectedEvidenceItems.length > 0 ? (
                    <ul className="space-y-gutter-sm text-body-md bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md rounded">
                      {selectedEvidenceItems.map((item) => (
                        <li key={item.key} className="space-y-1">
                          <span className="font-mono text-mono-md text-success block">✓ {item.label}</span>
                          {item.note_or_link && (
                            <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant block pl-4 break-all">
                              {item.note_or_link}
                            </span>
                          )}
                          {item.attachments.length > 0 && (
                            <div className="pl-4 flex flex-wrap gap-1.5 pt-0.5">
                              {item.attachments.map((f, idx) => (
                                <span
                                  key={`${f.name}-${idx}`}
                                  className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary"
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
                    <p className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md rounded">
                      No evidence items selected.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <Button
                  variant="primary"
                  size="lg"
                  icon={Download}
                  loading={downloading || loading}
                  onClick={handleDownloadReport}
                  className="w-full"
                >
                  {reportResult?.generated_template_url ? 'Download Official Report (PDF)' : 'Compile & Download Report (PDF)'}
                </Button>

                <Button variant="secondary" icon={Copy} onClick={copyReportText} className="w-full">
                  {copied ? 'Takedown Notice Copied!' : 'Copy Text Notice'}
                </Button>
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
