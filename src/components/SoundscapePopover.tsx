'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { audioEngine } from '@/lib/audioEngine';
import { StemId, StemMix } from '@/lib/types';

interface SoundscapePopoverProps {
  open: boolean;
  onClose: () => void;
  stemMix: StemMix;
  healingPlays: number;
  onChangeMix: (mix: StemMix) => void;
  onLogHealingInteraction: () => void;
  anchorRef?: React.RefObject<HTMLElement | null>;
}

const MIXER_ROWS: Array<{ id: StemId; label: string }> = [
  { id: 'cello', label: 'Soft Cello' },
  { id: 'rhodes', label: 'Warm Rhodes' },
  { id: 'air', label: 'Ambient Air' },
];

export function SoundscapePopover({
  open,
  onClose,
  stemMix,
  healingPlays,
  onChangeMix,
  onLogHealingInteraction,
  anchorRef,
}: SoundscapePopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const countedRef = useRef(false);

  // Single Active Overlay Rule: clicking outside closes popover cleanly without tearing a piece
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => window.removeEventListener('pointerdown', handlePointerDown, true);
  }, [open, onClose, anchorRef]);

  const handleSlider = async (id: StemId, value: number) => {
    await audioEngine.ensureStarted();
    const next: StemMix = { ...stemMix, [id]: value };
    onChangeMix(next);
    audioEngine.setMix(next);
    if (!countedRef.current) {
      countedRef.current = true;
      onLogHealingInteraction();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          id="soundscape-slideup-popover"
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed left-4 right-4 bottom-[126px] md:left-7 md:right-auto md:bottom-[92px] md:w-[304px] z-30 rounded-[22px] bg-[#141820]/78 backdrop-blur-2xl border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.62)] p-5 text-white"
        >
          <div className="mb-4">
            <h2 className="text-[16px] font-medium text-white tracking-tight">
              Indie Soundscape
            </h2>
          </div>

          <div className="space-y-4">
            {MIXER_ROWS.map((row) => {
              const val = stemMix[row.id];
              const pct = Math.round(val * 100);
              return (
                <div key={row.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`popover-slider-${row.id}`}
                      className="text-[13px] text-white/88 font-normal"
                    >
                      {row.label}
                    </label>
                    <span className="text-[11px] tabular-nums text-white/45">{pct}%</span>
                  </div>

                  <div className="relative flex items-center h-5">
                    <div className="w-full h-[4px] rounded-full bg-white/16 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E89A3C] via-[#F5A64B] to-[#FFE2B4]"
                        style={{
                          width: `${pct}%`,
                          boxShadow: '0 0 10px rgba(245, 166, 75, 0.72)',
                        }}
                      />
                    </div>
                    <input
                      id={`popover-slider-${row.id}`}
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={val}
                      onChange={(e) => handleSlider(row.id, parseFloat(e.target.value))}
                      className="amber-slider absolute inset-0 w-full h-full cursor-pointer"
                      aria-label={row.label}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer matching Figure 1 */}
          <div className="mt-5 pt-3 border-t border-white/10 flex items-center gap-2 text-[11.5px] text-white/75">
            <Star className="w-3.5 h-3.5 text-[#F5A64B] fill-[#F5A64B] shrink-0 drop-shadow-[0_0_6px_rgba(245,166,75,0.65)]" />
            <span className="truncate">
              <strong className="text-white font-medium tabular-nums">{healingPlays}</strong>{' '}
              Healing Plays · Supporting Indie Artists
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
