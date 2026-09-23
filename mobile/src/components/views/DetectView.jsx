import React, { useState } from 'react';
import UploadArea from '../ui/UploadArea';
import ConfidenceMeter from '../ui/ConfidenceMeter';
import ELAViewer from '../ui/ELAViewer';
import Button from '../ui/Button';
import { detectApi, resolveUrl } from '../../api/client';
import { Eye, FileText, RefreshCw } from 'lucide-react';

export default function DetectView({ onNavigateReport }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelected = (file) => {
    setSelectedFile(file);
    if (file instanceof File || file instanceof Blob) {
      setPreviewUrl(URL.createObjectURL(file));
    } else if (file.uri) {
      setPreviewUrl(file.uri);
    }
    setResult(null);
    setError(null);
  };

  const handleRunDetection = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);

    try {
      const fileUri = selectedFile.uri || previewUrl;
      const res = await detectApi(fileUri);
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 pb-28 md:pb-12">
      {/* Header */}
      <div className="space-y-2">
        <span className="text-[11px] font-mono tracking-widest text-[#38BDF8] font-semibold uppercase">
          DETECT
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
          Analyze an image for manipulation.
        </h1>
        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          Inspect visual patterns associated with AI-generated or modified imagery.
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-[#111827] border border-[#F87171]/40 flex items-center justify-between text-xs text-[#F87171]">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={handleRunDetection}>
            Try Again
          </Button>
        </div>
      )}

      {/* Workspace Area */}
      {!result ? (
        <div className="space-y-6">
          {!selectedFile ? (
            <UploadArea onFileSelected={handleFileSelected} title="Upload an image to analyze" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Image Preview Area */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
                  <img src={previewUrl} alt="Upload Preview" className="object-contain w-full h-full" />

                  {loading && (
                    <div className="absolute inset-0 bg-[#070A12]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-2 z-20">
                      <div className="w-full h-1 bg-[#38BDF8] shadow-[0_0_12px_#38BDF8] animate-pulse"></div>
                      <span className="text-xs font-mono font-medium text-[#F8FAFC]">
                        Running SigLIP & ELA Matrix Analysis...
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Controls Panel */}
              <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-5">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">Forensic Analysis Setup</h3>
                <div className="space-y-3 text-xs text-[#94A3B8]">
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Selected File:</span>
                    <span className="font-mono text-[#F8FAFC] truncate max-w-[180px]">
                      {selectedFile.name || 'Selected Image'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Analysis Methods:</span>
                    <span className="font-mono text-[#38BDF8]">SigLIP + ELA</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    variant="primary"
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
                    className="w-full text-xs"
                  >
                    Choose Different Image
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* DETECT RESULT FORENSIC WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Forensic Viewer (Left 60%) */}
          <div className="lg:col-span-7 space-y-4">
            <ELAViewer
              originalUrl={previewUrl}
              heatmapUrl={resolveUrl(result.ela_heatmap_url)}
              cnnScore={result.cnn_score}
              confidenceBand={result.cnn_confidence_band}
            />
          </div>

          {/* Analysis Result Panel (Right 40%) */}
          <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-6">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Analysis Result</h3>

            <ConfidenceMeter
              likelihood={result.cnn_score > 0.70 ? 'HIGH' : result.cnn_score > 0.35 ? 'MODERATE' : 'LOW'}
              confidence={Math.round(result.cnn_score * 100)}
              band={result.cnn_confidence_band}
              explanation={result.explanation}
            />

            <div className="space-y-2.5 pt-2">
              {result.cnn_score > 0.35 && (
                <Button
                  variant="secondary"
                  icon={FileText}
                  onClick={() => onNavigateReport && onNavigateReport()}
                  className="w-full text-[#F59E0B]"
                >
                  Start Report for Content Takedown
                </Button>
              )}

              <Button
                variant="outline"
                icon={RefreshCw}
                onClick={resetAll}
                className="w-full"
              >
                Analyze Another Image
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
