import React, { useState } from 'react';
import { Church } from 'lucide-react';

interface ResilientImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} ${className} bg-gradient-to-br from-[#17365D]/10 via-[#FAF9F6] to-[#C8A45D]/15 border border-[#E5E7EB] flex flex-col items-center justify-center p-6 text-center text-[#17365D]/70`}
        role="img"
        aria-label={alt}
      >
        <Church className="w-8 h-8 mb-2 text-[#C8A45D]" aria-hidden="true" />
        <span className="text-xs font-medium text-[#6B7280] max-w-[22ch] line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={`${aspectClass} ${className} object-cover`}
    />
  );
}
