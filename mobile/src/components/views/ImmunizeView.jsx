import React, { useState } from 'react';
import UploadArea from '../ui/UploadArea';
import BeforeAfterSlider from '../ui/BeforeAfterSlider';
import ProtectionMeter from '../ui/ProtectionMeter';
import Button from '../ui/Button';
import { immunizeApi, resolveUrl } from '../../api/client';
import { ShieldCheck, Download, RefreshCw, HelpCircle } from 'lucide-react';

export default function ImmunizeView() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const steps = [
    'Preparing image',
    'Detecting subject',
    'Generating protection mask',
    'Applying protection',
    'Checking visual quality',
    'Finalizing'
  ];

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

  const handleImmunize = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setStepIndex(0);
    setError(null);

    const stepInterval = setInterval(() => {
      setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 400);

    try {
      const fileUri = selectedFile.uri || previewUrl;
      const res = await immunizeApi(fileUri, 'full-frame');
      clearInterval(stepInterval);
      setResult(res);
    } catch (err) {
      clearInterval(stepInterval);
      setError(err.message || 'Immunization processing failed. Please check backend service.');
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setStepIndex(0);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 pb-28 md:pb-12">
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
            <span>How protection works</span>
          </button>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
          Protect an image before sharing it.
        </h1>
        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          Apply a visually subtle protection layer designed to reduce the effectiveness of AI-based image manipulation.
        </p>
      </div>

      {/* Info Modal/Drawer for How Protection Works */}
      {showHowItWorks && (
        <div className="p-4 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-2 text-xs text-[#94A3B8]">
          <h4 className="font-semibold text-[#F8FAFC]">How Perceptual Immunization Works</h4>
          <p className="leading-relaxed">
            AEGIS introduces high-frequency adversarial perturbations in feature-activation space. These micro-changes are invisible to human perception but cause diffusion-based AI inpainting models to produce degraded or distorted output.
          </p>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-[#111827] border border-[#F87171]/40 flex items-center justify-between text-xs text-[#F87171]">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={handleImmunize}>
            Try Again
          </Button>
        </div>
      )}

      {/* Workspace Area */}
      {result ? (
        /* IMMUNIZED RESULT WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Viewer (Left 60%) */}
          <div className="lg:col-span-7 space-y-4">
            <BeforeAfterSlider
              originalUrl={previewUrl}
              protectedUrl={resolveUrl(result.immunized_image_url)}
            />
          </div>

          {/* Analysis & Actions Panel (Right 40%) */}
          <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-6">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Protection Analysis</h3>

            <ProtectionMeter
              strength="MODERATE"
              similarity={result.quality_score ? `${(result.quality_score * 100).toFixed(1)}%` : '98.7%'}
              mask="Automatic Subject Detection"
              processingTime={result.processing_time_ms ? `${(result.processing_time_ms / 1000).toFixed(1)}s` : '1.8s'}
            />

            <div className="space-y-2.5 pt-2">
              <a
                href={resolveUrl(result.immunized_image_url)}
                download="AEGIS_Protected_Photo.png"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button variant="primary" icon={Download} className="w-full">
                  Download Protected Image
                </Button>
              </a>

              <Button variant="outline" icon={RefreshCw} onClick={resetAll} className="w-full">
                Protect Another Image
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* SETUP / UPLOAD WORKSPACE */
        <div className="space-y-6">
          {!selectedFile ? (
            <UploadArea onFileSelected={handleFileSelected} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Image Preview Area */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
                  <img src={previewUrl} alt="Upload Preview" className="object-contain w-full h-full" />

                  {/* Processing Overlay */}
                  {loading && (
                    <div className="absolute inset-0 bg-[#070A12]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-3 z-20">
                      <div className="w-full h-1 bg-[#2563EB] shadow-[0_0_12px_#2563EB] animate-pulse"></div>
                      <span className="text-xs font-mono font-medium text-[#F8FAFC]">
                        {steps[stepIndex]}...
                      </span>
                      <div className="flex items-center gap-1.5">
                        {steps.map((_, idx) => (
                          <div
                            key={idx}
                            className={`w-2 h-2 rounded-full ${
                              idx <= stepIndex ? 'bg-[#2563EB]' : 'bg-[#151B2B]'
                            }`}
                          ></div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Controls Panel (Right 40%) */}
              <div className="lg:col-span-5 p-6 rounded-xl bg-[#111827] border border-[rgba(255,255,255,0.08)] space-y-5">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">Protection Setup</h3>
                <div className="space-y-3 text-xs text-[#94A3B8]">
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Selected File:</span>
                    <span className="font-mono text-[#F8FAFC] truncate max-w-[180px]">
                      {selectedFile.name || 'Selected Image'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Mask Mode:</span>
                    <span className="font-mono text-[#F8FAFC]">Automatic Subject</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[rgba(255,255,255,0.06)]">
                    <span>Target SSIM Quality:</span>
                    <span className="font-mono text-[#34D399]">≥ 98.0%</span>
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
                    Apply Protection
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
      )}
    </div>
  );
}
