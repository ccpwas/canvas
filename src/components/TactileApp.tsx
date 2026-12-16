'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TopNav } from './TopNav';
import { CanvasLiveView } from './CanvasLiveView';
import { VisualDiaryView } from './VisualDiaryView';
import { ExportKeepsakeModal } from './ExportKeepsakeModal';
import { audioEngine } from '@/lib/audioEngine';
import {
  createSeededState,
  createSyncChannel,
  storageRepo,
  STRANGER_PATCH_PRESETS,
} from '@/lib/storage';
import {
  ActiveTab,
  AppState,
  ARTIST_CREDIT,
  CanvasPatch,
  CanvasPhase,
  DiaryMemory,
  DiaryViewMode,
  SCENE_META,
  SceneId,
  StemId,
  StemMix,
} from '@/lib/types';

export function TactileApp() {
  const [state, setState] = useState<AppState>(() => createSeededState());
  const [hydrated, setHydrated] = useState(false);

  // Core V2 AppUIState
  const [activeTab, setActiveTab] = useState<ActiveTab>('canvas');
  const [canvasPhase, setCanvasPhase] = useState<CanvasPhase>('EXPLORE');
  const [isSoundscapeOpen, setIsSoundscapeOpen] = useState<boolean>(false);
  const [diaryViewMode, setDiaryViewMode] = useState<DiaryViewMode>('PERSONAL');
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const [incomingToast, setIncomingToast] = useState<string | null>(null);
  const [exportModalState, setExportModalState] = useState<{
    open: boolean;
    sceneId: SceneId;
    seed?: number;
    cityTrail: string[];
    artistCredit: string;
    caption?: string;
  }>({
    open: false,
    sceneId: 'window-sea',
    cityTrail: ['HK', 'Tokyo', 'London'],
    artistCredit: ARTIST_CREDIT,
  });

  const senderIdRef = useRef<string>('tab-init');
  const syncRef = useRef<ReturnType<typeof createSyncChannel> | null>(null);
  const strangerCursorRef = useRef<number>(0);

  useEffect(() => {
    senderIdRef.current = `tab-${Math.random().toString(36).slice(2, 10)}`;
    const loaded = storageRepo.loadState();
    setState(loaded);
    setHydrated(true);

    const channel = createSyncChannel(senderIdRef.current, (msg) => {
      setState(msg.state);
      audioEngine.setMix(msg.state.stemMix);
      if (msg.type === 'PATCH_ADDED') {
        const cityLabel = msg.patchCity || 'another city';
        setIncomingToast(`Live canvas evolved from ${cityLabel}`);
        setTimeout(() => setIncomingToast(null), 4200);
      }
    });
    syncRef.current = channel;

    return () => {
      channel.close();
      syncRef.current = null;
    };
  }, []);

  const commitState = (updater: (prev: AppState) => AppState, patchCity?: string) => {
    setState((prev) => {
      const next = updater(prev);
      storageRepo.saveState(next);
      syncRef.current?.broadcast(next, patchCity);
      return next;
    });
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setIsSoundscapeOpen(false);
    if (tab === 'diary') {
      setDiaryViewMode('PERSONAL');
    }
  };

  const handleTakePiece = () => {
    commitState((prev) => {
      const latest = prev.patches[prev.patches.length - 1];
      const sceneId: SceneId = latest?.sceneId ?? 'window-sea';
      const meta = SCENE_META[sceneId];
      const nowDate = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      const newMemory: DiaryMemory = {
        id: `mem-${Date.now()}`,
        dateLabel: nowDate,
        dayIndex: prev.trialDay,
        cityTrail: prev.patches.slice(-4).map((p) => p.city),
        privateNote: 'Saved this quiet moment to revisit later.',
        caption: latest?.note || '3AM, still trying to catch my breath',
        sceneId,
        title: meta.title,
        location: meta.location,
        texture: meta.textureFallback,
        stem: latest?.stem || 'cello',
        seed: (latest?.seed ?? 417) + Math.floor(Math.random() * 120),
        artistCredit: ARTIST_CREDIT,
        evolutionStageIndex: prev.patches.length - 1,
        mix: { ...prev.stemMix },
      };

      return {
        ...prev,
        memories: [newMemory, ...prev.memories],
        selectedMemoryId: newMemory.id,
        healingPlays: prev.healingPlays + 1,
      };
    });
  };

  const handleGiveBack = (payload: {
    sceneId: SceneId;
    stem: StemId;
    note: string;
  }) => {
    commitState((prev) => {
      const meta = SCENE_META[payload.sceneId];
      const boostedMix: StemMix = {
        cello:
          payload.stem === 'cello'
            ? Math.min(1, prev.stemMix.cello + 0.14)
            : prev.stemMix.cello,
        rhodes:
          payload.stem === 'rhodes'
            ? Math.min(1, prev.stemMix.rhodes + 0.14)
            : prev.stemMix.rhodes,
        air:
          payload.stem === 'air'
            ? Math.min(1, prev.stemMix.air + 0.14)
            : prev.stemMix.air,
      };

      const newPatch: CanvasPatch = {
        id: `patch-${Date.now()}`,
        city: 'HK',
        sceneId: payload.sceneId,
        texture: meta.textureFallback,
        stem: payload.stem,
        note: payload.note,
        timestamp: new Date().toISOString(),
        seed: 500 + prev.patches.length * 73,
        artistCredit: ARTIST_CREDIT,
        mix: boostedMix,
      };

      audioEngine.setMix(boostedMix);

      return {
        ...prev,
        patches: [...prev.patches, newPatch],
        stemMix: boostedMix,
        healingPlays: prev.healingPlays + 1,
      };
    }, 'HK');
  };

  const handleSimulateStrangerPatch = async () => {
    const preset =
      STRANGER_PATCH_PRESETS[
        strangerCursorRef.current % STRANGER_PATCH_PRESETS.length
      ];
    strangerCursorRef.current += 1;

    await audioEngine.playGiveBackChord(preset.stem);
    commitState((prev) => {
      const nextMix: StemMix = {
        cello: preset.stem === 'cello' ? 0.88 : 0.62,
        rhodes: preset.stem === 'rhodes' ? 0.88 : 0.64,
        air: preset.stem === 'air' ? 0.9 : 0.72,
      };
      const newPatch: CanvasPatch = {
        id: `patch-stranger-${Date.now()}`,
        city: preset.city,
        sceneId: preset.sceneId,
        texture: preset.texture,
        stem: preset.stem,
        note: preset.note,
        timestamp: new Date().toISOString(),
        seed: 800 + prev.patches.length * 91,
        artistCredit: ARTIST_CREDIT,
        mix: nextMix,
      };
      audioEngine.setMix(nextMix);
      return {
        ...prev,
        patches: [...prev.patches, newPatch],
        stemMix: nextMix,
        healingPlays: prev.healingPlays + 1,
      };
    }, preset.city);

    setActiveTab('canvas');
    setCanvasPhase('EXPLORE');
    setIncomingToast(`Incoming patch from ${preset.city} — "${preset.note}"`);
    setTimeout(() => setIncomingToast(null), 5000);
  };

  const handleToggleTrialState = () => {
    commitState((prev) => ({
      ...prev,
      trialState: prev.trialState === 'vaulted' ? 'active' : 'vaulted',
    }));
    setDiaryViewMode('PERSONAL');
  };

  const handleToggleMute = async () => {
    await audioEngine.ensureStarted();
    commitState((prev) => {
      const nextMuted = !prev.isMuted;
      audioEngine.setMuted(nextMuted);
      return { ...prev, isMuted: nextMuted };
    });
  };

  const handleResetDemo = () => {
    const fresh = storageRepo.resetState();
    setState(fresh);
    setCanvasPhase('EXPLORE');
    setIsSoundscapeOpen(false);
    setDiaryViewMode('PERSONAL');
    setDemoMode(false);
    audioEngine.setMix(fresh.stemMix);
    audioEngine.setMuted(false);
    syncRef.current?.broadcast(fresh);
    setIncomingToast('Demo state restored cleanly.');
    setTimeout(() => setIncomingToast(null), 3200);
  };

  const openCanvasExport = () => {
    const latest = state.patches[state.patches.length - 1];
    const uniqueCities = Array.from(
      new Set(state.patches.map((p) => p.city).filter((c) => c !== 'Now'))
    );
    setExportModalState({
      open: true,
      sceneId: latest?.sceneId ?? 'window-sea',
      seed: latest?.seed,
      cityTrail: uniqueCities.length > 0 ? uniqueCities : ['HK', 'Tokyo', 'London'],
      artistCredit: ARTIST_CREDIT,
      caption: latest?.note,
    });
  };

  const openMemoryExport = (memory: DiaryMemory) => {
    const trail = memory.cityTrail.filter((c) => c !== 'Now');
    setExportModalState({
      open: true,
      sceneId: memory.sceneId,
      seed: memory.seed,
      cityTrail: trail.length > 0 ? trail : ['HK', 'Tokyo', 'London'],
      artistCredit: memory.artistCredit,
      caption: memory.caption,
    });
  };

  return (
    <main className="relative min-h-[100dvh] w-full bg-[#14171B] text-white overflow-x-hidden">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        trialState={state.trialState}
        isMuted={state.isMuted}
        demoMode={demoMode}
        onToggleDemoMode={() => {
          setDemoMode((prev) => {
            const next = !prev;
            if (next) setCanvasPhase('EXPLORE');
            return next;
          });
        }}
        onToggleTrialState={handleToggleTrialState}
        onSimulateStrangerPatch={handleSimulateStrangerPatch}
        onToggleMute={handleToggleMute}
        onResetDemo={handleResetDemo}
      />

      <AnimatePresence mode="wait">
        {activeTab === 'canvas' && (
          <motion.div
            key="view-canvas"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
          >
            <CanvasLiveView
              patches={state.patches}
              canvasPhase={canvasPhase}
              isSoundscapeOpen={isSoundscapeOpen}
              demoMode={demoMode}
              isMuted={state.isMuted}
              stemMix={state.stemMix}
              healingPlays={state.healingPlays}
              incomingToast={incomingToast}
              onChangePhase={setCanvasPhase}
              onToggleSoundscape={() => setIsSoundscapeOpen((prev) => !prev)}
              onCloseSoundscape={() => setIsSoundscapeOpen(false)}
              onChangeMix={(mix) => commitState((prev) => ({ ...prev, stemMix: mix }))}
              onLogHealingInteraction={() =>
                commitState((prev) => ({
                  ...prev,
                  healingPlays: prev.healingPlays + 1,
                }))
              }
              onTakePiece={handleTakePiece}
              onGiveBack={handleGiveBack}
              onOpenExport={openCanvasExport}
              onOpenDiary={() => handleSelectTab('diary')}
            />
          </motion.div>
        )}

        {activeTab === 'diary' && (
          <motion.div
            key="view-diary"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
          >
            <VisualDiaryView
              patches={state.patches}
              memories={state.memories}
              selectedMemoryId={state.selectedMemoryId}
              diaryViewMode={diaryViewMode}
              trialState={state.trialState}
              trialDay={state.trialDay}
              privacyShield={state.privacyShield}
              onChangeViewMode={setDiaryViewMode}
              onSelectMemory={(id) =>
                commitState((prev) => ({ ...prev, selectedMemoryId: id }))
              }
              onUpdatePrivateNote={(id, note) =>
                commitState((prev) => ({
                  ...prev,
                  memories: prev.memories.map((m) =>
                    m.id === id ? { ...m, privateNote: note } : m
                  ),
                }))
              }
              onTogglePrivacyShield={() =>
                commitState((prev) => ({
                  ...prev,
                  privacyShield: !prev.privacyShield,
                }))
              }
              onOpenExport={openMemoryExport}
              onUnlockDiary={() =>
                commitState((prev) => ({ ...prev, trialState: 'unlocked' }))
              }
              onApplyEvolutionMix={(mix) =>
                commitState((prev) => ({ ...prev, stemMix: mix }))
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ExportKeepsakeModal
        open={exportModalState.open}
        onClose={() => setExportModalState((prev) => ({ ...prev, open: false }))}
        sceneId={exportModalState.sceneId}
        seed={exportModalState.seed}
        cityTrail={exportModalState.cityTrail}
        artistCredit={exportModalState.artistCredit}
        caption={exportModalState.caption}
      />

      {!hydrated && <span className="sr-only">Initializing living canvas…</span>}
    </main>
  );
}
