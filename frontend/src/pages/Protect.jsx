import React, { useState } from 'react';
import { immunizeImage, getFullUrl } from '../api/client';

export default function Protect() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [previewMode, setPreviewMode] = useState('immunized'); // 'immunized' | 'original'

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setError('File size exceeds maximum 15MB limit.');
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
    }
  };

  const handleImmunize = async () => {
    if (!selectedFile) return;
    if (!navigator.onLine) {
      setError('Image Immunization requires an active internet connection.');
      return;
    }

    setLoading(true);
    setProgress(15);
    setError(null);

    try {
      const res = await immunizeImage(selectedFile, 'full-frame', (pct) => {
        setProgress(Math.max(15, Math.min(95, pct)));
      });
      setProgress(100);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Immunization process failed.');
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 pb-32 flex flex-col gap-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>ADVERSARIAL PGD PERTURBATION</span>
        </div>
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
          Image Immunization
        </h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
          Injects invisible high-frequency feature perturbations to disrupt generative AI editing while keeping SSIM quality intact.
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="glass-card bg-rose-950/40 border-rose-800/80 p-4 rounded-xl text-rose-300 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-rose-400">error</span>
            <span>{error}</span>
          </div>
          {selectedFile && (
            <button
              onClick={handleImmunize}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {!result ? (
        /* Upload State */
        <div className="flex flex-col gap-6">
          <div className="glass-card rounded-2xl p-6 border border-slate-800/80 shadow-2xl">
            <div className="w-full h-72 rounded-xl bg-slate-950 border-2 border-dashed border-slate-700/80 hover:border-emerald-500/60 transition-all flex flex-col items-center justify-center p-6 gap-3 relative group overflow-hidden">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />

              {previewUrl ? (
                <img src={previewUrl} alt="Original Preview" className="object-contain max-h-full max-w-full rounded-lg" />
              ) : (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <span className="material-symbols-outlined text-[32px]">cloud_upload</span>
                  </div>
                  <div className="text-center space-y-1">
                    <h3 className="font-heading font-semibold text-base text-white">Choose Image to Protect</h3>
                    <p className="text-xs text-slate-400">JPG, PNG, WEBP (Max 15MB)</p>
                  </div>
                </>
              )}

              {loading && (
                <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center text-white z-20">
                  <span className="material-symbols-outlined text-[44px] text-emerald-400 animate-spin mb-3">sync</span>
                  <span className="font-heading font-bold text-base text-emerald-200">Executing ResNet PGD Perturbation ({progress}%)...</span>
                  <span className="text-xs text-slate-400 font-mono mt-1">Measuring SSIM Structural Quality</span>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleImmunize}
            disabled={!selectedFile || loading}
            className="w-full h-14 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold text-base rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[22px] filled">shield</span>
            <span>{loading ? 'Immunizing Image...' : 'Immunize Image'}</span>
          </button>
        </div>
      ) : (
        /* Result State */
        <div className="flex flex-col gap-6">
          {/* Success Banner */}
          <div className="glass-card bg-emerald-950/40 border-emerald-800/80 p-5 rounded-2xl flex items-center gap-3 shadow-xl">
            <span className="material-symbols-outlined text-emerald-400 text-[28px] filled">check_circle</span>
            <div>
              <h2 className="font-heading font-bold text-lg text-emerald-200">Your Image is Immunized</h2>
              <p className="text-xs text-emerald-400/80 font-mono">Adversarial noise applied with zero visual degradation</p>
            </div>
          </div>

          {/* Interactive Preview & Toggle */}
          <div className="glass-card rounded-2xl overflow-hidden border border-slate-800/80 shadow-xl space-y-4 p-4">
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-mono text-slate-400">Preview Mode:</span>
              <div className="flex gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
                <button
                  onClick={() => setPreviewMode('immunized')}
                  className={`px-3 py-1 rounded-md font-semibold transition-all ${
                    previewMode === 'immunized' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AEGIS Protected
                </button>
                <button
                  onClick={() => setPreviewMode('original')}
                  className={`px-3 py-1 rounded-md font-semibold transition-all ${
                    previewMode === 'original' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Original
                </button>
              </div>
            </div>

            <div className="w-full aspect-[4/3] bg-slate-950 rounded-xl relative flex items-center justify-center overflow-hidden border border-slate-800">
              <img
                src={previewMode === 'immunized' ? getFullUrl(result.immunized_image_url) : previewUrl}
                alt="Protected Preview"
                className="object-contain w-full h-full"
              />
              <div className="absolute bottom-4 left-4 bg-slate-950/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800 flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-400 text-[18px] filled">verified_user</span>
                <span className="font-mono text-xs text-slate-200">{previewMode === 'immunized' ? 'Protected PNG' : 'Original Source'}</span>
              </div>
            </div>

            {/* Quality Metrics */}
            <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium">SSIM Quality Index:</span>
                <span className="font-mono font-bold text-emerald-400">{result.quality_score} / 1.0</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-medium">Processing Time:</span>
                <span className="font-mono text-slate-300">{result.processing_time_ms} ms</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
                {result.protection_strength_label}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <a
              href={getFullUrl(result.immunized_image_url)}
              download="AEGIS_Protected_Image.png"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-14 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold text-base rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">download</span>
              <span>Download Immunized Photo</span>
            </a>

            <button
              onClick={resetAll}
              className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 border border-slate-800 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              <span>Protect Another Image</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
