import React, { useState } from 'react';
import { Eye } from 'lucide-react';

export default function ELAViewer({ originalUrl, heatmapUrl, cnnScore = 0.87, confidenceBand = 'High likelihood' }) {
  const [activeTab, setActiveTab] = useState('ela'); // 'original' | 'ela'

  return (
    <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
          Forensic viewer
        </span>
        <div
          className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-1"
          role="group"
          aria-label="Forensic view mode"
        >
          <button
            type="button"
            onClick={() => setActiveTab('original')}
            className={`px-3 py-1 rounded-sm text-label-sm transition-colors duration-state-change ${
              activeTab === 'original'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ela')}
            className={`px-3 py-1 rounded-sm text-label-sm transition-colors duration-state-change ${
              activeTab === 'ela'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            ELA Analysis
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div className="relative w-full aspect-[4/3] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
        <img
          src={activeTab === 'ela' ? (heatmapUrl || originalUrl) : originalUrl}
          alt={activeTab === 'ela' ? 'ELA Analysis' : 'Original Image'}
          className="object-contain w-full h-full"
        />
      </div>

      <div className="flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span className="inline-flex items-center gap-gutter-xs text-body-md">
          <Eye className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
          <span>{activeTab === 'ela' ? 'Error Level Analysis (Quality 90)' : 'Original Source'}</span>
        </span>
      </div>

      {/* Analysis Signals Grid */}
      <div className="grid grid-cols-3 gap-gutter-sm">
        <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Classifier
          </span>
          <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
            {confidenceBand.split(' ')[0]}
          </span>
        </div>
        <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            ELA Matrix
          </span>
          <span className="font-mono text-mono-md text-warning dark:text-dark-tertiary">
            Analyzed
          </span>
        </div>
        <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Confidence
          </span>
          <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {(cnnScore * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Explanation Text & Caveat */}
      <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 space-y-gutter-sm">
        <h4 className="font-headline text-label-lg text-light-on-surface dark:text-dark-on-surface">
          Error Level Analysis
        </h4>
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          ELA highlights differences in compression behavior across an image. Unusual regions can indicate editing, but compression artifacts alone do not prove manipulation.
        </p>
        <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          ELA is most reliable on images that have gone through few compression cycles. Heavily compressed or previously re-saved images (e.g. screenshots, images re-uploaded multiple times) can show diffuse noise across the whole frame rather than isolating edited regions.
        </p>
      </div>
    </div>
  );
}
