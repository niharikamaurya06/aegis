import React, { useState, useRef } from 'react';
import { UploadCloud, Camera, Lock } from 'lucide-react';

export default function UploadArea({ onFileSelected, title = "Upload an image" }) {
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
      setSizeError("File size exceeds maximum 15 MB limit.");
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
      className={`w-full rounded-xl bg-[#111827] border p-6 sm:p-8 flex flex-col items-center justify-center text-center transition-all ${
        isDragging
          ? 'border-[#6366F1] bg-[#151B2B]'
          : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.16)]'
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

      <div className="w-12 h-12 rounded-lg bg-[#0B1020] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#6366F1] mb-3">
        <UploadCloud className="w-6 h-6" />
      </div>

      <h3 className="font-semibold text-base text-[#F8FAFC] mb-1">{title}</h3>
      <p className="text-xs text-[#94A3B8] mb-5">JPEG, PNG or WEBP up to 15 MB</p>

      {sizeError && (
        <p className="text-xs text-[#F87171] mb-4">{sizeError}</p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn-primary px-4 py-2.5 rounded-lg text-xs font-medium text-white shadow-sm"
        >
          Choose Image
        </button>

        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#151B2B] text-[#F8FAFC] hover:bg-[#1F2937] border border-[rgba(255,255,255,0.08)] flex items-center gap-1.5"
        >
          <Camera className="w-3.5 h-3.5 text-[#94A3B8]" />
          <span>Use Camera</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
        <Lock className="w-3 h-3 text-[#34D399]" />
        <span>Processed privately. Images are not retained unless you choose to save them.</span>
      </div>
    </div>
  );
}
