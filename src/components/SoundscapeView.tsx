'use client';

import React, { useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { MiniWaveformIcon } from './WaveformIcon';
import { audioEngine } from '@/lib/audioEngine';
import { ARTIST_CREDIT, CanvasPatch, StemId, StemMix } from '@/lib/types';

interface SoundscapeViewProps {
  patches: CanvasPatch[];
  stemMix: StemMix;
  healingPlays: number;
  atmosphereX: number;
  atmosphereY: number;
  onChangeMix: (mix: StemMix) => void;
  onChangeAtmosphere: (x: number, y: number) => void;
  onLogHealingInteraction: () => void;
}

const MIXER_ROWS: Array<{ id: StemId; label: string }> = [
  { id: 'cello', label: 'Soft Cello' },
  { id: 'rhodes', label: 'Warm Rhodes' },
  { id: 'air', label: 'Ambient Air' },
];

export function SoundscapeView({
  patches,
  stemMix,
  healingPlays,
  atmosphereX,
  atmosphereY,
  onChangeMix,
  onChangeAtmosphere,
  onLogHealingInteraction,
}: SoundscapeViewProps) {
  const [isDragging, setIsDragging] = useState(false);
  const interactionCountedRef = useRef(false);

  const handleAtmospherePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    onChangeAtmosphere(x, y);
    audioEngine.applyAtmosphere(x, y);
  };

  const handlePointerDown = async (e: React.PointerEvent<HTMLDivElement>) => {
    await audioEngine.ensureStarted();
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    handleAtmospherePointer(e);
    if (!interactionCountedRef.current) {
      interactionCountedRef.current = true;
      onLogHealingInteraction();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    handleAtmospherePointer(e);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleSliderChange = async (id: StemId, value: number) => {
    await audioEngine.ensureStarted();
    const next = { ...stemMix, [id]: value };
    onChangeMix(next);
    audioEngine.setMix(next);
    if (!interactionCountedRef.current) {
      interactionCountedRef.current = true;
      onLogHealingInteraction();
    }
  };

  const mixerContent = (
    <div className="flex flex-col">
      <div className="mb-6">
        <h1 className="text-[20px] md:text-[22px] font-medium text-white tracking-tight">
          Indie Soundscape
        </h1>
        <p className="text-[13px] text-white/60 mt-1">{ARTIST_CREDIT}</p>
      </div>

      <div className="space-y-5">
        {MIXER_ROWS.map((row) => {
          const val = stemMix[row.id];
          const pct = Math.round(val * 100);
          return (
            <div key={row.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={`slider-${row.id}`}
                  className="inline-flex items-center gap-2.5 text-[14px] text-white/90 font-normal"
                >
                  <MiniWaveformIcon active={val > 0.15} />
                  <span>{row.label}</span>
                </label>
                <span className="text-[11px] tabular-nums text-white/45">{pct}%</span>
              </div>

              <div className="relative flex items-center h-6">
                {/* Custom glowing amber track behind native range input */}
                <div className="w-full h-[5px] rounded-full bg-white/14 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#DF8A2E] via-[#F2B463] to-[#FFE2B4]"
                    style={{
                      width: `${pct}%`,
                      boxShadow: '0 0 12px rgba(242, 180, 99, 0.75)',
                    }}
                  />
                </div>
                <input
                  id={`slider-${row.id}`}
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={val}
                  onChange={(e) => handleSliderChange(row.id, parseFloat(e.target.value))}
                  className="amber-slider absolute inset-0 w-full h-full opacity-100 cursor-pointer"
                  aria-label={row.label}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Social Impact Attribution Badge */}
      <div className="mt-7 rounded-[16px] bg-white/6 border border-white/12 px-4 py-3 flex items-start gap-2.5">
        <Star className="w-4 h-4 text-[#F2B463] fill-[#F2B463] shrink-0 mt-0.5 drop-shadow-[0_0_8px_rgba(242,180,99,0.6)]" />
        <p className="text-[12.5px] leading-snug text-white/75">
          <span className="text-white font-semibold tabular-nums">{healingPlays}</span>{' '}
          Healing Plays Logged · Supporting Independent Artists
        </p>
      </div>
    </div>
  );

  return (
    <section className="relative w-full h-[100dvh] overflow-hidden select-none">
      {/* Interactive Audio-Reactive Full-Bleed Canvas */}
      <div
        id="soundscape-drag-surface"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute inset-0 touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <TornPaperCanvas
          patches={patches}
          dimAmount={0.14}
          showSoundRings
          atmosphereX={atmosphereX}
          atmosphereY={atmosphereY}
        />
      </div>

      {/* Subtle Bottom-Left Hint Text (Matches Desktop Ref C) */}
      <div className="pointer-events-none hidden md:flex items-center gap-3 fixed left-7 bottom-7 z-20">
        <p className="text-[14px] text-white/65 tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
          Drag to shape atmosphere
        </p>
        {isDragging && (
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-[#1B1D21]/70 border border-[#F2B463]/40 text-[#F2B463] tabular-nums">
            Warmth {Math.round(atmosphereX * 100)}% · Space {Math.round(atmosphereY * 100)}%
          </span>
        )}
      </div>

      {/* Desktop Right-Side Floating Frosted Dark Glass Mixer (Matches Desktop Ref C) */}
      <aside className="hidden md:block fixed right-7 top-1/2 -translate-y-1/2 z-20 w-[356px] rounded-[28px] bg-[#1B1D21]/62 backdrop-blur-2xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.6)] p-6">
        {mixerContent}
      </aside>

      {/* Mobile Bottom Frosted Dark Glass Mixer Sheet (Matches Mobile Ref C Right) */}
      <div className="md:hidden fixed left-0 right-0 bottom-0 z-20 rounded-t-[30px] bg-[#1B1D21]/78 backdrop-blur-2xl border-t border-white/16 shadow-[0_-18px_55px_rgba(0,0,0,0.65)] px-5 pt-5 pb-7">
        {mixerContent}
      </div>
    </section>
  );
}
