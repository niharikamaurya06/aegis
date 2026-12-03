import React, { useState } from 'react';
import AegisLogo from '../ui/AegisLogo';
import { Lock, Settings, X, CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';
import { getServerBaseUrl, setApiBaseUrl, checkBackendHealth } from '../../api/client';

export default function AppHeader({ activeTab, onNavigate }) {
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
      <header className="h-16 px-4 sm:px-6 bg-[#070A12] border-b border-[rgba(255,255,255,0.08)] sticky top-0 z-50 flex items-center justify-between w-full">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-lg p-1"
          >
            <AegisLogo size={24} />
            <div className="flex items-baseline gap-2">
              <span className="font-semibold text-base tracking-tight text-[#F8FAFC]">AEGIS</span>
              <span className="text-xs text-[#64748B] hidden sm:inline">Image Safety Platform</span>
            </div>
          </button>
        </div>

        {/* Center: Desktop Navigation Bar */}
        <nav className="hidden md:flex items-center gap-1 bg-[#0B1020] p-1 rounded-lg border border-[rgba(255,255,255,0.08)]">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Privacy Indicator & Backend Settings */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B1020] border border-[rgba(255,255,255,0.08)] text-[11px] font-mono text-[#34D399]">
            <Lock className="w-3 h-3 text-[#34D399]" />
            <span>Private Processing</span>
          </div>

          <button
            type="button"
            onClick={handleOpenSettings}
            aria-label="Backend Settings"
            title="Configure Backend API URL"
            className="px-2.5 h-8 rounded-md flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827] border border-[rgba(255,255,255,0.08)] transition-all"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">API</span>
          </button>
        </div>
      </header>

      {/* Backend API Configuration Modal (for GitHub Pages / Phone LAN / Remote Backend) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.12)] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Backend Server Connection</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-[#94A3B8] hover:text-[#F8FAFC] p-1"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Enter your FastAPI backend URL (for example, a hosted Render/Railway URL or your local LAN IP such as{' '}
              <code className="font-mono text-[#38BDF8]">http://192.168.1.10:8000</code> when testing from a phone).
            </p>

            <form onSubmit={handleSaveAndTest} className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono text-[#94A3B8] mb-1">BACKEND URL</label>
                <input
                  type="url"
                  required
                  value={backendUrl}
                  onChange={(e) => setBackendUrl(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="w-full rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.12)] px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {statusMsg && (
                <div
                  className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                    statusMsg.ok
                      ? 'bg-[#064E3B]/30 border-[#34D399]/40 text-[#34D399]'
                      : 'bg-[#7F1D1D]/30 border-[#F87171]/40 text-[#F87171]'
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
                  className="px-3 py-2 rounded-lg text-xs text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#151B2B] flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  disabled={testing}
                  className="btn-primary px-4 py-2 rounded-lg text-xs font-medium text-white disabled:opacity-60"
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
