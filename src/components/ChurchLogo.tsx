import React from 'react';

interface ChurchLogoProps {
  logoUrl?: string;
  alt: string;
  className?: string;
}

export function ChurchLogo({ logoUrl, alt, className = 'w-9 h-9' }: ChurchLogoProps) {
  if (logoUrl && logoUrl.trim()) {
    return (
      <img
        src={logoUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} rounded-lg object-cover border border-[#E5E7EB] shrink-0`}
      />
    );
  }

  // Respectful non-invented placeholder emblem (simple cross & sanctuary arch)
  return (
    <div
      className={`${className} rounded-lg bg-[#17365D] text-[#FAF9F6] flex items-center justify-center shrink-0 border border-[#C8A45D]/40`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4v16" />
        <path d="M7 9h10" />
        <path d="M5 20h14" stroke="#C8A45D" />
      </svg>
    </div>
  );
}
