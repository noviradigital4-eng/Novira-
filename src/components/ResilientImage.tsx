import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  aspectClass?: string;
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  aspectClass = 'aspect-video',
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#111114] via-[#1A1916] to-[#111114] text-[#B8B3A8] p-8 text-center ${aspectClass} ${className}`}
      >
        <ImageIcon className="w-7 h-7 mb-2.5 text-[#C8A24A]" strokeWidth={1.25} aria-hidden="true" />
        <span className="font-display text-lg font-medium text-[#F5F2EB] tracking-tight">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`block w-full object-cover ${className}`}
    />
  );
}
