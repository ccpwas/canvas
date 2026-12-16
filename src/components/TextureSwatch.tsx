'use client';

import React from 'react';
import { assetPath, PatchSwatchOption } from '@/lib/types';

export function TextureSwatch({
  swatch,
  selected,
  onClick,
}: {
  swatch: PatchSwatchOption;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${swatch.label} · ${swatch.location}`}
      aria-label={swatch.label}
      aria-pressed={selected}
      className={`relative rounded-full p-[3px] transition-all duration-200 cursor-pointer focus:outline-none ${
        selected
          ? 'ring-2 ring-[#F5A64B] shadow-[0_0_22px_rgba(245,166,75,0.52)] scale-105'
          : 'ring-1 ring-white/22 hover:ring-white/50 hover:scale-105'
      }`}
    >
      <span className="block w-12 h-12 rounded-full overflow-hidden shadow-inner bg-[#1B2332]">
        {swatch.imagePath ? (
          <img
            src={assetPath(swatch.imagePath)}
            alt={swatch.label}
            className="w-full h-full object-cover"
          />
        ) : (
          <span
            className="block w-full h-full"
            style={{
              background:
                'radial-gradient(circle at 72% 28%, #E7A049 0%, #C27428 45%, #EAD7B7 80%, #DF9B46 100%)',
            }}
          />
        )}
      </span>
    </button>
  );
}
