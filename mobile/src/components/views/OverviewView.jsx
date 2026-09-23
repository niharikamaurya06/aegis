import React from 'react';
import Button from '../ui/Button';
import ModuleCard from '../ui/ModuleCard';
import PrivacyNotice from '../ui/PrivacyNotice';
import { ShieldCheck, Eye } from 'lucide-react';

export default function OverviewView({ onNavigate }) {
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
          <Button
            variant="primary"
            icon={ShieldCheck}
            onClick={() => onNavigate('immunize')}
          >
            Protect an Image
          </Button>

          <Button
            variant="secondary"
            icon={Eye}
            onClick={() => onNavigate('detect')}
          >
            Analyze an Image
          </Button>
        </div>
      </div>

      {/* 3-Column Responsive Module Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <ModuleCard
          category="PROTECTION"
          title="Immunize Image"
          description="Apply a visually imperceptible protection layer designed to make AI-based manipulation more difficult."
          ctaText="Protect Image"
          variant="protection"
          onClick={() => onNavigate('immunize')}
        />

        <ModuleCard
          category="FORENSICS"
          title="Detect Manipulation"
          description="Analyze an image for visual patterns associated with AI generation and manipulation."
          ctaText="Analyze Image"
          variant="forensics"
          onClick={() => onNavigate('detect')}
        />

        <ModuleCard
          category="RESPONSE"
          title="Report Manipulation"
          description="Preserve evidence and prepare structured information for platform or formal reporting."
          ctaText="Start Report"
          variant="response"
          onClick={() => onNavigate('report')}
        />
      </div>

      {/* Privacy & System Guarantees Footer Strip */}
      <PrivacyNotice />
    </div>
  );
}
