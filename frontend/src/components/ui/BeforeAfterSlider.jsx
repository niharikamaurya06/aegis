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
    <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
      {/* Top Toolbar matching Stitch Segmented Group */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
          Image viewer
        </span>
        <div
          className="inline-flex flex-wrap rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-1"
          role="group"
          aria-label="Preview mode"
        >
          <button
            type="button"
            onClick={() => setMode('original')}
            className={`px-3 py-1 rounded-sm text-label-sm transition-colors duration-state-change ${
              mode === 'original'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            onClick={() => setMode('protected')}
            className={`px-3 py-1 rounded-sm text-label-sm transition-colors duration-state-change ${
              mode === 'protected'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Protected
          </button>
          <button
            type="button"
            onClick={() => setMode('visualization')}
            className={`px-3 py-1 rounded-sm text-label-sm transition-colors duration-state-change ${
              mode === 'visualization'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Noise Map (10×)
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div className="relative w-full aspect-[4/3] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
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
              <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {noiseLoading ? 'Computing 10x noise map...' : 'Noise map unavailable'}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Caption strip */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span className="inline-flex items-center gap-gutter-xs text-body-md">
          <ShieldCheck className="w-4 h-4 text-success shrink-0" />
          <span>
            {mode === 'original'
              ? 'Original uploaded image'
              : mode === 'protected'
              ? 'AEGIS immunized output'
              : 'JND-SR Noise (10× amplified pixel difference)'}
          </span>
        </span>
        <span className="font-mono text-mono-md tabular-nums">
          {mode === 'visualization' ? '|orig - imm| × 10' : 'JND-SR-DCT'}
        </span>
      </div>
    </div>
  );
}
