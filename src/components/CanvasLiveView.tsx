'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronUp,
  CloudSun,
  Download,
  ExternalLink,
  HeartHandshake,
  Image as ImageIcon,
  MapPin,
  Phone,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { LiveWaveformBars, MiniWaveformIcon } from './WaveformIcon';
import { TextureSwatch } from './TextureSwatch';
import { SoundscapePopover } from './SoundscapePopover';
import { checkNoteModeration, ModerationResult } from '@/lib/storage';
import { audioEngine } from '@/lib/audioEngine';
import {
  ArtistPresetId,
  assetPath,
  ATMOSPHERE_OPTIONS,
  AtmosphereMode,
  CanvasPatch,
  CanvasPhase,
  CITY_DISPLAY_NAMES,
  getActiveStemOptions,
  getArtistPreset,
  getLocationSwatches,
  resolveSceneImagePath,
  SceneId,
  StemId,
  StemMix,
} from '@/lib/types';

interface CanvasLiveViewProps {
  patches: CanvasPatch[];
  userCity: string;
  activeArtistId: ArtistPresetId;
  canvasPhase: CanvasPhase;
  isSoundscapeOpen: boolean;
  demoMode: boolean;
  isMuted: boolean;
  isAnimated: boolean;
  atmosphere: AtmosphereMode;
  stemMix: StemMix;
  healingPlays: number;
  incomingToast: string | null;
  onChangePhase: (phase: CanvasPhase) => void;
  onToggleSoundscape: () => void;
  onCloseSoundscape: () => void;
  onToggleMute: () => void;
  onToggleAnimated: () => void;
  onChangeAtmosphere: (mode: AtmosphereMode) => void;
  onSelectArtistPreset: (presetId: ArtistPresetId) => void;
  onChangeMix: (mix: StemMix) => void;
  onLogHealingInteraction: () => void;
  onTakePiece: () => void;
  onGiveBack: (payload: {
    sceneId: SceneId;
    stem: StemId;
    note: string;
    atmosphere: AtmosphereMode;
  }) => void;
  onOpenExport: () => void;
  onOpenDiary: () => void;
}

