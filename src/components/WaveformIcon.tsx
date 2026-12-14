'use client';

import React, { useEffect, useState } from 'react';
import { audioEngine } from '@/lib/audioEngine';

export function LiveWaveformBars({
  count = 7,
  active = true,
  className = '',
}: {
  count?: number;
  active?: boolean;
  className?: string;
}) {
  const [bars, setBars] = useState<number[]>(() =>
    Array.from({ length: count }, (_, i) => {
      const mid = (count - 1) / 2;
      return Math.max(0.25, 0.9 - Math.abs(i - mid) * 0.22);
    })
  );

  useEffect(() => {
    let rafId = 0;
    let last = 0;
    const loop = (now: number) => {
      if (now - last > 65) {
        last = now;
        if (active) {
          setBars(audioEngine.getWaveformBars(count));
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [count, active]);

  return (
    <div
      className={`inline-flex items-center gap-[3px] h-6 ${className}`}
      aria-hidden="true"
    >
      {bars.map((val, idx) => (
        <span
          key={idx}
          className="w-[2.5px] rounded-full bg-gradient-to-t from-[#DF8A2E] via-[#F2B463] to-[#FFE2B4] transition-[height] duration-75"
          style={{
            height: `${Math.round(Math.max(0.2, Math.min(1, val)) * 22)}px`,
            boxShadow: '0 0 8px rgba(242, 180, 99, 0.45)',
          }}
        />
      ))}
    </div>
  );
}

export function MiniWaveformIcon({
  active = false,
  className = '',
}: {
  active?: boolean;
  className?: string;
}) {
  const heights = [6, 12, 16, 10, 14, 7];
  return (
    <span
      className={`inline-flex items-center gap-[2px] h-4 shrink-0 ${className}`}
      aria-hidden="true"
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[1.8px] rounded-full transition-colors ${
            active
              ? 'bg-[#F2B463] shadow-[0_0_6px_rgba(242,180,99,0.7)]'
              : 'bg-white/55'
          }`}
          style={{ height: `${h}px` }}
        />
      ))}
    </span>
  );
}
