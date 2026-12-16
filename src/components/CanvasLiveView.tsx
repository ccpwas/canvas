'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp, Download, RotateCcw, Sparkles, X } from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { LiveWaveformBars, MiniWaveformIcon } from './WaveformIcon';
import { TextureSwatch } from './TextureSwatch';
import { SoundscapePopover } from './SoundscapePopover';
import { checkNoteModeration } from '@/lib/storage';
import { audioEngine } from '@/lib/audioEngine';
import {
  ARTIST_CREDIT,
  assetPath,
  CanvasPatch,
  CanvasPhase,
  PATCH_SWATCHES,
  SCENE_META,
  SceneId,
  STEM_OPTIONS,
  StemId,
  StemMix,
} from '@/lib/types';

interface CanvasLiveViewProps {
  patches: CanvasPatch[];
  canvasPhase: CanvasPhase;
  isSoundscapeOpen: boolean;
  demoMode: boolean;
  isMuted: boolean;
  stemMix: StemMix;
  healingPlays: number;
  incomingToast: string | null;
  onChangePhase: (phase: CanvasPhase) => void;
  onToggleSoundscape: () => void;
  onCloseSoundscape: () => void;
  onChangeMix: (mix: StemMix) => void;
  onLogHealingInteraction: () => void;
  onTakePiece: () => void;
  onGiveBack: (payload: { sceneId: SceneId; stem: StemId; note: string }) => void;
  onOpenExport: () => void;
  onOpenDiary: () => void;
}

