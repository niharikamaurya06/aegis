import React, { useState } from 'react';
import UploadArea from '../ui/UploadArea';
import ConfidenceMeter from '../ui/ConfidenceMeter';
import ELAViewer from '../ui/ELAViewer';
import Button from '../ui/Button';
import { detectImage, getFullUrl } from '../../api/client';
import { Eye, FileText, RefreshCw, AlertTriangle } from 'lucide-react';

export default function DetectView({ onNavigateReport }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelected = (file) => {
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  };

  const handleRunDetection = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);

    try {
      const res = await detectImage(selectedFile);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Detection analysis failed. Please check backend service.');
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="max-w-[1200px] w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section flex flex-col gap-gutter-lg md:gap-gutter-xl">
      {/* Header */}
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-mono text-label-sm tracking-wider uppercase text-light-primary dark:text-dark-primary">
          Detect
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Detect &amp; inspect an image
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
          Inspect visual patterns associated with AI-generated or modified imagery using EfficientNet-B0 and Error Level Analysis.
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-gutter-md rounded border border-light-error/50 dark:border-dark-error/50 bg-light-error-container/50 dark:bg-dark-error-container/30 flex items-center justify-between gap-gutter-md text-body-md text-light-on-error-container dark:text-dark-on-error-container">
          <span className="inline-flex items-center gap-gutter-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </span>
          <Button size="sm" variant="secondary" onClick={handleRunDetection}>
            Try Again
          </Button>
        </div>
      )}

      {/* Workspace Area */}
      {!result ? (
        <div>
          {!selectedFile ? (
            <UploadArea onFileSelected={handleFileSelected} title="Upload an image to analyze" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Left: Image Preview */}
              <section className="col-span-1 lg:col-span-7">
                <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Image to inspect
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-[220px]">
                      {selectedFile.name}
                    </span>
                  </div>

                  <div className="relative w-full aspect-[4/3] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
                    <img src={previewUrl} alt="Upload Preview" className="object-contain w-full h-full" />

                    {loading && (
                      <div className="absolute inset-0 bg-light-background/90 dark:bg-dark-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-lg text-center gap-gutter-md z-20">
                        <div className="w-full max-w-xs h-1.5 rounded-full bg-light-primary dark:bg-dark-primary animate-pulse" />
                        <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
                          Running EfficientNet-B0 &amp; ELA Analysis...
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Right: Setup & Run */}
              <section className="col-span-1 lg:col-span-5">
                <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg">
                  <header className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Forensic analysis setup
                    </h2>
                    <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Runs both synthetic face detection and Quality-90 compression analysis.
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
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Methods</span>
                      <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary">
                        EfficientNet-B0 + ELA
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    <Button
                      variant="primary"
                      size="lg"
                      icon={Eye}
                      loading={loading}
                      onClick={handleRunDetection}
                      className="w-full"
                    >
                      Analyze Image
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
                </article>
              </section>
            </div>
          )}
        </div>
      ) : (
        /* DETECT RESULT FORENSIC WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="col-span-1 lg:col-span-7">
            <ELAViewer
              originalUrl={previewUrl}
              heatmapUrl={getFullUrl(result.ela_heatmap_url)}
              cnnScore={result.cnn_score}
              confidenceBand={result.cnn_confidence_band}
            />
          </div>

          <div className="col-span-1 lg:col-span-5">
            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Inspection result
              </h2>

              <ConfidenceMeter
                likelihood={result.cnn_score > 0.65 ? 'HIGH' : result.cnn_score >= 0.35 ? 'MODERATE' : 'LOW'}
                confidence={Math.round(result.cnn_score * 100)}
                band={result.cnn_confidence_band}
                explanation={result.explanation}
              />

              <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                {result.cnn_score > 0.35 && (
                  <Button
                    variant="secondary"
                    icon={FileText}
                    onClick={() => onNavigateReport && onNavigateReport()}
                    className="w-full"
                  >
                    Report Misuse of This Photo
                  </Button>
                )}

                <Button variant="primary" icon={RefreshCw} onClick={resetAll} className="w-full">
                  Analyze Another Image
                </Button>
              </div>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
