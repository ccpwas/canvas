'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Eye,
  HeartHandshake,
  Image as ImageIcon,
  Lock,
  Pause,
  Sparkles,
  X,
} from 'lucide-react';
import { TornPaperCanvas } from './TornPaperCanvas';
import { MiniWaveformIcon } from './WaveformIcon';
import { audioEngine } from '@/lib/audioEngine';
import {
  assetPath,
  DiaryMemory,
  resolveArtistPresetId,
  resolveSceneImagePath,
  TrialState,
} from '@/lib/types';

interface VisualDiaryViewProps {
  memories: DiaryMemory[];
  selectedMemoryId: string;
  trialState: TrialState;
  trialDay: number;
  privacyShield: boolean;
  isAnimated: boolean;
  onSelectMemory: (id: string) => void;
  onUpdatePrivateNote: (id: string, note: string) => void;
  onTogglePrivacyShield: () => void;
  onToggleAnimated: () => void;
  onOpenExport: (memory: DiaryMemory) => void;
  onUnlockDiary: () => void;
  onReturnToCanvas: () => void;
}

export function VisualDiaryView({
  memories,
  selectedMemoryId,
  trialState,
  trialDay,
  privacyShield,
  isAnimated,
  onSelectMemory,
  onUpdatePrivateNote,
  onTogglePrivacyShield,
  onToggleAnimated,
  onOpenExport,
  onUnlockDiary,
  onReturnToCanvas,
}: VisualDiaryViewProps) {
  const activeMemory =
    memories.find((m) => m.id === selectedMemoryId) ?? memories[0] ?? null;

  const [isPlayingMemory, setIsPlayingMemory] = useState<boolean>(false);
  const isPlayingMemoryRef = useRef<boolean>(false);
  const playingMemoryIdRef = useRef<string | null>(null);
  const [paywallModalOpen, setPaywallModalOpen] = useState<boolean>(false);
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly'>('annual');

  useEffect(() => {
    isPlayingMemoryRef.current = isPlayingMemory;
  }, [isPlayingMemory]);

  // Automatically fade out diary sound whenever the user leaves the Visual Diary tab
  useEffect(() => {
    return () => {
      if (isPlayingMemoryRef.current) {
        audioEngine.fadeOut(0.5);
        isPlayingMemoryRef.current = false;
        playingMemoryIdRef.current = null;
      }
    };
  }, []);

  // When switching to another Collected Memory while playing: fade out old card, then fade in new card's exact sound
  useEffect(() => {
    if (!isPlayingMemory || !activeMemory) return;
    if (playingMemoryIdRef.current === activeMemory.id) return;

    playingMemoryIdRef.current = activeMemory.id;
    const targetPreset = resolveArtistPresetId(
      activeMemory.artistPresetId,
      activeMemory.artistCredit
    );
    audioEngine.fadeOut(0.28);
    const timer = setTimeout(() => {
      if (!isPlayingMemoryRef.current) return;
      void audioEngine.playMemorySound(targetPreset, activeMemory.mix);
    }, 300);

    return () => clearTimeout(timer);
  }, [activeMemory, isPlayingMemory]);

  const handleTogglePlaySound = async () => {
    if (!activeMemory) return;
    if (isPlayingMemory) {
      audioEngine.fadeOut(0.45);
      playingMemoryIdRef.current = null;
      setIsPlayingMemory(false);
    } else {
      const targetPreset = resolveArtistPresetId(
        activeMemory.artistPresetId,
        activeMemory.artistCredit
      );
      playingMemoryIdRef.current = activeMemory.id;
      const ok = await audioEngine.playMemorySound(targetPreset, activeMemory.mix);
      if (ok) setIsPlayingMemory(true);
    }
  };

  // Day 8+ Safely Archived Vaulted Paywall
  if (trialState === 'vaulted') {
    const vaultItems = memories.slice(0, 6);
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
            {(vaultItems.length > 0 ? vaultItems : [null, null, null, null, null, null]).map(
              (mem, idx) => {
                const imgPath = mem
                  ? resolveSceneImagePath(mem.sceneId, mem.atmosphere)
                  : '/scenes/hk-yuenlong-lrt.jpg';
                return (
                  <div
                    key={mem ? mem.id : `placeholder-${idx}`}
                    className="relative aspect-[4/3] rounded-[22px] overflow-hidden border border-white/12 bg-[#1A1D21]"
                  >
                    <div className="w-full h-full blur-[10px] scale-105 opacity-70">
                      {imgPath ? (
                        <img
                          src={assetPath(imgPath)}
                          alt={mem?.title ?? 'Archived memory'}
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
              }
            )}
          </div>

          <div className="fixed bottom-5 md:bottom-7 left-4 right-4 z-30 flex justify-center pointer-events-none">
            <div className="pointer-events-auto w-full max-w-[460px] rounded-[28px] bg-[#1B1D21]/86 backdrop-blur-2xl border border-white/18 shadow-[0_24px_80px_rgba(0,0,0,0.78)] p-5 md:p-6 text-center">
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3.5 md:hidden" />
              <h2 className="text-[20px] md:text-[22px] font-semibold tracking-tight text-white">
                Keep your living memories
              </h2>
              <p className="text-[13.5px] text-white/65 mt-1.5 mb-5">
                Unlock full archive, soundscape replays &amp; private notes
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
                    Unlimited Living Visual Diary archive &amp; soundscape replays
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
                  Unlock Living Visual Diary
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  }

  // Real Empty Day-1 State
  if (!activeMemory) {
    return (
      <section className="relative min-h-[100dvh] w-full bg-[#14171B] text-white overflow-x-hidden pt-24 pb-16 px-4 md:px-8 flex flex-col">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-16 w-[460px] h-[460px] rounded-full bg-[#DF8A2E]/12 blur-[130px]" />
          <div className="absolute -bottom-24 -left-16 w-[460px] h-[460px] rounded-full bg-[#152A54]/20 blur-[130px]" />
        </div>

        <div className="relative z-10 max-w-[1160px] w-full mx-auto flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-8">
            <div className="flex items-center gap-2.5 md:gap-3">
              <h1 className="text-[20px] sm:text-[24px] md:text-[28px] font-semibold tracking-tight text-white">
                Visual Diary
              </h1>
              <span className="px-3 py-1 rounded-full bg-white/8 border border-white/14 text-[11.5px] md:text-[12.5px] text-white/75 font-medium">
                {trialState === 'unlocked' ? 'Pro Unlocked' : `Day ${trialDay} of 7`}
              </span>
            </div>
          </div>

          <div
            id="diary-empty-state"
            className="flex-1 flex items-center justify-center py-6"
          >
            <div className="w-full max-w-[540px] rounded-[30px] bg-[#1B1D21]/68 backdrop-blur-2xl border border-white/14 shadow-[0_28px_80px_rgba(0,0,0,0.55)] p-7 md:p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#F5A64B]/12 border border-[#F5A64B]/30 flex items-center justify-center mx-auto mb-5">
                <Sparkles className="w-6 h-6 text-[#F5A64B]" />
              </div>
              <h2 className="font-serif text-[24px] md:text-[28px] text-[#FAF6EE] leading-snug">
                Your Visual Diary is quiet and ready
              </h2>
              <p className="text-[14px] text-white/62 leading-relaxed mt-3 mb-7 max-w-[420px] mx-auto">
                Take a resonant piece from{' '}
                <strong className="text-white/90 font-medium">Canvas</strong> to keep your
                first living memory. Its soundscape and your private reflection will stay
                here—saved privately on your device.
              </p>
              <button
                id="diary-empty-go-canvas"
                type="button"
                onClick={onReturnToCanvas}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-[#F5EFE4] text-neutral-950 font-semibold text-[14.5px] transition-all shadow-[0_10px_30px_rgba(0,0,0,0.38)] cursor-pointer"
              >
                <span>Explore Canvas</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Personal Visual Diary View
  return (
    <section className="relative min-h-[100dvh] w-full bg-[#14171B] text-white overflow-x-hidden pt-20 md:pt-24 pb-12 px-4 md:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-16 w-[460px] h-[460px] rounded-full bg-[#DF8A2E]/12 blur-[130px]" />
        <div className="absolute -bottom-24 -left-16 w-[460px] h-[460px] rounded-full bg-[#152A54]/20 blur-[130px]" />
      </div>

      <div className="relative z-10 max-w-[1160px] mx-auto">
        <div className="flex items-center justify-between gap-2 mb-5 md:mb-7">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <h1 className="text-[20px] sm:text-[24px] md:text-[28px] font-semibold tracking-tight text-white whitespace-nowrap">
              Visual Diary
            </h1>
            <span className="px-2.5 py-0.5 md:px-3 md:py-1 rounded-full bg-white/8 border border-white/14 text-[11px] md:text-[12.5px] text-white/75 font-medium whitespace-nowrap">
              {trialState === 'unlocked' ? 'Pro Unlocked' : `Day ${trialDay} of 7`}
            </span>
          </div>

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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-stretch">
          <div className="md:col-span-7 flex flex-col">
            <div className="relative w-full aspect-[4/4.4] md:aspect-[4/3.65] rounded-[24px] overflow-hidden border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.55)] bg-[#1A1D21]">
              <div
                className={`w-full h-full transition-all duration-300 ${
                  privacyShield ? 'blur-[14px] scale-105' : ''
                }`}
              >
                <TornPaperCanvas
                  mode="diary-card"
                  diarySceneId={activeMemory.sceneId}
                  diarySeed={activeMemory.seed}
                  isAnimated={isAnimated && !privacyShield}
                  atmosphere={activeMemory.atmosphere ?? 'natural'}
                  enableParallax={isAnimated && !privacyShield}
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

              <div className="absolute inset-x-3.5 bottom-3.5 md:inset-x-4 md:bottom-4 z-20 flex flex-wrap items-center gap-2">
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
                  id="diary-motion-toggle"
                  type="button"
                  onClick={onToggleAnimated}
                  aria-pressed={isAnimated}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 md:px-4 rounded-full backdrop-blur-xl border text-[12px] md:text-[13px] font-medium transition-all cursor-pointer ${
                    isAnimated
                      ? 'bg-[#26211B]/82 border-[#F5A64B]/60 text-[#FFE5BE]'
                      : 'bg-[#141820]/70 hover:bg-[#141820]/88 border-white/20 text-white/85'
                  }`}
                >
                  {isAnimated ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#F5A64B]" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5 text-white/75" />
                  )}
                  <span>{isAnimated ? 'Living' : 'Static'}</span>
                </button>

                <button
                  id="diary-export-btn"
                  type="button"
                  onClick={() => onOpenExport(activeMemory)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 rounded-full bg-[#141820]/70 hover:bg-[#141820]/88 backdrop-blur-xl border border-white/20 text-white text-[12px] md:text-[13px] font-medium transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-white/85" />
                  <span>Export</span>
                </button>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col gap-5">
            <div className="relative rounded-[22px] bg-[#1B1D21]/68 backdrop-blur-2xl border border-white/14 p-5 shadow-[0_16px_45px_rgba(0,0,0,0.4)] overflow-hidden">
              <div className="flex items-center justify-between gap-2 text-[12.5px] text-white/55 mb-2.5">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Private Note · {activeMemory.dateLabel}
                    {activeMemory.timeLabel ? ` · ${activeMemory.timeLabel}` : ''}
                  </span>
                </div>
                <span className="text-[10.5px] text-white/40">Saved locally</span>
              </div>

              <div className="relative">
                <textarea
                  id="diary-private-note-input"
                  value={activeMemory.privateNote}
                  onChange={(e) => onUpdatePrivateNote(activeMemory.id, e.target.value)}
                  rows={3}
                  placeholder="How did this moment feel? (Private, saved only on your device)"
                  className={`w-full bg-transparent text-[15px] md:text-[16px] text-white/95 placeholder:text-white/35 resize-none focus:outline-none leading-relaxed transition-all duration-300 ${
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

            <div className="flex-1 rounded-[24px] bg-[#1B1D21]/68 backdrop-blur-2xl border border-white/14 p-5 shadow-[0_16px_45px_rgba(0,0,0,0.4)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] md:text-[17px] font-medium text-white tracking-tight">
                  Collected Memories
                </h2>
                <span className="text-[11.5px] text-white/45">
                  {memories.length} {memories.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 max-h-[340px] overflow-y-auto pr-1">
                {memories.map((mem) => {
                  const isActive = mem.id === activeMemory.id;
                  const imgPath = resolveSceneImagePath(mem.sceneId, mem.atmosphere);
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
