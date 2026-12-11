'use client';

import React, { useState } from 'react';
import { Product } from '@/data/products';

interface ProductVisualProps {
  product: Product;
  accentHex?: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  accentHex,
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const tint = accentHex || product.colors[0]?.hex || '#849178';
  const imgError = Boolean(product.image) && failedUrl === product.image;

  if (product.visualVariant === 'photo' && product.image && !imgError) {
    return (
      <img
        src={product.image}
        alt={product.title}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(product.image || null)}
        className={`w-full h-full object-cover rounded-lg transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] ${className}`}
        loading="lazy"
      />
    );
  }

  // Bespoke Architectural Vector Vessels for secondary SKUs and Zero-Broken-Image fallback
  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-6 rounded-lg bg-[var(--pedestal)] relative overflow-hidden select-none ${className}`}
    >
      {/* Subtle architectural swatch backdrop block */}
      <div
        className="absolute top-5 left-5 w-10 h-10 rounded-md border border-black/10 dark:border-white/15 shadow-xs transition-colors duration-200"
        style={{ backgroundColor: tint }}
        aria-hidden="true"
      />

      {product.visualVariant === 'brush' ? (
        <svg
          viewBox="0 0 180 200"
          className="w-36 h-40 drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
          aria-hidden="true"
        >
          {/* Wooden handle */}
          <path
            d="M78 18 C78 10 102 10 102 18 L106 86 L74 86 Z"
            fill="#B7895B"
            stroke="#7B5532"
            strokeWidth="1.5"
          />
          <circle cx="90" cy="26" r="4" fill="#F2F1EE" />
          {/* Stainless ferrule */}
          <rect
            x="64"
            y="84"
            width="52"
            height="24"
            rx="2"
            fill="#D4D4D8"
            stroke="#71717A"
            strokeWidth="1.5"
          />
          <line x1="64" y1="92" x2="116" y2="92" stroke="#A1A1AA" strokeWidth="1" />
          <line x1="64" y1="100" x2="116" y2="100" stroke="#A1A1AA" strokeWidth="1" />
          {/* Natural bristles */}
          <path
            d="M66 108 L114 108 L118 176 Q90 184 62 176 Z"
            fill="#E7DEC8"
            stroke="#B8AC93"
            strokeWidth="1.5"
          />
          {/* Paint tip */}
          <path
            d="M63 155 Q90 162 117 155 L118 176 Q90 184 62 176 Z"
            fill={tint}
            opacity="0.88"
          />
        </svg>
      ) : product.visualVariant === 'insulation' ? (
        <svg
          viewBox="0 0 180 200"
          className="w-36 h-40 drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
          aria-hidden="true"
        >
          {/* Bucket body */}
          <path
            d="M42 54 L138 54 L130 170 C130 176 50 176 50 170 Z"
            fill="#FFFFFF"
            stroke="#D4D4D8"
            strokeWidth="1.5"
          />
          {/* Lid */}
          <rect
            x="38"
            y="42"
            width="104"
            height="14"
            rx="3"
            fill="#E4E4E7"
            stroke="#A1A1AA"
            strokeWidth="1.5"
          />
          {/* Architectural Label Band */}
          <rect x="46" y="76" width="88" height="62" rx="2" fill="#18181B" />
          <rect x="52" y="84" width="76" height="10" rx="1" fill={tint} />
          <text
            x="90"
            y="113"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            MOLINO NANO
          </text>
          <text
            x="90"
            y="128"
            textAnchor="middle"
            fill="#A1A1AA"
            fontSize="7"
            fontFamily="monospace"
          >
            WATERPROOF 25KG
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 180 200"
          className="w-36 h-40 drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
          aria-hidden="true"
        >
          {/* Metal Solvent Jerrycan */}
          <rect
            x="48"
            y="44"
            width="84"
            height="130"
            rx="6"
            fill="#E4E4E7"
            stroke="#71717A"
            strokeWidth="1.5"
          />
          {/* Cap & Handle */}
          <rect x="62" y="28" width="18" height="16" rx="2" fill="#27272A" />
          <rect x="92" y="34" width="28" height="10" rx="3" fill="#A1A1AA" />
          {/* Technical Label */}
          <rect x="58" y="70" width="64" height="78" rx="2" fill="#FFFFFF" stroke="#D4D4D8" />
          <rect x="58" y="70" width="64" height="14" fill="#141413" />
          <circle cx="90" cy="110" r="14" fill={tint} stroke="#D4D4D8" strokeWidth="1" />
          <text
            x="90"
            y="138"
            textAnchor="middle"
            fill="#52525B"
            fontSize="7.5"
            fontFamily="monospace"
          >
            99.8% PURE · 4L
          </text>
        </svg>
      )}

      <span className="mt-2 font-mono-tech text-[10px] text-[var(--ink-muted)] tracking-wider uppercase">
        {product.sku}
      </span>
    </div>
  );
};
