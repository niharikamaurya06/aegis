import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function BeforeAfterSlider({ originalUrl, protectedUrl }) {
  const [mode, setMode] = useState('protected'); // 'original' | 'protected' | 'visualization'
  const [noiseMapUrl, setNoiseMapUrl] = useState(null);
  const [noiseLoading, setNoiseLoading] = useState(false);

  // Compute real 10x amplified per-pixel difference: clip(|original - immunized| * 10, 0, 255)
  useEffect(() => {
    if (!originalUrl || !protectedUrl) {
      setNoiseMapUrl(null);
      return;
    }

    let cancelled = false;
    let protectedBlobUrl = null;
    let generatedUrl = null;

    const loadImg = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    async function computeNoiseMap() {
      setNoiseLoading(true);
      try {
        // Fetch protected image as a local blob so canvas pixel reads never taint across origins
        let protSrc = protectedUrl;
        if (!protectedUrl.startsWith('blob:') && !protectedUrl.startsWith('data:')) {
          const resp = await fetch(protectedUrl);
          if (!resp.ok) throw new Error('Failed to fetch immunized image');
          const blob = await resp.blob();
          protectedBlobUrl = URL.createObjectURL(blob);
          protSrc = protectedBlobUrl;
        }

        const [origImg, protImg] = await Promise.all([loadImg(originalUrl), loadImg(protSrc)]);
        if (cancelled) return;

        const w = protImg.naturalWidth || origImg.naturalWidth;
        const h = protImg.naturalHeight || origImg.naturalHeight;
        if (!w || !h) return;

        const origCanvas = document.createElement('canvas');
        origCanvas.width = w;
        origCanvas.height = h;
        const origCtx = origCanvas.getContext('2d');
        origCtx.drawImage(origImg, 0, 0, w, h);
        const origData = origCtx.getImageData(0, 0, w, h).data;

        const protCanvas = document.createElement('canvas');
        protCanvas.width = w;
        protCanvas.height = h;
        const protCtx = protCanvas.getContext('2d');
        protCtx.drawImage(protImg, 0, 0, w, h);
        const protData = protCtx.getImageData(0, 0, w, h).data;

        const outCanvas = document.createElement('canvas');
        outCanvas.width = w;
        outCanvas.height = h;
        const outCtx = outCanvas.getContext('2d');
        const outImage = outCtx.createImageData(w, h);
        const out = outImage.data;

        for (let i = 0; i < out.length; i += 4) {
          out[i] = Math.min(255, Math.abs(origData[i] - protData[i]) * 10);
          out[i + 1] = Math.min(255, Math.abs(origData[i + 1] - protData[i + 1]) * 10);
          out[i + 2] = Math.min(255, Math.abs(origData[i + 2] - protData[i + 2]) * 10);
          out[i + 3] = 255;
        }

        outCtx.putImageData(outImage, 0, 0);
        const blobOut = await new Promise((resolve) => outCanvas.toBlob(resolve, 'image/png'));
        if (!cancelled && blobOut) {
          generatedUrl = URL.createObjectURL(blobOut);
          setNoiseMapUrl(generatedUrl);
        }
      } catch {
        if (!cancelled) setNoiseMapUrl(null);
      } finally {
        if (!cancelled) setNoiseLoading(false);
        if (protectedBlobUrl) URL.revokeObjectURL(protectedBlobUrl);
      }
    }

    computeNoiseMap();

    return () => {
      cancelled = true;
      if (protectedBlobUrl) URL.revokeObjectURL(protectedBlobUrl);
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [originalUrl, protectedUrl]);

  return (
    <div className="w-full flex flex-col gap-3">
      {/* View Mode Controls */}
      <div className="flex items-center justify-between bg-[#0B1020] p-1.5 rounded-lg border border-[rgba(255,255,255,0.08)]">
        <span className="text-xs font-mono text-[#94A3B8] px-2 hidden sm:inline">Image Viewer:</span>
        <div className="flex items-center gap-1 w-full sm:w-auto">
          <button
            onClick={() => setMode('original')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'original'
                ? 'bg-[#151B2B] text-[#F8FAFC] border border-[rgba(255,255,255,0.12)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Original
          </button>
          <button
            onClick={() => setMode('protected')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'protected'
                ? 'bg-[#6366F1] text-white shadow-sm'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Protected
          </button>
          <button
            onClick={() => setMode('visualization')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'visualization'
                ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Protection Visualization
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div className="relative w-full aspect-[4/3] bg-[#070A12] rounded-xl overflow-hidden border border-[rgba(255,255,255,0.08)] flex items-center justify-center">
        {mode === 'original' && (
          <img src={originalUrl} alt="Original" className="object-contain w-full h-full" />
        )}

        {mode === 'protected' && (
          <img src={protectedUrl || originalUrl} alt="Protected" className="object-contain w-full h-full" />
        )}

        {mode === 'visualization' && (
          <div className="relative w-full h-full flex items-center justify-center">
            {noiseMapUrl ? (
              <img src={noiseMapUrl} alt="JND-SR Noise (10x)" className="object-contain w-full h-full" />
            ) : (
              <span className="text-xs font-mono text-[#94A3B8]">
                {noiseLoading ? 'Computing 10x noise map...' : 'Noise map unavailable'}
              </span>
            )}
            <div className="absolute top-3 left-3 bg-[#0B1020]/90 backdrop-blur-md px-2.5 py-1 rounded border border-[#38BDF8]/40 text-[10px] font-mono text-[#38BDF8]">
              JND-SR Noise (10× Amplified Pixel Difference)
            </div>
          </div>
        )}

        {/* Badge Overlay */}
        <div className="absolute bottom-3 left-3 bg-[#070A12]/90 backdrop-blur-md px-2.5 py-1 rounded border border-[rgba(255,255,255,0.08)] text-[11px] font-mono text-[#F8FAFC] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
          <span>
            {mode === 'original'
              ? 'Original Source'
              : mode === 'protected'
              ? 'AEGIS Protected'
              : 'JND-SR Noise (10x)'}
          </span>
        </div>
      </div>
    </div>
  );
}
