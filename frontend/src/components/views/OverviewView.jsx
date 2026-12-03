import React, { useState } from 'react';
import Button from '../ui/Button';
import PrivacyNotice from '../ui/PrivacyNotice';
import {
  ShieldCheck,
  Eye,
  Shield,
  Search,
  FileWarning,
  User,
  CheckCircle,
  Lightbulb,
  ArrowRight,
  Lock,
  Smartphone
} from 'lucide-react';

const moduleGuides = [
  {
    id: 'immunize',
    category: 'PROTECTION',
    icon: Shield,
    title: '1. Immunize',
    shortDesc: 'Apply perceptual JPEG-DCT edits designed to raise the difficulty of unauthorized AI editing.',
    ctaLabel: 'Protect a photo',
    navigate: 'immunize',
    navLabel: 'Protect an Image',
    accent: 'primary',
    summary: 'Helps disrupt AI generators from using your photo to produce deepfakes before it gets misused.',
    whoFor: 'Anyone who posts photos online — especially on social media, dating apps, or professional platforms.',
    howItWorks: [
      { label: 'Upload your photo', desc: 'Select any image of yourself or someone you want to protect.' },
      { label: 'AEGIS applies subtle edits', desc: 'Bounded perturbations in JPEG-DCT space — subtle to the human eye — are embedded to raise the difficulty of unauthorized AI editing.' },
      { label: 'Download your protected image', desc: 'The output looks natural to viewers and reduces the likelihood of successful AI manipulation.' },
    ],
    outcome: 'Raises the difficulty of unauthorized AI editing. Even if someone feeds your photo into an AI generator, outputs are more likely to degrade.',
    tip: 'Immunize your profile photos before posting them online to reduce misuse risk at the source.',
  },
  {
    id: 'detect',
    category: 'FORENSICS',
    icon: Search,
    title: '2. Detect',
    shortDesc: 'Scan a suspicious image with EfficientNet-B0 and Error Level Analysis to spot editing signals.',
    ctaLabel: 'Check an image',
    navigate: 'detect',
    navLabel: 'Analyze an Image',
    accent: 'secondary',
    summary: 'Tells you if an image shows signals of AI generation or tampering — with a confidence score and visual heatmap.',
    whoFor: 'Anyone who received a suspicious photo, saw a questionable image online, or wants to inspect media authenticity.',
    howItWorks: [
      { label: 'Upload the suspicious image', desc: 'This could be a photo someone sent you, a social post, or media you want to inspect.' },
      { label: 'AEGIS scans for manipulation signals', desc: 'Two independent methods run together: an EfficientNet-B0 classifier and a Quality-90 ELA heatmap.' },
      { label: 'View your results', desc: 'You get a likelihood band, confidence percentage, and an ELA heatmap highlighting anomalous compression regions.' },
    ],
    outcome: 'Clear, honest forensic indicators you can understand — no technical background needed.',
    tip: 'If a photo feels off or edited, run it through detection before sharing or trusting it.',
  },
  {
    id: 'report',
    category: 'RESPONSE',
    icon: FileWarning,
    title: '3. Report',
    shortDesc: 'Organize screenshots, URLs, and attachments into a ready-to-file cybercrime & takedown PDF.',
    ctaLabel: 'Start a report',
    navigate: 'report',
    navLabel: 'Start a Report',
    accent: 'tertiary',
    summary: 'Helps you take action — turning your evidence into a structured cybercrime report ready to file with platforms or authorities.',
    whoFor: 'Victims of deepfake abuse, non-consensual image sharing, identity fraud, or AI-generated harassment.',
    howItWorks: [
      { label: 'Describe your incident', desc: 'Fill in what happened — the platform, suspect handle, and permalink URL.' },
      { label: 'Attach supporting evidence', desc: 'Select relevant evidence headers and attach screenshots, links, chat logs, or files with SHA-256 digests.' },
      { label: 'Download & file your PDF report', desc: 'Download your formatted cybercrime report PDF and access direct reporting portals.' },
    ],
    outcome: 'A ready-to-file cybercrime & takedown PDF — no legal background required to get started.',
    tip: 'Use the Detect module first to inspect an image, then compile your incident packet here.',
  },
];

