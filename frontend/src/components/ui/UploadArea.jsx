import React, { useState, useRef } from 'react';
import { UploadCloud, Camera, Lock } from 'lucide-react';

export default function UploadArea({ onFileSelected, title = 'Upload an image' }) {
  const [isDragging, setIsDragging] = useState(false);
  const [sizeError, setSizeError] = useState(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndPassFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndPassFile(e.target.files[0]);
      e.target.value = '';
    }
  };

  const validateAndPassFile = (file) => {
    if (file.size > 15 * 1024 * 1024) {
      setSizeError('File size exceeds maximum 15 MB limit.');
      return;
    }
    setSizeError(null);
    onFileSelected(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full rounded border border-dashed p-gutter-lg sm:p-gutter-xl flex flex-col items-center justify-center text-center transition-colors duration-state-change ${
        isDragging
          ? 'border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container'
          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary'
      }`}
    >
      {/* Gallery / file picker input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
      />

      {/* Native phone camera capture input */}
      <input
        type="file"
        ref={cameraInputRef}
        onChange={handleFileChange}
        accept="image/*"
        capture="environment"
        className="hidden"
      />

      <div className="w-12 h-12 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center mb-gutter-md">
        <UploadCloud className="w-6 h-6" />
      </div>

      <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface mb-gutter-xs">
        {title}
      </h3>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-lg">
        JPEG, PNG or WEBP up to 15 MB
      </p>

      {sizeError && (
        <p className="text-body-md text-light-error dark:text-dark-error mb-gutter-md">{sizeError}</p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-gutter-sm mb-gutter-lg">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container min-h-[44px]"
        >
          Choose Image
        </button>

        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="px-gutter-lg py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-body text-label-lg transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high inline-flex items-center gap-gutter-xs min-h-[44px]"
        >
          <Camera className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
          <span>Use Camera</span>
        </button>
      </div>

      <div className="flex items-center gap-gutter-xs text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <Lock className="w-3.5 h-3.5 text-success shrink-0" />
        <span>Processed transiently. Images are not retained unless you choose to save them.</span>
      </div>
    </div>
  );
}
