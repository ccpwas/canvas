'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  Globe,
  HeartHandshake,
  Lock,
  Pause,
  X,
} from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { MiniWaveformIcon } from './WaveformIcon';
import { audioEngine } from '@/lib/audioEngine';
import {
  assetPath,
  CanvasPatch,
  DiaryMemory,
  DiaryViewMode,
  SCENE_META,
  StemMix,
  TrialState,
} from '@/lib/types';

interface VisualDiaryViewProps {
  patches: CanvasPatch[];
  memories: DiaryMemory[];
  selectedMemoryId: string;
  diaryViewMode: DiaryViewMode;
  trialState: TrialState;
  trialDay: number;
  privacyShield: boolean;
  onChangeViewMode: (mode: DiaryViewMode) => void;
  onSelectMemory: (id: string) => void;
  onUpdatePrivateNote: (id: string, note: string) => void;
  onTogglePrivacyShield: () => void;
  onOpenExport: (memory: DiaryMemory) => void;
  onUnlockDiary: () => void;
  onApplyEvolutionMix: (mix: StemMix) => void;
}

export function VisualDiaryView({
  patches,
  memories,
  selectedMemoryId,
  diaryViewMode,
  trialState,
  trialDay,
  privacyShield,
  onChangeViewMode,
  onSelectMemory,
  onUpdatePrivateNote,
  onTogglePrivacyShield,
  onOpenExport,
  onUnlockDiary,
  onApplyEvolutionMix,
}: VisualDiaryViewProps) {
  const activeMemory =
    memories.find((m) => m.id === selectedMemoryId) ?? memories[0];

  const [evolutionIdx, setEvolutionIdx] = useState<number>(
    Math.min(patches.length - 1, activeMemory?.evolutionStageIndex ?? 2)
  );
  const [isPlayingMemory, setIsPlayingMemory] = useState<boolean>(false);
  const [paywallModalOpen, setPaywallModalOpen] = useState<boolean>(false);
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly'>('annual');

  useEffect(() => {
    if (!activeMemory) return;
    setEvolutionIdx(
      Math.max(0, Math.min(patches.length - 1, activeMemory.evolutionStageIndex))
    );
  }, [activeMemory, patches.length]);

  // Privacy Shield: auto-enable blur if user switches tabs while shield is on
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !privacyShield) {
        // Respect explicit toggle; if already on, it remains blurred
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [privacyShield]);

  const handleScrub = (idx: number) => {
    setEvolutionIdx(idx);
    const patch = patches[idx];
    if (patch?.mix) {
      onApplyEvolutionMix(patch.mix);
      audioEngine.setMix(patch.mix);
    }
  };

  const handleTogglePlaySound = async () => {
    const started = await audioEngine.ensureStarted();
    if (!started) return;
    if (isPlayingMemory) {
      audioEngine.setMuted(true);
      setIsPlayingMemory(false);
    } else {
      audioEngine.setMuted(false);
      const patchMix = patches[evolutionIdx]?.mix ?? activeMemory.mix;
      audioEngine.setMix(patchMix);
      setIsPlayingMemory(true);
    }
  };

  const milestones = patches.slice(0, 6);
  const clampedIdx = Math.max(0, Math.min(milestones.length - 1, evolutionIdx));
  const progressPct =
    milestones.length > 1 ? (clampedIdx / (milestones.length - 1)) * 100 : 100;

  // State 3B — Day 8+ Safely Archived Vaulted Paywall
  if (trialState === 'vaulted') {
    return (
      <section className="relative min-h-[100dvh] w-full bg-[#14171B] text-white overflow-x-hidden pt-24 pb-36 px-5 md:px-10">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#DF8A2E]/12 blur-[120px]" />
          <div className="absolute -bottom-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#223B6E]/18 blur-[120px]" />
        </div>

        <div className="relative z-10 max-w-[1060px] mx-auto">
          <div className="mb-7">
            <h1 className="text-[24px] md:text-[28px] font-semibold tracking-tight text-white">
              Visual Diary
            </h1>
            <p className="text-[14px] text-white/55 mt-1">Safely Archived</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
            {memories.slice(0, 6).map((mem) => {
              const imgPath = SCENE_META[mem.sceneId]?.imagePath;
              return (
                <div
                  key={mem.id}
                  className="relative aspect-[4/3] rounded-[22px] overflow-hidden border border-white/12 bg-[#1A1D21]"
                >
                  <div className="w-full h-full blur-[10px] scale-105 opacity-75">
                    {imgPath ? (
                      <img
                        src={assetPath(imgPath)}
                        alt={mem.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#B87333]" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-[#14171B]/35 backdrop-blur-[3px] flex items-center justify-center">
                    <div className="w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white/85 shadow-lg">
                      <Lock className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="fixed bottom-5 md:bottom-7 left-4 right-4 z-30 flex justify-center pointer-events-none">
            <div className="pointer-events-auto w-full max-w-[460px] rounded-[28px] bg-[#1B1D21]/86 backdrop-blur-2xl border border-white/18 shadow-[0_24px_80px_rgba(0,0,0,0.78)] p-5 md:p-6 text-center">
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3.5 md:hidden" />
              <h2 className="text-[20px] md:text-[22px] font-semibold tracking-tight text-white">
                Keep your living memories
              </h2>
              <p className="text-[13.5px] text-white/65 mt-1.5 mb-5">
                Unlock full timeline, World Canvas evolution &amp; private notes
              </p>
              <button
                id="unlock-visual-diary-cta"
                type="button"
                onClick={() => setPaywallModalOpen(true)}
                className="w-full py-3.5 rounded-full bg-white hover:bg-[#F5EFE4] text-neutral-950 font-semibold text-[14.5px] transition-all shadow-[0_10px_30px_rgba(0,0,0,0.4)] cursor-pointer"
              >
                Unlock Visual Diary
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {paywallModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPaywallModalOpen(false)}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[460px] rounded-[28px] bg-[#171A20]/95 backdrop-blur-2xl border border-white/16 shadow-[0_32px_90px_rgba(0,0,0,0.8)] p-6 md:p-7 text-left"
              >
                <button
                  type="button"
                  onClick={() => setPaywallModalOpen(false)}
                  aria-label="Close subscription modal"
                  className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-white/70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <h3 className="text-[21px] font-semibold tracking-tight text-white">
                  Living Visual Diary
                </h3>
                <p className="text-[13px] text-white/60 mt-1">
                  Every memory you collected is safely preserved. Choose a calm plan to
                  reopen your archive.
                </p>

                <div className="grid grid-cols-2 gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('annual')}
                    className={`rounded-[18px] p-4 text-left border transition-all cursor-pointer ${
                      selectedPlan === 'annual'
                        ? 'bg-[#2A2622]/70 border-[#F5A64B]/85 shadow-[0_0_20px_rgba(245,166,75,0.22)]'
                        : 'bg-white/5 border-white/12 hover:bg-white/8'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#F5A64B]">Annual</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F5A64B]/15 text-[#F5A64B]">
                        Save 35%
                      </span>
                    </div>
                    <div className="text-xl font-semibold text-white mt-2">
                      $4.99<span className="text-xs font-normal text-white/55">/mo</span>
                    </div>
                    <div className="text-[11px] text-white/45 mt-0.5">$59.88 billed yearly</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan('monthly')}
                    className={`rounded-[18px] p-4 text-left border transition-all cursor-pointer ${
                      selectedPlan === 'monthly'
                        ? 'bg-[#2A2622]/70 border-[#F5A64B]/85 shadow-[0_0_20px_rgba(245,166,75,0.22)]'
                        : 'bg-white/5 border-white/12 hover:bg-white/8'
                    }`}
                  >
                    <span className="text-xs font-medium text-white/75">Monthly</span>
                    <div className="text-xl font-semibold text-white mt-2">
                      $7.99<span className="text-xs font-normal text-white/55">/mo</span>
                    </div>
                    <div className="text-[11px] text-white/45 mt-0.5">Cancel anytime</div>
                  </button>
                </div>

                <div className="mt-4 rounded-[16px] bg-white/5 border border-white/10 p-3.5 flex items-start gap-3">
                  <HeartHandshake className="w-4 h-4 text-[#F5A64B] shrink-0 mt-0.5" />
                  <p className="text-[12px] leading-relaxed text-white/70">
                    <span className="text-white font-medium">
                      Impact-Weighted Royalties:
                    </span>{' '}
                    A fixed 25% of every subscription directly funds independent ambient
                    musicians based on Healing Plays logged.
                  </p>
                </div>

                <ul className="mt-4 space-y-2 text-[12.5px] text-white/75">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#F5A64B]" />
                    Unlimited Living Visual Diary archive &amp; World Canvas replay
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#F5A64B]" />
                    Private notes with instant Privacy Shield blur
                  </li>
                </ul>

                <button
                  id="simulate-subscribe-btn"
                  type="button"
                  onClick={() => {
                    onUnlockDiary();
                    setPaywallModalOpen(false);
                  }}
                  className="mt-6 w-full py-3.5 rounded-full bg-white hover:bg-[#F5EFE4] text-neutral-950 font-semibold text-[14px] transition-all cursor-pointer"
                >
                  Simulate Subscribe (Demo Unlock)
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  }

  // =========================================================================
  // MODE B: WORLD CANVAS (Add-On Evolution View Mode — Exact Match to Figure 4)
  // =========================================================================
  if (diaryViewMode === 'WORLD_CANVAS') {
    const activeMilestonePatch = milestones[clampedIdx] ?? patches[patches.length - 1];
    const worldCaption =
      activeMilestonePatch?.note || activeMemory?.caption || '3AM, still trying to catch my breath';

    return (
      <section
        id="world-canvas-mode"
        className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#14171B]"
      >
        {/* Full-Bleed Hybrid Global Canvas Surrounding User's Anchored Piece */}
        <div className="absolute inset-0">
          <TornPaperCanvas
            mode="hybrid"
            patches={patches}
            stageCount={clampedIdx + 1}
            focalSceneOverride={activeMemory?.sceneId ?? 'window-sea'}
            showCurledCorner
          />
        </div>

        {/* Top Overlay Row: Back to My Diary (left) + World Canvas mode indicator (right) */}
        <div className="fixed top-[66px] md:top-[84px] left-4 right-4 md:left-7 md:right-7 z-30 flex items-center justify-between pointer-events-none">
          <button
            id="back-to-my-diary"
            type="button"
            onClick={() => onChangeViewMode('PERSONAL')}
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#141820]/74 hover:bg-[#141820]/90 backdrop-blur-2xl border border-white/18 text-white text-[12.5px] md:text-[13.5px] font-medium shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Diary</span>
          </button>

          <div
            id="world-canvas-badge"
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#141820]/74 backdrop-blur-2xl border border-white/18 text-white/92 text-[12.5px] md:text-[13.5px] font-medium shadow-[0_12px_36px_rgba(0,0,0,0.5)]"
          >
            <Globe className="w-3.5 h-3.5 text-[#F5A64B]" />
            <span>World Canvas</span>
          </div>
        </div>

        {/* Anchored Tag: "Your Piece · Oct 12" Over Top-Right of User's Highlighted Piece */}
        <div className="pointer-events-none fixed left-[42%] top-[17%] md:left-[31.5%] md:top-[26%] z-20">
          <span
            id="world-your-piece-tag"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141820]/82 backdrop-blur-xl border border-[#F5A64B]/55 text-[11.5px] md:text-[12px] font-medium text-[#FAF6EE] shadow-[0_8px_28px_rgba(0,0,0,0.55)] whitespace-nowrap"
          >
            Your Piece · {activeMemory?.dateLabel ?? 'Oct 12'}
          </span>
        </div>

        {/* Center Dark Indigo Patch Editorial Caption */}
        <div className="pointer-events-none absolute left-[10%] right-[10%] top-[51%] h-[12%] md:left-[38.5%] md:right-auto md:top-[38.5%] md:w-[26%] md:h-[23%] flex items-center justify-center z-10 px-3 text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={worldCaption}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="font-serif text-[19px] sm:text-[22px] md:text-[26px] lg:text-[30px] leading-[1.24] text-[#FAF6EE] drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)]"
            >
              {worldCaption}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Bottom-Center Floating Dock: Live Canvas Evolution Timeline Scrubber (Figure 4) */}
        <div className="fixed bottom-5 md:bottom-7 left-4 right-4 z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-[540px] rounded-[22px] bg-[#141820]/78 backdrop-blur-2xl border border-white/16 px-6 py-4 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
            <div className="text-center mb-3.5">
              <span className="text-[13px] text-white/85 font-medium tracking-tight">
                Live Canvas Evolution
              </span>
            </div>

            <div className="relative pt-1 pb-6">
              <div className="h-[2.5px] w-full rounded-full bg-white/18 relative">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E89A3C] via-[#F5A64B] to-[#FFE2B4] transition-all duration-200"
                  style={{
                    width: `${progressPct}%`,
                    boxShadow: '0 0 12px rgba(245, 166, 75, 0.72)',
                  }}
                />
              </div>

              <div className="absolute inset-x-0 top-0 flex items-center justify-between">
                {milestones.map((patch, idx) => {
                  const reached = idx <= clampedIdx;
                  const isCurrent = idx === clampedIdx;
                  return (
                    <button
                      key={patch.id}
                      id={`world-milestone-${idx}`}
                      type="button"
                      onClick={() => handleScrub(idx)}
                      className="group flex flex-col items-center cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full transition-all ${
                          isCurrent
                            ? 'bg-[#FFE4BA] ring-4 ring-[#F5A64B]/40 shadow-[0_0_16px_#F5A64B] scale-110'
                            : reached
                            ? 'bg-[#F5A64B] shadow-[0_0_8px_rgba(245,166,75,0.6)]'
                            : 'bg-white/35 group-hover:bg-white/60'
                        }`}
                      />
                      <span
                        className={`mt-2.5 text-[11.5px] md:text-[12px] transition-colors ${
                          isCurrent
                            ? 'text-white font-medium'
                            : 'text-white/55 group-hover:text-white/85'
                        }`}
                      >
                        {patch.city}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // MODE A: MY VISUAL DIARY (Default Personal Sanctuary — Exact Match to Figure 3)
  // =========================================================================
  return (
    <section className="relative min-h-[100dvh] w-full bg-[#14171B] text-white overflow-x-hidden pt-20 md:pt-24 pb-12 px-4 md:px-8">
      {/* Studio Ambient Corner Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-16 w-[460px] h-[460px] rounded-full bg-[#DF8A2E]/12 blur-[130px]" />
        <div className="absolute -bottom-24 -left-16 w-[460px] h-[460px] rounded-full bg-[#152A54]/20 blur-[130px]" />
      </div>

      <div className="relative z-10 max-w-[1160px] mx-auto">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-2 mb-5 md:mb-7">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <h1 className="text-[20px] sm:text-[24px] md:text-[28px] font-semibold tracking-tight text-white whitespace-nowrap">
              Visual Diary
            </h1>
            <span className="px-2.5 py-0.5 md:px-3 md:py-1 rounded-full bg-white/8 border border-white/14 text-[11px] md:text-[12.5px] text-white/75 font-medium whitespace-nowrap">
              {trialState === 'unlocked' ? 'Pro Unlocked' : `Day ${trialDay} of 7`}
            </span>
          </div>

          {/* Interactive Privacy Shield Pill (Blurs BOTH Private Note & Collected Artwork) */}
          <button
            id="privacy-shield-toggle"
            type="button"
            onClick={onTogglePrivacyShield}
            aria-pressed={privacyShield}
            className="inline-flex items-center gap-2 md:gap-2.5 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-[#1B1D21]/72 backdrop-blur-xl border border-white/15 hover:border-white/25 transition-colors cursor-pointer shrink-0"
          >
            <Lock className="w-3.5 h-3.5 text-white/70 shrink-0" />
            <span className="text-[11.5px] md:text-[13px] text-white/88 font-medium whitespace-nowrap">
              Privacy Shield
            </span>
            <span
              className={`relative inline-flex w-8 h-4 md:w-9 md:h-5 rounded-full transition-colors duration-200 shrink-0 ${
                privacyShield
                  ? 'bg-gradient-to-r from-[#E89A3C] to-[#F5A64B]'
                  : 'bg-white/20'
              }`}
            >
              <span
                className={`inline-block w-3 h-3 md:w-4 md:h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 mt-[2px] ${
                  privacyShield
                    ? 'translate-x-[17px] md:translate-x-[18px]'
                    : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Desktop 2-Column Gallery (~58% Left / ~42% Right) — NO evolution timeline here! */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-stretch">
          {/* LEFT COLUMN (7/12 ~ 58.3%) */}
          <div className="md:col-span-7 flex flex-col">
            <div className="relative w-full aspect-[4/4.4] md:aspect-[4/3.65] rounded-[24px] overflow-hidden border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.55)] bg-[#1A1D21]">
              <div
                className={`w-full h-full transition-all duration-300 ${
                  privacyShield ? 'blur-[14px] scale-105' : ''
                }`}
              >
                <TornPaperCanvas
                  mode="diary-card"
                  diarySceneId={activeMemory?.sceneId ?? 'window-sea'}
                  diarySeed={activeMemory?.seed ?? 417}
                />
              </div>

              {privacyShield && (
                <button
                  type="button"
                  onClick={onTogglePrivacyShield}
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#14171B]/35 backdrop-blur-xs text-white/90 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-[#141820]/80 border border-white/20 flex items-center justify-center">
                    <Eye className="w-5 h-5 text-[#F5A64B]" />
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#141820]/80 border border-white/15">
                    Protected by Privacy Shield · Tap to reveal
                  </span>
                </button>
              )}

              {/* Bottom Overlay Bar with 3 Glass Pills (Exact Match to Figure 3) */}
              <div className="absolute inset-x-3.5 bottom-3.5 md:inset-x-4 md:bottom-4 z-20 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    id="diary-play-sound"
                    type="button"
                    onClick={handleTogglePlaySound}
                    className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 rounded-full bg-[#141820]/70 hover:bg-[#141820]/88 backdrop-blur-xl border border-white/20 text-white text-[12px] md:text-[13px] font-medium transition-all cursor-pointer"
                  >
                    {isPlayingMemory ? (
                      <Pause className="w-3.5 h-3.5 text-[#F5A64B]" />
                    ) : (
                      <MiniWaveformIcon active={false} />
                    )}
                    <span>{isPlayingMemory ? 'Pause Sound' : 'Play Sound'}</span>
                  </button>

                  <button
                    id="diary-export-keepsake"
                    type="button"
                    onClick={() => onOpenExport(activeMemory)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 rounded-full bg-[#141820]/70 hover:bg-[#141820]/88 backdrop-blur-xl border border-white/20 text-white text-[12px] md:text-[13px] font-medium transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-white/85" />
                    <span>Export Keepsake</span>
                  </button>
                </div>

                {/* Dedicated Add-On View Mode Trigger: World Canvas (Figure 3 -> Figure 4) */}
                <button
                  id="diary-world-canvas-btn"
                  type="button"
                  onClick={() => onChangeViewMode('WORLD_CANVAS')}
                  className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 rounded-full bg-[#141820]/74 hover:bg-[#141820]/92 backdrop-blur-xl border border-white/22 hover:border-[#F5A64B]/60 text-white text-[12px] md:text-[13px] font-medium transition-all cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-[#F5A64B]" />
                  <span>World Canvas</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (5/12 ~ 41.7%) */}
          <div className="md:col-span-5 flex flex-col gap-5">
            {/* Private Note Card */}
            <div className="relative rounded-[22px] bg-[#1B1D21]/68 backdrop-blur-2xl border border-white/14 p-5 shadow-[0_16px_45px_rgba(0,0,0,0.4)] overflow-hidden">
              <div className="flex items-center gap-2 text-[12.5px] text-white/55 mb-2.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Private Note · {activeMemory?.dateLabel ?? 'Oct 12'}</span>
              </div>

              <div className="relative">
                <textarea
                  id="diary-private-note-input"
                  value={activeMemory?.privateNote ?? ''}
                  onChange={(e) => onUpdatePrivateNote(activeMemory.id, e.target.value)}
                  rows={2}
                  placeholder="Write a quiet note for yourself..."
                  className={`w-full bg-transparent text-[15.5px] md:text-[16.5px] text-white/95 placeholder:text-white/35 resize-none focus:outline-none leading-relaxed transition-all duration-300 ${
                    privacyShield ? 'blur-[14px] select-none pointer-events-none' : ''
                  }`}
                />

                {privacyShield && (
                  <button
                    type="button"
                    onClick={onTogglePrivacyShield}
                    className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-[#14171B]/55 backdrop-blur-sm border border-white/12 text-[12px] text-white/88 hover:text-white transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#F5A64B]" />
                    <span>Protected by Privacy Shield · Tap to view</span>
                  </button>
                )}
              </div>
            </div>

            {/* Collected Memories 2x2 Painted Grid (Figure 3) */}
            <div className="flex-1 rounded-[24px] bg-[#1B1D21]/68 backdrop-blur-2xl border border-white/14 p-5 shadow-[0_16px_45px_rgba(0,0,0,0.4)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] md:text-[17px] font-medium text-white tracking-tight">
                  Collected Memories
                </h2>
                <span className="text-[11.5px] text-white/45">
                  {memories.length} pieces
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 max-h-[340px] overflow-y-auto pr-1">
                {memories.map((mem) => {
                  const isActive = mem.id === activeMemory?.id;
                  const imgPath = SCENE_META[mem.sceneId]?.imagePath;
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => onSelectMemory(mem.id)}
                      className={`relative aspect-[4/3] rounded-[16px] overflow-hidden transition-all cursor-pointer bg-[#141820] ${
                        isActive
                          ? 'ring-2 ring-[#F5A64B] shadow-[0_0_22px_rgba(245,166,75,0.36)]'
                          : 'ring-1 ring-white/12 opacity-85 hover:opacity-100 hover:ring-white/30'
                      }`}
                    >
                      {imgPath ? (
                        <img
                          src={assetPath(imgPath)}
                          alt={mem.title}
                          className={`w-full h-full object-cover transition-all duration-300 ${
                            privacyShield ? 'blur-[10px] scale-105' : ''
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#D89E5C] to-[#9E5C24]" />
                      )}
                      <span className="absolute left-2 bottom-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] text-white/88">
                        {mem.dateLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
