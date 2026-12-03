import React, { useState } from 'react';
import UploadArea from '../ui/UploadArea';
import BeforeAfterSlider from '../ui/BeforeAfterSlider';
import Button from '../ui/Button';
import { immunizeImage, getFullUrl, getServerBaseUrl } from '../../api/client';
import {
  ShieldCheck,
  Download,
  RefreshCw,
  HelpCircle,
  AlertTriangle,
  WifiOff,
  Lock,
  Info,
  XCircle,
} from 'lucide-react';

export default function ImmunizeView() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [jobStatus, setJobStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const handleFileSelected = (file) => {
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
    setProgress(0);
    setJobStatus(null);
  };

  const handleImmunize = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setProgress(0);
    setJobStatus('queued');
    setError(null);
    setResult(null);

    try {
      const job = await immunizeImage(selectedFile, {
        onProgress: (p, st) => {
          setProgress(Math.max(0, Math.min(1, p)));
          setJobStatus(st);
        },
      });

      if (job.status === 'failed') {
        setError({
          message: `Immunization job failed${job.reason ? ` (${job.reason})` : ''}. Please retry.`,
          canRetry: true,
        });
      } else {
        setResult(job);
      }
    } catch (err) {
      setError({
        message: err.message || "Can't reach server. Please check your connection and retry.",
        isNetwork: Boolean(err.isNetworkError || err.isTimeout),
        canRetry: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (imageUrl) => {
    const full = getFullUrl(imageUrl);
    try {
      const res = await fetch(full);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'AEGIS_Immunized_Photo.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(full, '_blank', 'noopener,noreferrer');
    }
  };

  const resetAll = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setProgress(0);
    setJobStatus(null);
  };

  const pct = Math.round(progress * 100);
  const isProtectedOk = Boolean(result && result.result_status === 'ok' && result.protected === true);
  const isWeakOrFallback = Boolean(result && (result.result_status === 'weak' || result.result_status === 'fallback'));
  const isRejected = Boolean(result && result.result_status === 'rejected');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 pb-28 md:pb-12">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono tracking-widest text-[#2563EB] font-semibold uppercase">
            IMMUNIZE
          </span>
          <button
            onClick={() => setShowHowItWorks(!showHowItWorks)}
            className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1 focus:outline-none"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>How it works</span>
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
          Apply perceptual protection before sharing.
        </h1>
        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          Optimizes subtle JPEG-DCT perturbations designed to reduce the likelihood of successful AI editing while preserving visual quality.
        </p>
      </div>

      {/* Connectivity Notice */}
      <div className="px-4 py-2.5 rounded-xl bg-[#0B1020] border border-[rgba(255,255,255,0.08)] flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
          <span>
            Immunize requires an active connection to the AEGIS server ({getServerBaseUrl()}). Processing typically takes 30–90s.
          </span>
        </div>
      </div>

      {/* How Protection Works Drawer */}
      {showHowItWorks && (
        <div className="p-4 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-2 text-xs text-[#94A3B8]">
          <h4 className="font-semibold text-[#F8FAFC]">How JND-SR-DCT-Shield Works</h4>
          <p className="leading-relaxed">
            AEGIS optimizes bounded perturbations in JPEG-DCT space using perceptual Just-Noticeable-Difference limits. This raises the difficulty of automated diffusion-based editing while keeping changes visually subtle. Protection may be reduced by screenshots or heavy recompression, and results depend on the editor pipeline.
          </p>
        </div>
      )}

      {/* Server / Network Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-[#111827] border border-[#F87171]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#F87171]">
          <div className="flex items-start gap-2.5">
            {error.isNetwork ? (
              <WifiOff className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-medium">{error.message}</p>
              {error.isNetwork && (
                <p className="text-[11px] text-[#94A3B8]">
                  If testing on a phone, tap the <strong>API</strong> button in the top-right header to set your laptop&apos;s LAN IP (e.g. http://192.168.x.x:8000).
                </p>
              )}
            </div>
          </div>
          {error.canRetry && (
            <Button size="sm" variant="outline" onClick={handleImmunize} disabled={loading}>
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Workspace Area */}
      {!result ? (
        <div className="space-y-6">
          {!selectedFile ? (
            <UploadArea onFileSelected={handleFileSelected} title="Select an image to immunize" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Preview + Progress Overlay */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
                  <img src={previewUrl} alt="Upload Preview" className="object-contain w-full h-full" />

                  {loading && (
                    <div className="absolute inset-0 bg-[#070A12]/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4 z-20">
                      <span className="text-xs font-mono font-medium text-[#F8FAFC]">
                        {jobStatus === 'queued' ? 'Queued on server...' : `Optimizing protection... ${pct}%`}
                      </span>

                      {/* Real Progress Bar from server progress (0-1) */}
                      <div className="w-full max-w-xs h-2.5 rounded-full bg-[#111827] border border-[rgba(255,255,255,0.12)] overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB] transition-all duration-300"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>

                      <span className="text-[11px] text-[#94A3B8]">
                        Expect ~30–90 seconds while running DCT optimization.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Controls Panel */}
              <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-5">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">Immunization Setup</h3>

                <div className="space-y-3 text-xs text-[#94A3B8]">
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Selected File:</span>
                    <span className="font-mono text-[#F8FAFC] truncate max-w-[180px]">
                      {selectedFile.name}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Engine:</span>
                    <span className="font-mono text-[#F8FAFC]">JND-SR-DCT-Shield</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Retention:</span>
                    <span className="font-mono text-[#34D399]">Auto-deleted after 30m</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    variant="primary"
                    icon={ShieldCheck}
                    loading={loading}
                    onClick={handleImmunize}
                    className="w-full"
                  >
                    {loading ? `Processing (${pct}%)` : 'Apply Protection'}
                  </Button>

                  <Button
                    variant="ghost"
                    onClick={resetAll}
                    disabled={loading}
                    className="w-full text-xs"
                  >
                    Choose Different Image
                  </Button>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B] pt-1">
                  <Lock className="w-3 h-3 text-[#34D399]" />
                  <span>Processed transiently; files expire after 30 minutes.</span>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : isRejected ? (
        /* REJECTED RESULT */
        <div className="p-6 rounded-xl bg-[#111827] border border-[#F87171]/40 space-y-4 max-w-2xl">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Image Could Not Be Processed</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                {result.reason || 'Please upload a valid JPEG, PNG, or WEBP image at least 64×64 pixels.'}
              </p>
              {result.protection_strength_label && (
                <p className="text-xs font-mono text-[#F87171] pt-1">{result.protection_strength_label}</p>
              )}
            </div>
          </div>

          <Button variant="outline" icon={RefreshCw} onClick={resetAll}>
            Choose Another Image
          </Button>
        </div>
      ) : isWeakOrFallback ? (
        /* WEAK OR FALLBACK RESULT: Show image ONLY with clear warning, never mark as protected */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[#F59E0B]/40 flex items-center justify-center">
              <img
                src={result.immunized_image_url ? getFullUrl(result.immunized_image_url) : previewUrl}
                alt="Unprotected Output"
                className="object-contain w-full h-full"
              />
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[#F59E0B]/40 space-y-5">
            <div className="flex items-start gap-2.5 text-[#F59E0B]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#F8FAFC]">Not Effectively Protected</h3>
                <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                  {result.protection_strength_label}
                </p>
                {result.reason && (
                  <p className="text-[11px] font-mono text-[#F59E0B] mt-2">
                    Status: {result.result_status} ({result.reason})
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              {result.immunized_image_url && (
                <Button
                  variant="outline"
                  icon={Download}
                  onClick={() => handleDownload(result.immunized_image_url)}
                  className="w-full"
                >
                  Download Image Anyway
                </Button>
              )}
              <Button variant="primary" icon={RefreshCw} onClick={resetAll} className="w-full">
                Try Another Image
              </Button>
            </div>
          </div>
        </div>
      ) : isProtectedOk ? (
        /* OK RESULT (protected: true): Show Before/After view and Download button */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <BeforeAfterSlider
              originalUrl={previewUrl}
              protectedUrl={getFullUrl(result.immunized_image_url)}
            />
          </div>

          <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Immunization Complete</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/30">
                PROTECTED
              </span>
            </div>

            {/* Verbatim protection_strength_label from server */}
            <div className="p-3 rounded-lg bg-[#070A12] border border-[rgba(255,255,255,0.06)] text-xs space-y-1">
              <span className="text-[11px] font-medium text-[#38BDF8] block">Protection Status</span>
              <p className="leading-relaxed text-[#F8FAFC]">{result.protection_strength_label}</p>
            </div>

            {/* Measured Run Diagnostics (no hardcoded robustness claims) */}
            {result.metrics && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                {result.metrics.ssim_vs_original !== undefined && (
                  <div className="p-2.5 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)]">
                    <span className="text-[#64748B] block text-[11px] mb-0.5">SSIM vs Original</span>
                    <span className="font-mono font-semibold text-[#34D399]">
                      {result.metrics.ssim_vs_original}
                    </span>
                  </div>
                )}
                {result.metrics.time_ms !== undefined && (
                  <div className="p-2.5 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.06)]">
                    <span className="text-[#64748B] block text-[11px] mb-0.5">Processing Time</span>
                    <span className="font-mono font-semibold text-[#F8FAFC]">
                      {(result.metrics.time_ms / 1000).toFixed(1)}s
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <Button
                variant="primary"
                icon={Download}
                onClick={() => handleDownload(result.immunized_image_url)}
                className="w-full"
              >
                Download Immunized Image
              </Button>

              <Button variant="outline" icon={RefreshCw} onClick={resetAll} className="w-full">
                Protect Another Image
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
