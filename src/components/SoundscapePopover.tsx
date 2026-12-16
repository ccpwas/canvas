'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Disc3, Loader2, Star, X } from 'lucide-react';
import { audioEngine } from '@/lib/audioEngine';
import {
  ARTIST_PRESETS,
  ArtistPresetId,
  getActiveStemOptions,
  getArtistPreset,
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
  const [isLoadingStems, setIsLoadingStems] = useState(false);

  const activePreset = getArtistPreset(activeArtistId);
  const activeStemOptions = getActiveStemOptions(activeArtistId);
  const isStudioStems = Boolean(activePreset.customStems?.length);

  useEffect(() => {
    return audioEngine.subscribeLoading(setIsLoadingStems);
  }, []);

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
          className="fixed left-4 right-4 bottom-[164px] md:left-7 md:right-auto md:bottom-[92px] md:w-[348px] max-h-[70vh] overflow-y-auto z-30 rounded-[24px] bg-[#141820]/90 backdrop-blur-2xl border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.68)] p-5 text-white"
        >
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[16px] font-medium text-white tracking-tight">
              Indie Soundscape
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] text-white/50">
                {activeStemOptions.length} Stems · {isStudioStems ? 'Studio Audio' : 'Synced'}
              </span>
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
            <div className="grid grid-cols-2 gap-1.5">
              {ARTIST_PRESETS.map((preset) => {
                const isSelected = preset.id === activeArtistId;
                const isExclusiveAudio = Boolean(preset.customStems?.length);
                return (
                  <button
                    key={preset.id}
                    id={`artist-preset-${preset.id}`}
                    type="button"
                    onClick={() => handlePresetClick(preset.id)}
                    className={`text-left px-3 py-2 rounded-[14px] border transition-all cursor-pointer ${
                      isExclusiveAudio ? 'col-span-2' : ''
                    } ${
                      isSelected
                        ? 'bg-[#2C261F]/90 border-[#F5A64B]/80 shadow-[0_0_16px_rgba(245,166,75,0.22)]'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[12.5px] font-medium text-white truncate">
                        {preset.artistName}
                      </span>
                      {isExclusiveAudio ? (
                        <span className="text-[9.5px] font-medium px-2 py-0.5 rounded-full bg-[#F5A64B]/20 text-[#FFE2B4] shrink-0">
                          {preset.customStems?.length} Live Stems
                        </span>
                      ) : (
                        <span className="text-[10px] text-white/45 shrink-0">
                          {preset.city}
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-[#F5A64B]/90 truncate mt-0.5">
                      {preset.trackTitle}
                      {isExclusiveAudio ? ` · ${preset.city}` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {isLoadingStems && (
            <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F5A64B]/12 border border-[#F5A64B]/30 text-[11.5px] text-[#FFE2B4]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5A64B] shrink-0" />
              <span>Loading {activePreset.artistName} studio stems…</span>
            </div>
          )}

          {/* Dynamic Stem Sliders (4 Exclusive Instruments for Chamber, 5 Synth Stems for others) */}
          <div className="space-y-3.5">
            {activeStemOptions.map((stem) => {
              const val = stemMix[stem.id] ?? 0;
              const pct = Math.round(val * 100);
              return (
                <div key={`${activeArtistId}-${stem.id}`} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-white/90 font-medium">{stem.label}</span>
                    <span className="text-[11px] tabular-nums text-white/45">{pct}%</span>
                  </div>
                  <div className="relative h-5 flex items-center">
                    <div className="w-full h-[3px] rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#D98829] to-[#F5A64B] shadow-[0_0_12px_rgba(245,166,75,0.85)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <input
                      id={`stem-slider-${stem.id}`}
                      aria-label={stem.label}
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={val}
                      onChange={(e) => handleSlider(stem.id, parseFloat(e.target.value))}
                      className="amber-range absolute inset-0 w-full cursor-pointer"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/10">
            <div className="text-[12px] text-white/75 flex items-center justify-between">
              <span>{activePreset.artistName}</span>
              <span className="text-white/45 text-[11px]">{activePreset.mood}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-white/60">
              <Star className="w-3.5 h-3.5 text-[#F5A64B] fill-[#F5A64B]" />
              <span>{healingPlays} Healing Plays · 25% artist royalties</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
