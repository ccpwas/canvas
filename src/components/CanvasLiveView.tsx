'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Sparkles, X } from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { LiveWaveformBars, MiniWaveformIcon } from './WaveformIcon';
import { TextureSwatch } from './TextureSwatch';
import { checkNoteModeration } from '@/lib/storage';
import { audioEngine } from '@/lib/audioEngine';
import {
  ARTIST_CREDIT,
  CanvasPatch,
  STEM_OPTIONS,
  StemId,
  TEXTURE_SWATCHES,
  TextureId,
} from '@/lib/types';

interface CanvasLiveViewProps {
  patches: CanvasPatch[];
  isMuted: boolean;
  onTakePiece: () => void;
  onGiveBack: (payload: { texture: TextureId; stem: StemId; note: string }) => void;
  onOpenSoundscape: () => void;
  onOpenExport: () => void;
  onOpenDiary: () => void;
  incomingToast: string | null;
}

export function CanvasLiveView({
  patches,
  isMuted,
  onTakePiece,
  onGiveBack,
  onOpenSoundscape,
  onOpenExport,
  onOpenDiary,
  incomingToast,
}: CanvasLiveViewProps) {
  const [selectedTexture, setSelectedTexture] = useState<TextureId>('amber');
  const [selectedStem, setSelectedStem] = useState<StemId>('cello');
  const [note, setNote] = useState('');
  const [moderationWarning, setModerationWarning] = useState<string | null>(null);
  const [isCutoutVoid, setIsCutoutVoid] = useState(false);
  const [peelingAnim, setPeelingAnim] = useState(false);
  const [previewTexture, setPreviewTexture] = useState<TextureId | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [actionToast, setActionToast] = useState<{
    text: string;
    showDiary?: boolean;
  } | null>(null);
  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);

  const latestPatch = patches[patches.length - 1];
  const activeCaption = latestPatch?.note || '3AM, still trying to catch my breath';

  const handleTake = async () => {
    await audioEngine.playTakeChime();
    setPeelingAnim(true);
    setTimeout(() => {
      setPeelingAnim(false);
      setIsCutoutVoid(true);
      setPreviewTexture(selectedTexture);
      onTakePiece();
      setMobileDrawerOpen(true);
      setActionToast({
        text: 'Piece saved to your Visual Diary. Patch the glowing void when ready.',
        showDiary: true,
      });
      setTimeout(() => noteInputRef.current?.focus(), 220);
    }, 460);
  };

  const handleSelectTexture = (tex: TextureId) => {
    setSelectedTexture(tex);
    if (isCutoutVoid) {
      setPreviewTexture(tex);
    }
    audioEngine.ensureStarted();
  };

  const handleSelectStem = (stem: StemId) => {
    setSelectedStem(stem);
    audioEngine.previewStem(stem);
  };

  const handleSubmitGiveBack = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (trimmed) {
      const mod = checkNoteModeration(trimmed);
      if (!mod.ok) {
        setModerationWarning(mod.message ?? 'Please keep your note gentle.');
        return;
      }
    }
    setModerationWarning(null);
    await audioEngine.playGiveBackChord(selectedStem);
    onGiveBack({
      texture: selectedTexture,
      stem: selectedStem,
      note: trimmed || 'Leaving a quiet piece of warmth for whoever arrives next.',
    });
    setIsCutoutVoid(false);
    setPreviewTexture(null);
    setNote('');
    setMobileDrawerOpen(false);
    setActionToast({
      text: 'Your patch settled onto the living canvas.',
      showDiary: true,
    });
  };

  const renderPatchForm = (variant: 'desktop' | 'mobile') => (
    <form onSubmit={handleSubmitGiveBack} className="flex flex-col gap-4 md:gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[19px] md:text-[21px] font-medium text-white tracking-tight">
          Patch the Canvas
        </h2>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="Close Patch the Canvas drawer"
          className="md:hidden w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/75"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 4 Circular Texture Swatches */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        {TEXTURE_SWATCHES.map((swatch) => (
          <TextureSwatch
            key={swatch.id}
            id={swatch.id}
            label={swatch.label}
            selected={selectedTexture === swatch.id}
            onClick={() => handleSelectTexture(swatch.id)}
          />
        ))}
      </div>

      {/* 3 Indie Music Stem Pills */}
      <div className="grid grid-cols-3 md:grid-cols-1 gap-1.5 md:gap-2.5">
        {STEM_OPTIONS.map((stem) => {
          const isActive = selectedStem === stem.id;
          return (
            <button
              key={stem.id}
              type="button"
              onClick={() => handleSelectStem(stem.id)}
              className={`flex items-center justify-center md:justify-start gap-2.5 px-2 py-2.5 md:px-4 md:py-3 rounded-full md:rounded-[14px] text-[11px] md:text-[14px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#2C2824]/75 border border-[#F2B463]/85 text-white shadow-[0_0_20px_rgba(242,180,99,0.28)]'
                  : 'bg-white/6 hover:bg-white/10 border border-white/12 text-white/80'
              }`}
            >
              <MiniWaveformIcon active={isActive} className="hidden md:inline-flex" />
              <span>{stem.label}</span>
            </button>
          );
        })}
      </div>

      {/* Anonymous Note Textarea */}
      <div>
        <textarea
          ref={variant === 'desktop' ? noteInputRef : undefined}
          value={note}
          maxLength={80}
          rows={3}
          onChange={(e) => {
            setNote(e.target.value);
            if (moderationWarning) setModerationWarning(null);
          }}
          placeholder="Leave an anonymous note..."
          className="w-full rounded-[16px] bg-white/6 border border-white/12 focus:border-[#F2B463]/65 focus:outline-none px-4 py-3 text-[13.5px] text-white placeholder:text-white/45 resize-none transition-colors"
        />
        <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] text-white/45">
          <span>{moderationWarning ? '' : 'Anonymous · Gentle space'}</span>
          <span>{note.length}/80</span>
        </div>
        {moderationWarning && (
          <p className="mt-1.5 text-[11.5px] text-[#F2B463] bg-[#F2B463]/10 border border-[#F2B463]/25 rounded-xl px-3 py-2">
            {moderationWarning}
          </p>
        )}
      </div>

      {/* White Pill CTA */}
      <button
        id={variant === 'desktop' ? 'give-back-submit' : 'give-back-submit-mobile'}
        type="submit"
        className="w-full py-3.5 rounded-full bg-white hover:bg-[#F5EFE4] active:scale-[0.99] text-neutral-950 font-semibold text-[14.5px] tracking-tight transition-all shadow-[0_8px_28px_rgba(0,0,0,0.35)] cursor-pointer"
      >
        Give Back
      </button>
    </form>
  );

  return (
    <section className="relative w-full h-[100dvh] overflow-hidden select-none">
      {/* Full-bleed Procedural Torn-Paper Collage Canvas */}
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={() => audioEngine.ensureStarted()}
      >
        <TornPaperCanvas
          patches={patches}
          previewTexture={isCutoutVoid ? previewTexture : null}
          isCutoutVoid={isCutoutVoid}
        />
      </div>

      {/* Tactile Corner Peel-Off Animation Overlay */}
      <AnimatePresence>
        {peelingAnim && (
          <motion.div
            initial={{ opacity: 0.95, scale: 1, rotate: 0, x: 0, y: 0 }}
            animate={{ opacity: 0, scale: 1.18, rotate: -14, x: -75, y: -95 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed left-[32%] md:left-[20%] top-[34%] w-40 h-44 rounded-[18px] bg-[#E8DEC8] shadow-[0_24px_60px_rgba(242,180,99,0.55)] border border-white/60 z-30"
          />
        )}
      </AnimatePresence>

      {/* Editorial Anonymous Caption — Lower-Left / Center-Left Focal Area */}
      <div className="pointer-events-none absolute left-6 right-6 bottom-[176px] md:left-[12%] md:right-auto md:bottom-[24%] md:max-w-[360px] z-10 text-center md:text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={activeCaption}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45 }}
            className="font-serif text-[23px] sm:text-[26px] md:text-[28px] leading-[1.3] text-[#FAF6EE] drop-shadow-[0_4px_22px_rgba(0,0,0,0.72)] tracking-[-0.01em]"
          >
            {activeCaption}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Non-intrusive Action / Realtime Sync Toast */}
      <AnimatePresence>
        {(actionToast || incomingToast) && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-[72px] md:top-[82px] left-1/2 -translate-x-1/2 z-30 max-w-[94vw]"
          >
            <div className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-full bg-[#181B20]/88 backdrop-blur-2xl border border-[#F2B463]/35 shadow-[0_14px_40px_rgba(0,0,0,0.55)] text-xs text-white/90">
              <Sparkles className="w-3.5 h-3.5 text-[#F2B463] shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-none">
                {incomingToast || actionToast?.text}
              </span>
              {actionToast && (
                <>
                  <button
                    type="button"
                    onClick={onOpenExport}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-[#F2B463] font-medium whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Export
                  </button>
                  {actionToast.showDiary && (
                    <button
                      type="button"
                      onClick={onOpenDiary}
                      className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/16 text-white/85 font-medium whitespace-nowrap transition-colors cursor-pointer"
                    >
                      Diary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActionToast(null)}
                    aria-label="Dismiss notification"
                    className="text-white/50 hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Bottom-Left Audio Dock & Take Piece Pill (Exact Match to Desktop Ref A) */}
      <div className="hidden md:flex items-center gap-4 fixed left-7 bottom-7 z-20 px-4 py-2.5 rounded-[18px] bg-[#1B1D21]/58 backdrop-blur-2xl border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.5)]">
        <button
          type="button"
          onClick={() => {
            audioEngine.ensureStarted();
            onOpenSoundscape();
          }}
          className="flex items-center gap-3.5 text-left group cursor-pointer"
        >
          <LiveWaveformBars count={7} active={!isMuted} />
          <span className="text-[13.5px] text-white/85 group-hover:text-white transition-colors">
            {ARTIST_CREDIT}
          </span>
        </button>

        <button
          id="take-piece-desktop"
          type="button"
          onClick={handleTake}
          className="px-4 py-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/22 text-white text-[13px] font-medium transition-all cursor-pointer"
        >
          Take Piece
        </button>
      </div>

      {/* Desktop Right-Floating Patch the Canvas Glass Panel (Exact Match to Desktop Ref A) */}
      <aside className="hidden md:block fixed right-7 top-1/2 -translate-y-1/2 z-20 w-[340px] rounded-[28px] bg-[#1B1D21]/58 backdrop-blur-2xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.58)] p-6">
        {renderPatchForm('desktop')}
      </aside>

      {/* Mobile Bottom Frosted Glass Dock (Exact Match to Mobile Ref A Left) */}
      <div className="md:hidden fixed left-4 right-4 bottom-5 z-20 rounded-[24px] bg-[#1B1D21]/68 backdrop-blur-2xl border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.6)] p-4">
        <button
          type="button"
          onClick={() => {
            audioEngine.ensureStarted();
            onOpenSoundscape();
          }}
          className="flex items-center gap-3.5 mb-3.5 text-left w-full"
        >
          <LiveWaveformBars count={7} active={!isMuted} />
          <div className="text-xs leading-snug">
            <div className="text-white/60">Sound by</div>
            <div className="text-white font-medium">Hana K. — Tokyo</div>
          </div>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            id="take-piece-mobile"
            type="button"
            onClick={handleTake}
            className="flex-1 py-3 rounded-full bg-white/12 hover:bg-white/20 border border-white/22 text-white text-[14px] font-medium transition-all"
          >
            Take Piece
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="px-4 py-3 rounded-full bg-white text-neutral-950 text-[13.5px] font-semibold"
          >
            Patch
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet Drawer for Patch the Canvas (Exact Match to Mobile Ref A Right) */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[30px] bg-[#181B20]/90 backdrop-blur-2xl border-t border-white/18 p-5 pb-7 shadow-[0_-20px_60px_rgba(0,0,0,0.7)]"
            >
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />
              {renderPatchForm('mobile')}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
