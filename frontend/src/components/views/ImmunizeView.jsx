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
  CheckCircle2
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
    <div className="max-w-[1200px] w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section flex flex-col gap-gutter-lg md:gap-gutter-xl">
      {/* Header */}
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-mono text-label-sm tracking-wider uppercase text-light-primary dark:text-dark-primary">
            Immunize
          </span>
          <button
            type="button"
            onClick={() => setShowHowItWorks(!showHowItWorks)}
            className="inline-flex items-center gap-gutter-xs text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <HelpCircle className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>How it works</span>
          </button>
        </div>

        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Immunize your photo
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
          Optimizes subtle JPEG-DCT perturbations designed to reduce the likelihood of successful AI editing while preserving visual quality.
        </p>
      </div>

      {/* Connectivity Notice */}
      <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center gap-gutter-sm text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <Info className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
        <span>
          Immunize requires an active connection to the AEGIS server (
          <code className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
            {getServerBaseUrl()}
          </code>
          ). Processing typically takes 30–90s.
        </span>
      </div>

      {/* How Protection Works Drawer */}
      {showHowItWorks && (
        <div className="p-gutter-lg rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low space-y-gutter-xs">
          <h4 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            How JND-SR-DCT-Shield works
          </h4>
          <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            AEGIS optimizes bounded perturbations in JPEG-DCT space using perceptual Just-Noticeable-Difference limits. This raises the difficulty of automated diffusion-based editing while keeping changes visually subtle. Protection may be reduced by screenshots or heavy recompression, and results depend on the editor pipeline.
          </p>
        </div>
      )}

      {/* Server / Network Error Banner */}
      {error && (
        <div className="p-gutter-md rounded border border-light-error/50 dark:border-dark-error/50 bg-light-error-container/50 dark:bg-dark-error-container/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md text-body-md text-light-on-error-container dark:text-dark-on-error-container">
          <div className="flex items-start gap-gutter-sm">
            {error.isNetwork ? (
              <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div className="space-y-gutter-xs">
              <p className="font-semibold">{error.message}</p>
              {error.isNetwork && (
                <p className="text-label-sm">
                  If testing on a phone, tap the <strong>API</strong> button in the header to set your laptop&apos;s LAN IP (e.g. http://192.168.x.x:8000).
                </p>
              )}
            </div>
          </div>
          {error.canRetry && (
            <Button size="sm" variant="secondary" onClick={handleImmunize} disabled={loading}>
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Workspace Area */}
      {!result ? (
        <div>
          {!selectedFile ? (
            <UploadArea onFileSelected={handleFileSelected} title="Select an image to immunize" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Left: Photo Preview + Progress */}
              <section className="col-span-1 lg:col-span-7">
                <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Selected photo
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-[220px]">
                      {selectedFile.name}
                    </span>
                  </div>

                  <div className="relative w-full aspect-[4/3] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
                    <img src={previewUrl} alt="Upload Preview" className="object-contain w-full h-full" />

                    {loading && (
                      <div className="absolute inset-0 bg-light-background/90 dark:bg-dark-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-lg text-center gap-gutter-md z-20">
                        <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {jobStatus === 'queued' ? 'Queued on server...' : `Optimizing protection... ${pct}%`}
                        </span>

                        <div className="w-full max-w-xs h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                          <div
                            className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-300"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>

                        <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Expect ~30–90 seconds while running DCT optimization.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Right: Setup & Action */}
              <section className="col-span-1 lg:col-span-5">
                <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg">
                  <header className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Immunization setup
                    </h2>
                    <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Per-image JPEG-DCT optimization against unauthorized diffusion editing.
                    </p>
                  </header>

                  <div className="flex flex-col gap-gutter-sm border-t border-b border-light-outline-variant dark:border-dark-outline-variant py-gutter-md">
                    <div className="flex items-center justify-between text-body-md">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">File</span>
                      <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface truncate max-w-[180px]">
                        {selectedFile.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-body-md">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Engine</span>
                      <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
                        JND-SR-DCT-Shield
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-body-md">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Retention</span>
                      <span className="font-mono text-mono-md text-success">Auto-deleted after 30m</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    <Button
                      variant="primary"
                      size="lg"
                      icon={ShieldCheck}
                      loading={loading}
                      onClick={handleImmunize}
                      className="w-full"
                    >
                      {loading ? `Processing (${pct}%)` : 'Immunize Photo'}
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={resetAll}
                      disabled={loading}
                      className="w-full"
                    >
                      Choose Different Image
                    </Button>
                  </div>

                  <div className="flex items-center justify-center gap-gutter-xs text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <Lock className="w-3.5 h-3.5 text-success shrink-0" />
                    <span>Processed transiently; files expire after 30 minutes.</span>
                  </div>
                </article>
              </section>
            </div>
          )}
        </div>
      ) : isRejected ? (
        /* REJECTED RESULT */
        <article className="p-gutter-lg rounded border border-light-error/50 dark:border-dark-error/50 bg-light-surface-container-lowest dark:bg-dark-surface-container-low space-y-gutter-md max-w-2xl">
          <div className="flex items-start gap-gutter-md">
            <XCircle className="w-5 h-5 text-light-error dark:text-dark-error shrink-0 mt-0.5" />
            <div className="space-y-gutter-xs">
              <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Image could not be processed
              </h3>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {result.reason || 'Please upload a valid JPEG, PNG, or WEBP image at least 64×64 pixels.'}
              </p>
              {result.protection_strength_label && (
                <p className="font-mono text-mono-md text-light-error dark:text-dark-error pt-1">
                  {result.protection_strength_label}
                </p>
              )}
            </div>
          </div>

          <Button variant="secondary" icon={RefreshCw} onClick={resetAll}>
            Choose Another Image
          </Button>
        </article>
      ) : isWeakOrFallback ? (
        /* WEAK OR FALLBACK RESULT: Show image ONLY with clear warning, never mark as protected */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="col-span-1 lg:col-span-7">
            <div className="rounded border border-warning/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg">
              <div className="relative w-full aspect-[4/3] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
                <img
                  src={result.immunized_image_url ? getFullUrl(result.immunized_image_url) : previewUrl}
                  alt="Unprotected Output"
                  className="object-contain w-full h-full"
                />
              </div>
            </div>
          </div>

          <div className="col-span-1 lg:col-span-5">
            <article className="rounded border border-warning/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-sm text-warning dark:text-dark-tertiary">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-gutter-xs">
                  <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Not effectively protected
                  </h3>
                  <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {result.protection_strength_label}
                  </p>
                  {result.reason && (
                    <p className="font-mono text-mono-md text-warning dark:text-dark-tertiary pt-1">
                      Status: {result.result_status} ({result.reason})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm">
                {result.immunized_image_url && (
                  <Button
                    variant="secondary"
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
            </article>
          </div>
        </div>
      ) : isProtectedOk ? (
        /* OK RESULT (protected: true): Show Before/After + 10x Noise Map and Download */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="col-span-1 lg:col-span-7">
            <BeforeAfterSlider
              originalUrl={previewUrl}
              protectedUrl={getFullUrl(result.immunized_image_url)}
            />
          </div>

          <div className="col-span-1 lg:col-span-5">
            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Immunization complete
                </h2>
                <span
                  role="status"
                  className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-success text-on-success text-label-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Protected</span>
                </span>
              </div>

              {/* Verbatim protection_strength_label from server */}
              <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Protection status
                </span>
                <p className="text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {result.protection_strength_label}
                </p>
              </div>

              {/* Measured Run Diagnostics */}
              {result.metrics && (
                <div className="grid grid-cols-2 gap-gutter-md">
                  {result.metrics.ssim_vs_original !== undefined && (
                    <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        SSIM vs Original
                      </span>
                      <span className="font-mono text-mono-md text-success tabular-nums">
                        {result.metrics.ssim_vs_original}
                      </span>
                    </div>
                  )}
                  {result.metrics.time_ms !== undefined && (
                    <div className="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Processing time
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {(result.metrics.time_ms / 1000).toFixed(1)}s
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-gutter-sm">
                <Button
                  variant="primary"
                  size="lg"
                  icon={Download}
                  onClick={() => handleDownload(result.immunized_image_url)}
                  className="w-full"
                >
                  Download Immunized Photo
                </Button>

                <Button variant="secondary" icon={RefreshCw} onClick={resetAll} className="w-full">
                  Protect Another Image
                </Button>
              </div>
            </article>
          </div>
        </div>
      ) : null}
    </div>
  );
}
