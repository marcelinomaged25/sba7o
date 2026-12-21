import React from 'react';

/**
 * Hand-drawn organic marker underline inspired by yehia.tech, in Christmas red or green.
 */
export const MarkerUnderline: React.FC<{
  color?: string;
  className?: string;
}> = ({ color = '#D62828', className = 'w-full h-3.5 -mt-1.5' }) => (
  <svg
    viewBox="0 0 240 16"
    fill="none"
    preserveAspectRatio="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M3 11.5C58 5.2 142 3.8 237 9.8"
      stroke={color}
      strokeWidth="6.5"
      strokeLinecap="square"
    />
  </svg>
);

/**
 * 4x4 square dot-matrix accent grid (signature yehia.tech editorial detail).
 */
export const DotMatrix: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`dot-matrix-grid ${className}`} aria-hidden="true">
    {Array.from({ length: 16 }).map((_, i) => (
      <span key={i} />
    ))}
  </div>
);

/**
 * Geometric square monogram mark for «خورس القديس ابانوب».
 */
export const BrandMonogram: React.FC = () => (
  <span
    aria-hidden="true"
    className="w-9 h-9 inline-flex items-center justify-center bg-xmas-red text-white border-2 border-xmas-ink shadow-[2px_2px_0_#0B1F14] font-extrabold text-lg select-none"
  >
    خ
  </span>
);
