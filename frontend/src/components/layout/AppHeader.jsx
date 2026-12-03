import React, { useState } from 'react';
import AegisLogo from '../ui/AegisLogo';
import { Settings, X, CheckCircle2, AlertCircle, RotateCcw, Sun, Moon } from 'lucide-react';
import { getServerBaseUrl, setApiBaseUrl, checkBackendHealth } from '../../api/client';

export default function AppHeader({ activeTab, onNavigate, isDark, onToggleTheme }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [backendUrl, setBackendUrl] = useState(getServerBaseUrl());
  const [statusMsg, setStatusMsg] = useState(null);
  const [testing, setTesting] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'immunize', label: 'Immunize' },
    { id: 'detect', label: 'Detect' },
    { id: 'report', label: 'Report' }
  ];

  const handleOpenSettings = () => {
    setBackendUrl(getServerBaseUrl());
    setStatusMsg(null);
    setSettingsOpen(true);
  };

  const handleSaveAndTest = async (e) => {
    e.preventDefault();
    setTesting(true);
    setStatusMsg(null);
    setApiBaseUrl(backendUrl);
    try {
      const info = await checkBackendHealth(backendUrl);
      setStatusMsg({ ok: true, text: `Connected to ${info.service || 'AEGIS API'} (v${info.version || '1.0.0'}).` });
    } catch (err) {
      setStatusMsg({ ok: false, text: `Saved, but unreachable: ${err.message}` });
    } finally {
      setTesting(false);
    }
  };

  const handleResetDefault = () => {
    setApiBaseUrl('');
    const defaultUrl = getServerBaseUrl();
    setBackendUrl(defaultUrl);
    setStatusMsg({ ok: true, text: `Reset to default (${defaultUrl}).` });
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low transition-colors duration-theme-switch ease-theme-switch">
        <div className="max-w-[1200px] mx-auto px-gutter-md md:px-gutter-xl h-14 md:h-16 flex items-center justify-between gap-gutter-md">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded"
          >
            <AegisLogo size={18} />
            <span className="font-headline text-title-lg tracking-tight">AEGIS</span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-sm">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={`px-gutter-md py-gutter-sm rounded font-body text-label-lg transition-colors duration-state-change ease-state-change ${
                    isActive
                      ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: API Settings + Light/Dark Toggle */}
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleOpenSettings}
              aria-label="Backend Settings"
              title="Configure Backend API URL"
              className="inline-flex items-center gap-gutter-xs px-3 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-label-sm transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <Settings className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              <span>API</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark mode"
              className="inline-flex items-center gap-gutter-xs px-3 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-label-sm transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Backend API Configuration Modal (GitHub Pages / Phone LAN / Remote Backend) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <div className="w-full max-w-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg space-y-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Backend Server Connection
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-1 rounded"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enter your FastAPI backend URL (for example, a hosted backend URL or your laptop&apos;s LAN IP such as{' '}
              <code className="font-mono text-mono-md text-light-primary dark:text-dark-primary">http://192.168.1.10:8000</code> when testing from a phone).
            </p>

            <form onSubmit={handleSaveAndTest} className="space-y-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label className="text-label-sm font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                  Backend URL
                </label>
                <input
                  type="url"
                  required
                  value={backendUrl}
                  onChange={(e) => setBackendUrl(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-gutter-md py-2.5 text-mono-md font-mono text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
                />
              </div>

              {statusMsg && (
                <div
                  className={`p-3 rounded border text-body-md flex items-start gap-2 ${
                    statusMsg.ok
                      ? 'bg-success/10 border-success/40 text-success dark:text-emerald-400'
                      : 'bg-light-error-container/60 dark:bg-dark-error-container/40 border-light-error/40 dark:border-dark-error/40 text-light-on-error-container dark:text-dark-on-error-container'
                  }`}
                >
                  {statusMsg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="px-3 py-2 rounded text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  disabled={testing}
                  className="btn-primary px-4 py-2 rounded text-label-lg disabled:opacity-60"
                >
                  {testing ? 'Testing...' : 'Save & Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