export function CanvasLiveView({
  patches,
  canvasPhase,
  isSoundscapeOpen,
  demoMode,
  isMuted,
  stemMix,
  healingPlays,
  incomingToast,
  onChangePhase,
  onToggleSoundscape,
  onCloseSoundscape,
  onChangeMix,
  onLogHealingInteraction,
  onTakePiece,
  onGiveBack,
  onOpenExport,
  onOpenDiary,
}: CanvasLiveViewProps) {
  const [selectedScene, setSelectedScene] = useState<SceneId>('tokyo-rain-alley');
  const [selectedStem, setSelectedStem] = useState<StemId>('cello');
  const [note, setNote] = useState('');
  const [moderationWarning, setModerationWarning] = useState<string | null>(null);
  const [previewScene, setPreviewScene] = useState<SceneId | null>(null);
  const [pasteFlash, setPasteFlash] = useState(false);
  const [actionToast, setActionToast] = useState<{
    text: string;
    showActions?: boolean;
  } | null>(null);

  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);
  const audioDockToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileAudioToggleRef = useRef<HTMLButtonElement | null>(null);

  const latestPatch = patches[patches.length - 1];
  const activeCaption = latestPatch?.note || '3AM, still trying to catch my breath';
  const currentFocalScene: SceneId = latestPatch?.sceneId || 'window-sea';
  const currentFocalImg = SCENE_META[currentFocalScene]?.imagePath;

  const handleStartTake = async () => {
    if (canvasPhase !== 'EXPLORE') return;
    if (isSoundscapeOpen) {
      onCloseSoundscape();
    }
    await audioEngine.playTakeChime();
    onChangePhase('TEARING');
    setPreviewScene(null);
    setActionToast({ text: 'Saved to your Visual Diary', showActions: false });

    setTimeout(() => {
      onTakePiece();
      onChangePhase('PATCHING');
      setTimeout(() => noteInputRef.current?.focus(), 260);
    }, 620);
  };

  const handleSelectSwatch = (sceneId: SceneId) => {
    setSelectedScene(sceneId);
    setPreviewScene(sceneId);
    audioEngine.ensureStarted();
  };

  const handleSelectStem = (stem: StemId) => {
    setSelectedStem(stem);
    audioEngine.previewStem(stem);
  };

  const handleSubmitGiveBack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (canvasPhase !== 'PATCHING') return;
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
      sceneId: selectedScene,
      stem: selectedStem,
      note: trimmed || 'Leaving a quiet piece of warmth for whoever arrives next.',
    });

    setPasteFlash(true);
    setTimeout(() => setPasteFlash(false), 550);

    setPreviewScene(null);
    setNote('');
    onChangePhase('EXPLORE');
    setActionToast({
      text: demoMode
        ? 'Canvas patched — ready for the next stranger.'
        : 'Your painting settled onto the living canvas.',
      showActions: true,
    });
  };

  const renderPatchForm = (variant: 'desktop' | 'mobile') => (
    <form onSubmit={handleSubmitGiveBack} className="flex flex-col gap-4 md:gap-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[19px] md:text-[21px] font-medium text-white tracking-tight">
            Patch the Canvas
          </h2>
          {demoMode && (
            <p className="text-[11.5px] text-[#F5A64B] mt-0.5">
              Step 2: Patch the void for the next stranger
            </p>
          )}
        </div>
        {demoMode && (
          <button
            type="button"
            onClick={() => {
              setPreviewScene(null);
              onChangePhase('EXPLORE');
            }}
            title="Cancel Patch (Demo Mode)"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/15 border border-white/14 text-[11px] text-white/75 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* 4 Circular Swatches (3 Global Paintings + 1 V2 Amber Watercolor Texture — Figure 2) */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        {PATCH_SWATCHES.map((swatch) => (
          <TextureSwatch
            key={swatch.id}
            swatch={swatch}
            selected={selectedScene === swatch.id}
            onClick={() => handleSelectSwatch(swatch.id)}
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
                  ? 'bg-[#2C2824]/78 border border-[#F5A64B]/85 text-white shadow-[0_0_20px_rgba(245,166,75,0.28)]'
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
          id={`patch-note-input-${variant}`}
          value={note}
          maxLength={80}
          rows={3}
          onChange={(e) => {
            setNote(e.target.value);
            if (moderationWarning) setModerationWarning(null);
          }}
          placeholder="Leave an anonymous note..."
          className="w-full rounded-[16px] bg-white/6 border border-white/12 focus:border-[#F5A64B]/65 focus:outline-none px-4 py-3 text-[13.5px] text-white placeholder:text-white/45 resize-none transition-colors"
        />
        <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] text-white/45">
          <span>{moderationWarning ? '' : 'Anonymous · Gentle space'}</span>
          <span>{note.length}/80</span>
        </div>
        {moderationWarning && (
          <p className="mt-1.5 text-[11.5px] text-[#F5A64B] bg-[#F5A64B]/10 border border-[#F5A64B]/25 rounded-xl px-3 py-2">
            {moderationWarning}
          </p>
        )}
      </div>

      {/* Crisp White Pill CTA */}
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
      {/* Full-bleed V2 Hybrid World-Scene × Torn-Paper Canvas */}
      <div
        className="absolute inset-0"
        onClick={() => audioEngine.ensureStarted()}
      >
        <TornPaperCanvas
          mode="hybrid"
          patches={patches}
          previewScene={canvasPhase === 'PATCHING' ? previewScene : null}
          isCutoutVoid={canvasPhase === 'TEARING' || canvasPhase === 'PATCHING'}
          showCurledCorner={canvasPhase === 'EXPLORE'}
          animatePulse={canvasPhase !== 'EXPLORE' || demoMode}
        />
      </div>

      {/* Interactive Focal Piece Click Hotspot (EXPLORE phase only) */}
      {canvasPhase === 'EXPLORE' && (
        <button
          id="focal-piece-hotspot"
          type="button"
          onClick={handleStartTake}
          aria-label="Take featured piece from the canvas"
          className="absolute left-[14%] top-[16%] w-[52%] h-[32%] md:left-[16.5%] md:top-[23%] md:w-[23.5%] md:h-[54%] z-10 cursor-pointer rounded-2xl focus:outline-none group"
        >
          {demoMode && (
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#141820]/86 backdrop-blur-xl border border-[#F5A64B]/65 text-[12px] font-medium text-[#FFE6BD] shadow-[0_0_24px_rgba(245,166,75,0.4)] pointer-events-none"
            >
              <span className="w-2 h-2 rounded-full bg-[#F5A64B] animate-pulse" />
              Step 1: Take a piece that resonates
            </motion.span>
          )}
        </button>
      )}

      {/* Phase 2 (TEARING): Painted Fragment Peeling & Flying Toward Visual Diary Tab */}
      <AnimatePresence>
        {canvasPhase === 'TEARING' && (
          <motion.div
            initial={{ opacity: 1, scale: 1, rotate: 0, x: 0, y: 0 }}
            animate={{ opacity: 0, scale: 0.34, rotate: 10, x: 240, y: -320 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed left-[16%] top-[23%] w-[210px] h-[270px] rounded-[16px] overflow-hidden bg-[#F3ECDF] p-2 shadow-[0_28px_70px_rgba(245,166,75,0.55)] border border-white/70 z-30"
          >
            {currentFocalImg ? (
              <img
                src={assetPath(currentFocalImg)}
                alt="Tearing piece"
                className="w-full h-full object-cover rounded-[10px]"
              />
            ) : (
              <div className="w-full h-full rounded-[10px] bg-[#D89E5C]" />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tactile Paper-Press Confirmation Glow on Give Back */}
      <AnimatePresence>
        {pasteFlash && (
          <motion.div
            initial={{ opacity: 0.75, scale: 1.08 }}
            animate={{ opacity: 0, scale: 0.96 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none fixed left-[16.5%] top-[23%] w-[23.5%] h-[54%] rounded-[18px] ring-2 ring-[#F5A64B] bg-[#F5A64B]/20 shadow-[0_0_50px_rgba(245,166,75,0.65)] z-20"
          />
        )}
      </AnimatePresence>

      {/* High-Contrast Editorial Serif Quote Centered on Dark Indigo Center Patch (Figure 1) */}
      <div className="pointer-events-none absolute left-[10%] right-[10%] top-[51%] h-[12%] md:left-[38.5%] md:right-auto md:top-[38.5%] md:w-[26%] md:h-[23%] flex items-center justify-center z-10 px-3 text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={activeCaption}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4 }}
            className="font-serif text-[19px] sm:text-[22px] md:text-[26px] lg:text-[30px] leading-[1.24] text-[#FAF6EE] drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)] tracking-[-0.01em]"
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
            <div className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-full bg-[#141820]/90 backdrop-blur-2xl border border-[#F5A64B]/40 shadow-[0_14px_40px_rgba(0,0,0,0.55)] text-xs text-white/92">
              <Sparkles className="w-3.5 h-3.5 text-[#F5A64B] shrink-0" />
              <span className="truncate max-w-[220px] sm:max-w-none">
                {incomingToast || actionToast?.text}
              </span>
              {actionToast?.showActions && (
                <>
                  <button
                    type="button"
                    onClick={onOpenExport}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-[#F5A64B] font-medium whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDiary}
                    className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/16 text-white/85 font-medium whitespace-nowrap transition-colors cursor-pointer"
                  >
                    Diary
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setActionToast(null)}
                aria-label="Dismiss notification"
                className="text-white/50 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Up Indie Soundscape Popover (Toggled from Bottom-Left Audio Bar — Figure 1) */}
      <SoundscapePopover
        open={isSoundscapeOpen}
        onClose={onCloseSoundscape}
        stemMix={stemMix}
        healingPlays={healingPlays}
        onChangeMix={onChangeMix}
        onLogHealingInteraction={onLogHealingInteraction}
        anchorRef={audioDockToggleRef}
      />

      {/* Desktop Bottom-Left Audio Dock + Exclusive Phase 1 Take Piece Button (Figure 1) */}
      <div className="hidden md:flex items-center gap-4 fixed left-7 bottom-7 z-20 px-4 py-2.5 rounded-[20px] bg-[#141820]/66 backdrop-blur-2xl border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.52)]">
        <button
          ref={audioDockToggleRef}
          id="soundscape-dock-toggle"
          type="button"
          onClick={() => {
            audioEngine.ensureStarted();
            onToggleSoundscape();
          }}
          aria-expanded={isSoundscapeOpen}
          className="flex items-center gap-3.5 text-left group cursor-pointer pr-1"
        >
          <LiveWaveformBars count={11} active={!isMuted} />
          <div className="flex flex-col">
            <span className="text-[12.5px] text-white/90 group-hover:text-white transition-colors leading-tight">
              {ARTIST_CREDIT}
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-[#F5A64B]/90 mt-0.5">
              <span>{isSoundscapeOpen ? 'Hide Soundscape' : 'Indie Soundscape'}</span>
              <ChevronUp
                className={`w-3 h-3 transition-transform duration-200 ${
                  isSoundscapeOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </div>
        </button>

        {/* Strict State Machine Rule: Take Piece mounts ONLY in EXPLORE phase */}
        {canvasPhase === 'EXPLORE' && (
          <button
            id="take-piece-desktop"
            type="button"
            onClick={handleStartTake}
            className="px-4 py-2 rounded-full bg-white/14 hover:bg-white/22 border border-white/24 text-white text-[13px] font-medium transition-all cursor-pointer"
          >
            Take Piece
          </button>
        )}

        {canvasPhase === 'PATCHING' && (
          <span
            id="patching-status-pill"
            className="px-3.5 py-1.5 rounded-full bg-[#F5A64B]/14 border border-[#F5A64B]/40 text-[#FFE2B4] text-[12px] font-medium"
          >
            Patching canvas…
          </span>
        )}
      </div>

      {/* Strict State Machine Rule: Patch the Canvas mounts ONLY in PATCHING phase (Figure 2) */}
      <AnimatePresence>
        {canvasPhase === 'PATCHING' && (
          <motion.aside
            id="desktop-patch-panel"
            initial={{ opacity: 0, x: 42 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 42 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:block fixed right-7 top-1/2 -translate-y-1/2 z-20 w-[340px] rounded-[28px] bg-[#141820]/72 backdrop-blur-2xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.62)] p-6"
          >
            {renderPatchForm('desktop')}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Frosted Glass Dock (EXPLORE phase) */}
      {canvasPhase === 'EXPLORE' && (
        <div className="md:hidden fixed left-4 right-4 bottom-5 z-20 rounded-[24px] bg-[#141820]/74 backdrop-blur-2xl border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.6)] p-4">
          <button
            ref={mobileAudioToggleRef}
            id="soundscape-dock-toggle-mobile"
            type="button"
            onClick={() => {
              audioEngine.ensureStarted();
              onToggleSoundscape();
            }}
            className="flex items-center justify-between gap-3 mb-3.5 text-left w-full"
          >
            <div className="flex items-center gap-3">
              <LiveWaveformBars count={7} active={!isMuted} />
              <div className="text-xs leading-snug">
                <div className="text-white/60">Indie Soundscape</div>
                <div className="text-white font-medium">Hana K. — Tokyo</div>
              </div>
            </div>
            <ChevronUp
              className={`w-4 h-4 text-[#F5A64B] transition-transform ${
                isSoundscapeOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            id="take-piece-mobile"
            type="button"
            onClick={handleStartTake}
            className="w-full py-3 rounded-full bg-white/14 hover:bg-white/22 border border-white/22 text-white text-[14px] font-medium transition-all"
          >
            Take Piece
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet Drawer (PATCHING phase ONLY) */}
      <AnimatePresence>
        {canvasPhase === 'PATCHING' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-full rounded-t-[30px] bg-[#141820]/94 backdrop-blur-2xl border-t border-white/18 p-5 pb-7 shadow-[0_-20px_60px_rgba(0,0,0,0.7)]"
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
