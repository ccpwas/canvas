'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Disc3, Star, X } from 'lucide-react';
import { audioEngine } from '@/lib/audioEngine';
import {
  ARTIST_PRESETS,
  ArtistPresetId,
  STEM_OPTIONS,
  StemId,
  StemMix,
} from '@/lib/types';

interface SoundscapePopoverProps {
  open: boolean;
  onClose: () => void;
  activeArtistId: ArtistPresetId;
  stemMix: StemMix;
  healingPlays: number;
  onSelectArtistPreset: (presetId: ArtistPresetId) => void;
  onChangeMix: (mix: StemMix) => void;
  onLogHealingInteraction: () => void;
  anchorRef?: React.RefObject<HTMLElement | null>;
  mobileAnchorRef?: React.RefObject<HTMLElement | null>;
}

export function SoundscapePopover({
  open,
  onClose,
  activeArtistId,
  stemMix,
  healingPlays,
  onSelectArtistPreset,
  onChangeMix,
  onLogHealingInteraction,
  anchorRef,
  mobileAnchorRef,
}: SoundscapePopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const countedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      if (mobileAnchorRef?.current?.contains(target)) return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => window.removeEventListener('pointerdown', handlePointerDown, true);
  }, [open, onClose, anchorRef, mobileAnchorRef]);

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

  const handlePresetClick = async (presetId: ArtistPresetId) => {
    await audioEngine.ensureStarted();
    onSelectArtistPreset(presetId);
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
          className="fixed left-4 right-4 bottom-[164px] md:left-7 md:right-auto md:bottom-[92px] md:w-[336px] max-h-[68vh] overflow-y-auto z-30 rounded-[24px] bg-[#141820]/90 backdrop-blur-2xl border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.68)] p-5 text-white"
        >
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[16px] font-medium text-white tracking-tight">
              Indie Soundscape
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] text-white/50">5 Stems · Synced</span>
              <button
                id="soundscape-popover-close"
                type="button"
                onClick={onClose}
                aria-label="Close Indie Soundscape"
                className="w-6 h-6 rounded-full bg-white/8 hover:bg-white/16 flex items-center justify-center text-white/65 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Indie Artist Preset Selector */}
          <div className="mb-4">
            <div className="text-[11px] text-white/50 mb-2 flex items-center gap-1.5">
              <Disc3 className="w-3.5 h-3.5 text-[#F5A64B]" />
              <span>Artist Soundscape Presets</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ARTIST_PRESETS.map((preset) => {
                const isActive = preset.id === activeArtistId;
                return (
                  <button
                    key={preset.id}
                    id={`artist-preset-${preset.id}`}
                    type="button"
                    onClick={() => handlePresetClick(preset.id)}
                    className={`rounded-xl px-2.5 py-2 text-left border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#2C2620]/85 border-[#F5A64B]/80 shadow-[0_0_16px_rgba(245,166,75,0.22)]'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="text-[12px] font-medium text-white truncate">
                      {preset.artistName}
                    </div>
                    <div className="text-[10.5px] text-white/55 truncate">
                      {preset.trackTitle} · {preset.city}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Instrument / Texture Sliders */}
          <div className="space-y-3.5 pt-2 border-t border-white/10">
            {STEM_OPTIONS.map((row) => {
              const val = stemMix[row.id] ?? 0.5;
              const pct = Math.round(val * 100);
              return (
                <div key={row.id} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`popover-slider-${row.id}`}
                      className="text-[12.5px] text-white/90 font-normal"
                    >
                      {row.label}
                    </label>
                    <span className="text-[10.5px] tabular-nums text-white/45">{pct}%</span>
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

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-[11.5px] text-white/75">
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
