import React, { useState, useEffect } from 'react';
import AppHeader from './components/layout/AppHeader';
import MobileNav from './components/layout/MobileNav';
import OverviewView from './components/views/OverviewView';
import ImmunizeView from './components/views/ImmunizeView';
import DetectView from './components/views/DetectView';
import ReportView from './components/views/ReportView';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('aegis-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('aegis-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in private browsing
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#11131B' : '#FAF8FF');
    }
  }, [isDark]);

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body transition-colors duration-theme-switch ease-theme-switch pb-16 md:pb-0">
      <AppHeader
        activeTab={activeTab}
        onNavigate={setActiveTab}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <main className="flex-1 flex flex-col">
        {activeTab === 'overview' && <OverviewView onNavigate={setActiveTab} />}
        {activeTab === 'immunize' && <ImmunizeView />}
        {activeTab === 'detect' && <DetectView onNavigateReport={() => setActiveTab('report')} />}
        {activeTab === 'report' && <ReportView />}
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hidden md:block">
        <div className="max-w-[1200px] mx-auto px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="text-body-md">AEGIS — Image protection, forensic analysis &amp; reporting</span>
          <span className="text-label-sm">Transient processing · Immunize files auto-expire after 30 minutes</span>
        </div>
      </footer>

      <MobileNav activeTab={activeTab} onNavigate={setActiveTab} />
    </div>
  );
}
