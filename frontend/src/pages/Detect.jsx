import React, { useState } from 'react';
import { detectImage, getFullUrl } from '../api/client';

export default function Detect({ onNavigateReport }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('heatmap'); // 'heatmap' | 'original'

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

  const handleRunDetection = async () => {
    if (!selectedFile) return;
    if (!navigator.onLine) {
      setError('AI Detection requires an active internet connection.');
      return;
    }

    setLoading(true);
    setProgress(15);
    setError(null);

    try {
      const res = await detectImage(selectedFile, (pct) => {
        setProgress(Math.max(15, Math.min(95, pct)));
      });
      setProgress(100);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Detection scan failed. Please check backend server.');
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
    <div className="w-full max-w-3xl mx-auto px-4 py-8 pb-32 flex flex-col gap-8">
      {/* Page Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
          <span>SIGLIP NEURAL DETECTOR + ELA HEATMAP</span>
        </div>
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
          AI Deepfake Detection
        </h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
          Upload a photo to evaluate artificial generation probabilities and inspect high-frequency JPEG error heatmaps.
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
              onClick={handleRunDetection}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Cybernetic Upload / Preview Container */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800/80 shadow-2xl relative">
        <div className="relative aspect-square sm:aspect-[4/3] w-full bg-slate-950 flex items-center justify-center overflow-hidden">
          {previewUrl ? (
            <img src={previewUrl} alt="Upload Preview" className="object-contain w-full h-full" />
          ) : (
            <div className="flex flex-col items-center gap-3 text-slate-500 p-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 mb-1">
                <span className="material-symbols-outlined text-[36px]">add_photo_alternate</span>
              </div>
              <span className="text-sm font-semibold text-slate-300">No image selected for analysis</span>
              <span className="text-xs text-slate-500">Supports JPG, PNG, WEBP (Max 15MB)</span>
            </div>
          )}

          {/* Scanning Animation Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center text-white z-20">
              <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,1)] laser-scan"></div>
              <span className="material-symbols-outlined text-[44px] text-indigo-400 animate-spin mb-3">sync</span>
              <span className="font-heading font-bold text-base text-indigo-200">Analyzing Image Features ({progress}%)...</span>
              <span className="text-xs text-slate-400 font-mono mt-1">Running SigLIP & Pillow ELA Matrix</span>
            </div>
          )}

          {/* Outcome Badge inside Image */}
          {result && (
            <div className={`absolute top-4 right-4 px-3.5 py-1.5 rounded-full flex items-center gap-2 shadow-lg border text-xs font-bold uppercase tracking-wider backdrop-blur-md ${
              result.cnn_score > 0.70
                ? 'bg-rose-950/80 text-rose-300 border-rose-500/50'
                : result.cnn_score > 0.35
                ? 'bg-amber-950/80 text-amber-300 border-amber-500/50'
                : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
            }`}>
              <span className="material-symbols-outlined filled text-[16px]">
                {result.cnn_score > 0.70 ? 'warning' : result.cnn_score > 0.35 ? 'info' : 'check_circle'}
              </span>
              <span>{result.cnn_confidence_band.split(' ')[0]}</span>
            </div>
          )}
        </div>

        {/* Action Controls Footer */}
        <div className="p-4 bg-slate-900/80 border-t border-slate-800/80 flex flex-col gap-3">
          <label className="w-full h-12 flex items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-indigo-500/60 rounded-xl font-semibold text-xs text-slate-300 hover:bg-slate-800/50 cursor-pointer transition-all">
            <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
            <span>{selectedFile ? 'Select Different Photo' : 'Choose Photo to Analyze'}</span>
            <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleFileChange} className="hidden" />
          </label>

          {selectedFile && !result && (
            <button
              onClick={handleRunDetection}
              disabled={loading}
              className="w-full h-12 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[20px]">image_search</span>
              <span>{loading ? 'Analyzing Matrix...' : 'Run Deepfake Analysis'}</span>
            </button>
          )}

          {result && (
            <button
              onClick={resetAll}
              className="w-full h-10 text-xs font-semibold text-slate-400 hover:text-white flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>Scan Another Photo</span>
            </button>
          )}
        </div>
      </div>

      {/* Results View */}
      {result && (
        <div className="flex flex-col gap-6">
          {/* Classification Confidence Meter Card */}
          <div className={`glass-card rounded-2xl p-6 border-l-4 flex flex-col gap-4 shadow-xl ${
            result.cnn_score > 0.70
              ? 'border-l-rose-500 bg-rose-950/20 border-rose-900/40'
              : result.cnn_score > 0.35
              ? 'border-l-amber-500 bg-amber-950/20 border-amber-900/40'
              : 'border-l-emerald-500 bg-emerald-950/20 border-emerald-900/40'
          }`}>
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">SigLIP Classification Result</span>
                <h2 className="font-heading text-2xl font-bold text-white mt-0.5">{result.cnn_confidence_band}</h2>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono text-slate-400">Raw Score:</span>
                <div className="font-mono font-bold text-lg text-white">{(result.cnn_score * 100).toFixed(1)}%</div>
              </div>
            </div>

            {/* Score Meter Bar */}
            <div className="space-y-1">
              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    result.cnn_score > 0.70
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                      : result.cnn_score > 0.35
                      ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(5, result.cnn_score * 100)}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>0% (Real)</span>
                <span>35% (Moderate)</span>
                <span>70% (High)</span>
                <span>100% (Fake)</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800">
              {result.explanation}
            </p>
          </div>

          {/* ELA Heatmap Viewer Card */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-indigo-400">grid_on</span>
                <h3 className="font-heading font-semibold text-white text-base">Error Level Analysis (ELA)</h3>
              </div>
              <div className="flex gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
                <button
                  onClick={() => setActiveTab('heatmap')}
                  className={`px-3 py-1 rounded-md font-semibold transition-all ${
                    activeTab === 'heatmap' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ELA Heatmap
                </button>
                <button
                  onClick={() => setActiveTab('original')}
                  className={`px-3 py-1 rounded-md font-semibold transition-all ${
                    activeTab === 'original' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Original
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Re-compresses image at JPEG quality 90 to amplify per-pixel error levels. High-luminance regions highlight potential manipulation boundaries.
            </p>

            <div className="w-full aspect-square sm:aspect-[4/3] rounded-xl overflow-hidden bg-black flex items-center justify-center border border-slate-800">
              <img
                src={activeTab === 'heatmap' ? getFullUrl(result.ela_heatmap_url) : previewUrl}
                alt="ELA View"
                className="object-contain w-full h-full"
              />
            </div>
          </div>

          {/* Fraud Takedown Trigger */}
          {result.cnn_score > 0.35 && (
            <div className="glass-panel p-6 rounded-2xl space-y-3 border-rose-900/50 bg-rose-950/10">
              <div className="flex items-center gap-2 text-rose-300 font-heading font-semibold text-sm">
                <span className="material-symbols-outlined text-rose-400">gpp_maybe</span>
                <span>Suspicious Content Flagged</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                If this image is being posted deceptively for fraud, harassment, or impersonation, compile a formal legal report PDF.
              </p>
              <button
                onClick={() => onNavigateReport && onNavigateReport()}
                className="w-full h-12 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-rose-500/20 transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">report</span>
                <span>Report Incident Now</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
