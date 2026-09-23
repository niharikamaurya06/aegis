import React from 'react';

export default function AegisLogo({ size = 24, className = "" }) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm p-1.5 ${className}`}
      style={{ width: size + 8, height: size + 8 }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Shield Outer Outline */}
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        {/* Inner Pixel / Security Motif */}
        <path d="M12 8v4" strokeWidth="2.5" />
        <path d="M12 16h.01" strokeWidth="3" />
      </svg>
    </div>
  );
}
