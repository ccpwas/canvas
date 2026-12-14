'use client';

import React from 'react';
import { TextureId } from '@/lib/types';

const SWATCH_STYLES: Record<TextureId, React.CSSProperties> = {
  indigo: {
    background:
      'radial-gradient(circle at 30% 25%, #37578A 0%, #1B3460 45%, #0D1B36 100%)',
  },
  amber: {
    background:
      'radial-gradient(circle at 72% 28%, #E7A049 0%, #CC7724 44%, #EAD7B7 78%, #DF9B46 100%)',
  },
  cream: {
    background:
      'linear-gradient(135deg, #F1E9DA 0%, #E5D9C3 55%, #D8C7AB 100%)',
  },
  silver: {
    background:
      'linear-gradient(135deg, #EAECEF 0%, #BCC3CC 48%, #8A939E 100%)',
  },
};

export function TextureSwatch({
  id,
  label,
  selected,
  onClick,
  size = 'md',
}: {
  id: TextureId;
  label: string;
  selected: boolean;
  onClick: () => void;
  size?: 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'w-14 h-14' : 'w-12 h-12';
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={selected}
      className={`relative rounded-full p-[3px] transition-all duration-200 cursor-pointer focus:outline-none ${
        selected
          ? 'ring-2 ring-[#F2B463] shadow-[0_0_20px_rgba(242,180,99,0.45)] scale-105'
          : 'ring-1 ring-white/20 hover:ring-white/45 hover:scale-105'
      }`}
    >
      <span
        className={`block ${dim} rounded-full overflow-hidden shadow-inner`}
        style={SWATCH_STYLES[id]}
      />
    </button>
  );
}