export default function OverviewView({ onNavigate }) {
  const [activeModule, setActiveModule] = useState('immunize');
  const active = moduleGuides.find((m) => m.id === activeModule);

  return (
    <div className="max-w-[1200px] w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section flex flex-col gap-gutter-xl md:gap-section">
      {/* Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="col-span-1 lg:col-span-7 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <span className="font-mono text-label-sm tracking-wider uppercase text-light-primary dark:text-dark-primary">
              AEGIS Image Safety Platform
            </span>
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
              Protect your images. Verify what you see.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
              Perceptual immunization, EfficientNet-B0 &amp; ELA manipulation analysis, and structured cybercrime incident reporting in one calm workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <Button variant="primary" size="lg" icon={ShieldCheck} onClick={() => onNavigate('immunize')}>
              Protect an Image
            </Button>
            <Button variant="secondary" size="lg" icon={Eye} onClick={() => onNavigate('detect')}>
              Analyze an Image
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Lock className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
              <span className="text-body-md">Transient 30-minute auto-expiry</span>
            </div>
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Smartphone className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
              <span className="text-body-md">Built for desktop &amp; mobile browsers</span>
            </div>
          </div>
        </div>

        {/* Summary Status Card */}
        <div className="col-span-1 lg:col-span-5">
          <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-success text-on-success text-label-sm">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>3 Active Modules</span>
              </span>
              <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                AEGIS v1.0
              </span>
            </div>

            <div className="grid grid-cols-1 gap-gutter-sm">
              <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between">
                <div>
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface block">
                    JND-SR-DCT-Shield
                  </span>
                  <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Per-image JPEG-DCT immunization
                  </span>
                </div>
                <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">Immunize</span>
              </div>

              <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between">
                <div>
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface block">
                    EfficientNet-B0 + ELA
                  </span>
                  <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Classifier score &amp; compression heatmap
                  </span>
                </div>
                <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">Detect</span>
              </div>

              <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between">
                <div>
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface block">
                    Cybercrime Evidence Packet
                  </span>
                  <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Compiled PDF with SHA-256 &amp; attachments
                  </span>
                </div>
                <span className="font-mono text-label-sm text-warning dark:text-dark-tertiary">Report</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Three Core Services Cards */}
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Three simple tools for every photo
          </h2>
          <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No account required
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {moduleGuides.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.navigate)}
                className="text-left h-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-lg transition-colors duration-state-change ease-state-change hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <span className="w-10 h-10 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <ArrowRight className="w-5 h-5 text-light-outline dark:text-dark-outline" />
                  </div>
                  <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {m.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {m.shortDesc}
                  </p>
                </div>
                <span className="font-body text-label-lg text-light-primary dark:text-dark-primary">
                  {m.ctaLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Module Walkthrough */}
      <section className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
        <div className="p-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <div>
            <p className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              New to AEGIS?
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              How each module works
            </h2>
            <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Select a module to inspect its workflow, target users, and output.
            </p>
          </div>

          <div className="flex flex-wrap gap-gutter-sm">
            {moduleGuides.map((m) => {
              const isActive = activeModule === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveModule(m.id)}
                  className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border text-label-lg transition-colors duration-state-change ${
                    isActive
                      ? 'border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{m.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-gutter-lg flex flex-col gap-gutter-lg">
          <p className="text-body-lg text-light-on-surface dark:text-dark-on-surface font-medium">
            {active.summary}
          </p>

          <div className="flex items-start gap-gutter-md rounded p-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <User className="w-4 h-4 mt-1 shrink-0 text-light-primary dark:text-dark-primary" />
            <div>
              <p className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant mb-0.5">
                Who is this for?
              </p>
              <p className="text-body-md text-light-on-surface dark:text-dark-on-surface">{active.whoFor}</p>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <p className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Step-by-step workflow
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {active.howItWorks.map((s, i) => (
                <div
                  key={i}
                  className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs"
                >
                  <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                    STEP 0{i + 1}
                  </span>
                  <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {s.label}
                  </p>
                  <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-gutter-md rounded p-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <CheckCircle className="w-4 h-4 mt-1 shrink-0 text-success" />
            <div>
              <p className="font-mono text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant mb-0.5">
                What you&apos;ll get
              </p>
              <p className="text-body-md text-light-on-surface dark:text-dark-on-surface">{active.outcome}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-start gap-gutter-xs text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-warning dark:text-dark-tertiary" />
              <span>{active.tip}</span>
            </div>
            <Button variant="primary" icon={ArrowRight} onClick={() => onNavigate(active.navigate)}>
              {active.navLabel}
            </Button>
          </div>
        </div>
      </section>

      <PrivacyNotice />
    </div>
  );
}