export function CanvasLiveView({
  patches,
  userCity,
  activeArtistId,
  canvasPhase,
  isSoundscapeOpen,
  demoMode,
  isMuted,
  isAnimated,
  atmosphere,
  stemMix,
  healingPlays,
  incomingToast,
  onChangePhase,
  onToggleSoundscape,
  onCloseSoundscape,
  onToggleMute,
  onToggleAnimated,
  onChangeAtmosphere,
  onSelectArtistPreset,
  onChangeMix,
  onLogHealingInteraction,
  onTakePiece,
  onGiveBack,
  onOpenExport,
  onOpenDiary,
}: CanvasLiveViewProps) {
  const localSwatches = useMemo(() => getLocationSwatches(userCity), [userCity]);
  const activeStemOptions = useMemo(
    () => getActiveStemOptions(activeArtistId),
    [activeArtistId]
  );
  const [selectedScene, setSelectedScene] = useState<SceneId>(localSwatches[0].id);
  const [selectedStem, setSelectedStem] = useState<StemId>(activeStemOptions[0].id);
  const [note, setNote] = useState('');
  const [moderationState, setModerationState] = useState<ModerationResult | null>(null);
  const [previewScene, setPreviewScene] = useState<SceneId | null>(null);
  const [atmosphereOpen, setAtmosphereOpen] = useState(false);
  const [pasteFlash, setPasteFlash] = useState(false);
  const [actionToast, setActionToast] = useState<{
    text: string;
    showActions?: boolean;
  } | null>(null);

  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);
  const audioDockToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileAudioToggleRef = useRef<HTMLButtonElement | null>(null);

  // Keep selected swatch synced to current location's local preset list
  useEffect(() => {
    if (!localSwatches.some((s) => s.id === selectedScene)) {
      setSelectedScene(localSwatches[0].id);
    }
  }, [localSwatches, selectedScene]);

  // Keep selected stem synced to current artist preset's stems (e.g. Chamber's 4 stems)
  useEffect(() => {
    if (!activeStemOptions.some((s) => s.id === selectedStem)) {
      setSelectedStem(activeStemOptions[0].id);
    }
  }, [activeStemOptions, selectedStem]);

  const activeArtist = getArtistPreset(activeArtistId);
  const activeAtmosphereOption =
    ATMOSPHERE_OPTIONS.find((a) => a.id === atmosphere) ?? ATMOSPHERE_OPTIONS[0];
  const latestPatch = patches[patches.length - 1];
  const activeCaption = latestPatch?.note || 'Evening Light Rail in Yuen Long, finally exhaling.';
  const currentFocalScene: SceneId = latestPatch?.sceneId || 'hk-yuenlong-lrt';
  const currentFocalImg = resolveSceneImagePath(currentFocalScene, atmosphere);
  const activeSwatchMeta =
    localSwatches.find((s) => s.id === selectedScene) ?? localSwatches[0];
  const cityFullName = CITY_DISPLAY_NAMES[userCity] || userCity;

  const handleStartTake = async () => {
    if (canvasPhase !== 'EXPLORE') return;
    if (isSoundscapeOpen) {
      onCloseSoundscape();
    }
    await audioEngine.playTakeChime();
    onChangePhase('TEARING');
    setPreviewScene(null);
    setModerationState(null);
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
        setModerationState(mod);
        return;
      }
    }
    setModerationState(null);
    await audioEngine.playGiveBackChord(selectedStem);

    onGiveBack({
      sceneId: selectedScene,
      stem: selectedStem,
      note: trimmed || 'Leaving a quiet piece of warmth for whoever arrives next.',
      atmosphere,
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
    <form onSubmit={handleSubmitGiveBack} className="flex flex-col gap-3.5 md:gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[19px] md:text-[20px] font-medium text-white tracking-tight">
            Patch the Canvas
          </h2>
          <div className="flex items-center gap-1.5 text-[11.5px] text-[#F5A64B] mt-0.5">
            <MapPin className="w-3 h-3 shrink-0" />
            <span>
              {cityFullName} · {activeSwatchMeta.label} ({activeAtmosphereOption.label})
            </span>
          </div>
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

      {/* 4 Location-Scoped Hand-Painted Scene Swatches (User's Current City / Yuen Long HK) */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        {localSwatches.map((swatch) => (
          <TextureSwatch
            key={swatch.id}
            swatch={swatch}
            selected={selectedScene === swatch.id}
            onClick={() => handleSelectSwatch(swatch.id)}
          />
        ))}
      </div>

      {/* Weather / Mood Atmosphere Engine Selector (Zero Extra Image Quota) */}
      <div>
        <div className="flex items-center justify-between text-[10.5px] text-white/55 mb-1.5 px-0.5">
          <span>Atmosphere · Weather &amp; Light</span>
          <span className="text-[#F5A64B]/85">{activeAtmosphereOption.zhLabel}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ATMOSPHERE_OPTIONS.map((opt) => {
            const active = atmosphere === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeAtmosphere(opt.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#2C2824]/90 border border-[#F5A64B]/85 text-white shadow-[0_0_12px_rgba(245,166,75,0.22)]'
                    : 'bg-white/6 hover:bg-white/12 border border-white/12 text-white/75'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: opt.accent }}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Artist's Indie Music Stem Pills (4 for Chamber, 5 for synth presets) */}
      <div className="grid grid-cols-2 gap-1.5">
        {activeStemOptions.map((stem, idx) => {
          const isActive = selectedStem === stem.id;
          const spanFull =
            activeStemOptions.length % 2 === 1 && idx === activeStemOptions.length - 1;
          return (
            <button
              key={stem.id}
              type="button"
              onClick={() => handleSelectStem(stem.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-[13px] text-[12px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                spanFull ? 'col-span-2 justify-center' : ''
              } ${
                isActive
                  ? 'bg-[#2C2824]/80 border border-[#F5A64B]/85 text-white shadow-[0_0_16px_rgba(245,166,75,0.26)]'
                  : 'bg-white/6 hover:bg-white/10 border border-white/12 text-white/80'
              }`}
            >
              <MiniWaveformIcon active={isActive} />
              <span className="truncate">{stem.label}</span>
            </button>
          );
        })}
      </div>

      {/* Anonymous Note Input + Layer 1 / Layer 3 Crisis Support Moderation */}
      <div>
        <textarea
          ref={variant === 'desktop' ? noteInputRef : undefined}
          id={`patch-note-input-${variant}`}
          value={note}
          maxLength={80}
          rows={2}
          onChange={(e) => {
            setNote(e.target.value);
            if (moderationState) setModerationState(null);
          }}
          placeholder="Leave an anonymous note..."
          className="w-full rounded-[15px] bg-white/6 border border-white/12 focus:border-[#F5A64B]/65 focus:outline-none px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/45 resize-none transition-colors"
        />
        <div className="flex items-center justify-between mt-1 px-1 text-[10.5px] text-white/45">
          <span>Anonymous · Gentle space</span>
          <span>{note.length}/80</span>
        </div>

        {/* Layer 1 Abusive Filter Prompt */}
        {moderationState?.severity === 'abusive' && (
          <p className="mt-2 text-[11.5px] text-[#F5A64B] bg-[#F5A64B]/10 border border-[#F5A64B]/25 rounded-xl px-3 py-2">
            {moderationState.message}
          </p>
        )}

        {/* Layer 3 Gentle Crisis Support Card */}
        {moderationState?.severity === 'crisis' && (
          <div
            id={`crisis-support-card-${variant}`}
            data-crisis-card="true"
            className="mt-2.5 rounded-2xl bg-[#1E2430]/95 border border-[#F5A64B]/50 p-3.5 text-left shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center gap-2 text-[#FFE2B4] text-[12.5px] font-semibold mb-1.5">
              <HeartHandshake className="w-4 h-4 text-[#F5A64B] shrink-0" />
              <span>You don’t have to carry tonight alone</span>
            </div>
            <p className="text-[11.5px] text-white/75 leading-relaxed mb-2.5">
              {moderationState.message}
            </p>
            <div className="space-y-1.5 text-[11.5px]">
              <a
                href="tel:18111"
                className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/14 text-white transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-[#F5A64B]" />
                  HK 24h Mental Health Support
                </span>
                <strong className="text-[#F5A64B]">18111</strong>
              </a>
              <a
                href="tel:+85223892222"
                className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/14 text-white transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-[#F5A64B]" />
                  The Samaritans (HK 24h)
                </span>
                <strong className="text-[#F5A64B]">2389 2222</strong>
              </a>
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                <a
                  href="https://www.openup.hk"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-white/75 hover:text-white underline"
                >
                  Open Up (24/7 Chat)
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
                <a
                  href="https://findahelpline.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-white/75 hover:text-white underline"
                >
                  International Helplines
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Crisp White Pill CTA */}
      <button
        id={variant === 'desktop' ? 'give-back-submit' : 'give-back-submit-mobile'}
        type="submit"
        className="w-full py-3 rounded-full bg-white hover:bg-[#F5EFE4] active:scale-[0.99] text-neutral-950 font-semibold text-[14.5px] tracking-tight transition-all shadow-[0_8px_28px_rgba(0,0,0,0.35)] cursor-pointer"
      >
        Give Back
      </button>
    </form>
  );

  return (
    <section className="relative w-full h-[100dvh] overflow-hidden select-none">
      {/* Full-bleed Hybrid World-Scene × Torn-Paper Canvas */}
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
          isAnimated={isAnimated}
          atmosphere={atmosphere}
          enableParallax={canvasPhase === 'EXPLORE'}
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

      {/* Phase 2 (TEARING): Painted Fragment Peeling Toward Visual Diary */}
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

      {/* Tactile Paper-Press Glow on Give Back */}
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

      {/* Editorial Serif Quote Centered on Dark Indigo Center Patch */}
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

      {/* Slide-Up Indie Soundscape Popover with 4 Artist Presets & 5 Stems */}
      <SoundscapePopover
        open={isSoundscapeOpen}
        onClose={onCloseSoundscape}
        activeArtistId={activeArtistId}
        stemMix={stemMix}
        healingPlays={healingPlays}
        onSelectArtistPreset={onSelectArtistPreset}
        onChangeMix={onChangeMix}
        onLogHealingInteraction={onLogHealingInteraction}
        anchorRef={audioDockToggleRef}
        mobileAnchorRef={mobileAudioToggleRef}
      />

      {/* Desktop Bottom-Left Audio Dock + Direct Mute + Exclusive Take Piece */}
      <div className="hidden md:flex items-center gap-3 fixed left-7 bottom-7 z-20 px-4 py-2.5 rounded-[20px] bg-[#141820]/68 backdrop-blur-2xl border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.52)]">
        <button
          id="dock-mute-btn"
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute Soundscape' : 'Mute Soundscape'}
          title={isMuted ? 'Unmute Soundscape' : 'Mute Soundscape'}
          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
            isMuted
              ? 'bg-white/8 border-white/15 text-white/50 hover:text-white'
              : 'bg-[#F5A64B]/15 border-[#F5A64B]/40 text-[#F5A64B] hover:bg-[#F5A64B]/25'
          }`}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          ref={audioDockToggleRef}
          id="soundscape-dock-toggle"
          type="button"
          onClick={() => {
            audioEngine.ensureStarted();
            onToggleSoundscape();
          }}
          aria-expanded={isSoundscapeOpen}
          className="flex items-center gap-3 text-left group cursor-pointer pr-1"
        >
          <LiveWaveformBars count={9} active={!isMuted} />
          <div className="flex flex-col">
            <span className="text-[12.5px] text-white/92 group-hover:text-white transition-colors leading-tight">
              {activeArtist.credit}
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-[#F5A64B]/90 mt-0.5">
              <span>
                {isSoundscapeOpen
                  ? 'Hide Soundscape'
                  : `${activeArtist.trackTitle} · Presets & Mixer`}
              </span>
              <ChevronUp
                className={`w-3 h-3 transition-transform duration-200 ${
                  isSoundscapeOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </div>
        </button>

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

      {/* Desktop Bottom-Right Direct Static/Living Toggle + Atmosphere Engine + Export */}
      {canvasPhase === 'EXPLORE' && (
        <div className="hidden md:flex items-center gap-2 fixed right-7 bottom-7 z-20">
          {/* Atmosphere Popover */}
          <div className="relative">
            <AnimatePresence>
              {atmosphereOpen && (
                <motion.div
                  id="atmosphere-popover"
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 bottom-13 w-[224px] rounded-[20px] bg-[#141820]/94 backdrop-blur-2xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.7)] p-2.5"
                >
                  <div className="px-2 py-1 text-[10.5px] font-medium text-white/50 flex items-center justify-between">
                    <span>Atmosphere Engine</span>
                    <span>Weather &amp; Light</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {ATMOSPHERE_OPTIONS.map((opt) => {
                      const active = atmosphere === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            onChangeAtmosphere(opt.id);
                            setAtmosphereOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12px] font-medium transition-all cursor-pointer ${
                            active
                              ? 'bg-[#2C2824]/90 border border-[#F5A64B]/70 text-white'
                              : 'hover:bg-white/8 text-white/75 border border-transparent'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: opt.accent }}
                            />
                            <span>{opt.label}</span>
                          </span>
                          <span className="text-[11px] text-white/45">{opt.zhLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              id="atmosphere-picker-toggle"
              type="button"
              onClick={() => setAtmosphereOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[18px] bg-[#141820]/68 hover:bg-[#141820]/84 backdrop-blur-2xl border border-white/15 text-white/90 text-[12.5px] font-medium shadow-[0_14px_38px_rgba(0,0,0,0.48)] transition-colors cursor-pointer"
            >
              <CloudSun className="w-3.5 h-3.5 text-[#F5A64B]" />
              <span>{activeAtmosphereOption.label}</span>
            </button>
          </div>

          {/* Direct Living / Static View Toggle */}
          <button
            id="motion-mode-toggle"
            type="button"
            onClick={onToggleAnimated}
            aria-pressed={isAnimated}
            title={
              isAnimated
                ? 'Viewing Living Motion & 2.5D Parallax · Click for Static Painting'
                : 'Viewing Static Painting · Click for Living Motion'
            }
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[18px] backdrop-blur-2xl border text-[12.5px] font-medium shadow-[0_14px_38px_rgba(0,0,0,0.48)] transition-all cursor-pointer ${
              isAnimated
                ? 'bg-[#24211D]/82 border-[#F5A64B]/55 text-[#FFE5BE] hover:bg-[#2C2721]/90'
                : 'bg-[#141820]/68 border-white/15 text-white/75 hover:text-white hover:bg-[#141820]/84'
            }`}
          >
            {isAnimated ? (
              <Sparkles className="w-3.5 h-3.5 text-[#F5A64B]" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-white/70" />
            )}
            <span>{isAnimated ? 'Living' : 'Static'}</span>
          </button>

          {/* Quick Export Button (Static PNG & Animated Loop) */}
          <button
            id="canvas-export-desktop"
            type="button"
            onClick={onOpenExport}
            title="Export Static PNG or Animated Video Loop"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[18px] bg-[#141820]/68 hover:bg-[#141820]/84 backdrop-blur-2xl border border-white/15 text-white/88 text-[12.5px] font-medium shadow-[0_14px_38px_rgba(0,0,0,0.48)] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#F5A64B]" />
            <span>Export</span>
          </button>
        </div>
      )}

      {/* Desktop Right Floating Patch Panel (PATCHING phase ONLY) */}
      <AnimatePresence>
        {canvasPhase === 'PATCHING' && (
          <motion.aside
            id="desktop-patch-panel"
            initial={{ opacity: 0, x: 42 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 42 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:block fixed right-7 top-1/2 -translate-y-1/2 z-20 w-[356px] max-h-[82vh] overflow-y-auto rounded-[28px] bg-[#141820]/78 backdrop-blur-2xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.62)] p-5"
          >
            {renderPatchForm('desktop')}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Frosted Glass Dock (EXPLORE phase) */}
      {canvasPhase === 'EXPLORE' && (
        <div className="md:hidden fixed left-4 right-4 bottom-5 z-20 rounded-[24px] bg-[#141820]/76 backdrop-blur-2xl border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.6)] p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <button
              ref={mobileAudioToggleRef}
              id="soundscape-dock-toggle-mobile"
              type="button"
              onClick={() => {
                audioEngine.ensureStarted();
                onToggleSoundscape();
              }}
              className="flex items-center gap-2.5 text-left flex-1 min-w-0"
            >
              <LiveWaveformBars count={7} active={!isMuted} />
              <div className="text-xs leading-snug min-w-0">
                <div className="text-[#F5A64B] truncate">{activeArtist.trackTitle} · Presets</div>
                <div className="text-white font-medium truncate">
                  {activeArtist.artistName} — {activeArtist.city}
                </div>
              </div>
              <ChevronUp
                className={`w-4 h-4 text-[#F5A64B] shrink-0 transition-transform ${
                  isSoundscapeOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Mobile Quick Controls: Living/Static + Atmosphere + Export */}
          <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-0.5">
            <button
              id="motion-mode-toggle-mobile"
              type="button"
              onClick={onToggleAnimated}
              aria-pressed={isAnimated}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11.5px] font-medium whitespace-nowrap shrink-0 ${
                isAnimated
                  ? 'bg-[#2C261F]/90 border-[#F5A64B]/60 text-[#FFE5BE]'
                  : 'bg-white/8 border-white/14 text-white/75'
              }`}
            >
              {isAnimated ? (
                <Sparkles className="w-3 h-3 text-[#F5A64B]" />
              ) : (
                <ImageIcon className="w-3 h-3 text-white/70" />
              )}
              <span>{isAnimated ? 'Living' : 'Static'}</span>
            </button>

            <button
              id="atmosphere-cycle-mobile"
              type="button"
              onClick={() => {
                const idx = ATMOSPHERE_OPTIONS.findIndex((o) => o.id === atmosphere);
                const next = ATMOSPHERE_OPTIONS[(idx + 1) % ATMOSPHERE_OPTIONS.length];
                onChangeAtmosphere(next.id);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 border border-white/14 text-white/85 text-[11.5px] font-medium whitespace-nowrap shrink-0"
            >
              <CloudSun className="w-3 h-3 text-[#F5A64B]" />
              <span>{activeAtmosphereOption.label}</span>
            </button>

            <button
              id="canvas-export-mobile"
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 border border-white/14 text-white/85 text-[11.5px] font-medium whitespace-nowrap shrink-0 ml-auto"
            >
              <Download className="w-3 h-3 text-[#F5A64B]" />
              <span>Export</span>
            </button>
          </div>

          <button
            id="take-piece-mobile"
            type="button"
            onClick={handleStartTake}
            className="w-full py-2.5 rounded-full bg-white/14 hover:bg-white/22 border border-white/22 text-white text-[14px] font-medium transition-all"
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
            className="md:hidden fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-full max-h-[82vh] overflow-y-auto rounded-t-[30px] bg-[#141820]/94 backdrop-blur-2xl border-t border-white/18 p-5 pb-7 shadow-[0_-20px_60px_rgba(0,0,0,0.7)]"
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
