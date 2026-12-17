'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TopNav } from './TopNav';
import { CanvasLiveView } from './CanvasLiveView';
import { WorldGlobeView } from './WorldGlobeView';
import { VisualDiaryView } from './VisualDiaryView';
import { ExportKeepsakeModal } from './ExportKeepsakeModal';
import { audioEngine } from '@/lib/audioEngine';
import {
  createFreshState,
  createInitialGlobalPatches,
  createSamplePitchMemories,
  storageRepo,
  STRANGER_PATCH_PRESETS,
} from '@/lib/storage';
import {
  connectRealtimeRoom,
  generateRoomCode,
  getOrCreateRoomId,
  PeerPresence,
  RealtimeRoomHandle,
  SyncStatus,
} from '@/lib/realtimeRoom';
import {
  ActiveTab,
  AppState,
  ARTIST_CREDIT,
  ArtistPresetId,
  AtmosphereMode,
  CanvasPatch,
  CanvasPhase,
  DiaryMemory,
  getArtistPreset,
  SCENE_META,
  SceneId,
  StemId,
  StemMix,
  WorldCanvasPin,
} from '@/lib/types';

export function TactileApp() {
  const [state, setState] = useState<AppState>(() => createFreshState());
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('canvas');
  const [canvasPhase, setCanvasPhase] = useState<CanvasPhase>('EXPLORE');
  const [isSoundscapeOpen, setIsSoundscapeOpen] = useState<boolean>(false);
  const [demoMode, setDemoMode] = useState<boolean>(false);

  // Live Multi-Device Sync State
  const [roomId, setRoomId] = useState<string>('');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [peers, setPeers] = useState<PeerPresence[]>([]);

  const [incomingToast, setIncomingToast] = useState<string | null>(null);
  const [exportModalState, setExportModalState] = useState<{
    open: boolean;
    sceneId: SceneId;
    atmosphere: AtmosphereMode;
    artistPresetId: ArtistPresetId;
    mix: StemMix;
    seed?: number;
    cityTrail: string[];
    artistCredit: string;
    caption?: string;
  }>({
    open: false,
    sceneId: 'hk-yuenlong-lrt',
    atmosphere: 'natural',
    artistPresetId: 'chamber',
    mix: getArtistPreset('chamber').defaultMix,
    cityTrail: ['HK', 'Tokyo', 'London'],
    artistCredit: ARTIST_CREDIT,
  });

  const clientIdRef = useRef<string>('client-init');
  const roomHandleRef = useRef<RealtimeRoomHandle | null>(null);
  const strangerCursorRef = useRef<number>(0);

  useEffect(() => {
    clientIdRef.current = `u_${Math.random().toString(36).slice(2, 10)}`;
    const loaded = storageRepo.loadState();
    setState(loaded);
    audioEngine.setArtistPreset(loaded.activeArtistId, false);
    audioEngine.setMix(loaded.stemMix);
    const initialRoom = getOrCreateRoomId();
    setRoomId(initialRoom);
    setHydrated(true);
  }, []);

  // Connect cross-device MQTT + BroadcastChannel room whenever roomId changes
  useEffect(() => {
    if (!hydrated || !roomId) return;

    const handle = connectRealtimeRoom({
      roomId,
      clientId: clientIdRef.current,
      initialCity: state.userCity,
      onStatus: setSyncStatus,
      onPeersChange: setPeers,
      onSharedCanvas: (payload) => {
        setState((prev) => {
          const mergedPatches =
            payload.patches.length >= prev.patches.length
              ? payload.patches
              : prev.patches;
          const nextArtist = payload.artistPresetId ?? prev.activeArtistId;
          const nextAtmosphere = payload.atmosphere ?? prev.atmosphere;
          const next: AppState = {
            ...prev,
            patches: mergedPatches,
            healingPlays: Math.max(prev.healingPlays, payload.healingPlays),
            activeArtistId: nextArtist,
            atmosphere: nextAtmosphere,
            stemMix: payload.latestMix ?? prev.stemMix,
          };
          storageRepo.saveState(next);
          return next;
        });

        if (payload.artistPresetId) {
          audioEngine.setArtistPreset(payload.artistPresetId, false);
        }
        if (payload.latestMix) {
          audioEngine.setMix(payload.latestMix);
        }

        if (payload.event === 'PATCH_ADDED') {
          const msg = payload.notePreview
            ? `Someone in ${payload.senderCity} patched the canvas — "${payload.notePreview}"`
            : `Someone in ${payload.senderCity} just patched the canvas`;
          setIncomingToast(msg);
          setTimeout(() => setIncomingToast(null), 5000);
        } else if (payload.event === 'PIECE_TAKEN') {
          setIncomingToast(`Someone in ${payload.senderCity} just collected a piece`);
          setTimeout(() => setIncomingToast(null), 3500);
        }
      },
    });

    roomHandleRef.current = handle;
    return () => {
      handle.close();
      roomHandleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, roomId]);

  useEffect(() => {
    if (!hydrated) return;
    roomHandleRef.current?.publishPresence(state.userCity, canvasPhase);
  }, [hydrated, state.userCity, canvasPhase]);

  const commitState = (updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      storageRepo.saveState(next);
      return next;
    });
  };

  const handleSelectTab = (tab: ActiveTab) => {
    const prevTab = activeTab;
    setActiveTab(tab);
    setIsSoundscapeOpen(false);

    if (tab === 'diary' && prevTab !== 'diary') {
      // Fade out outside Canvas music cleanly so Visual Diary has its own dedicated sound space
      audioEngine.fadeOut(0.65);
    } else if (prevTab === 'diary' && tab !== 'diary') {
      // Leaving Visual Diary: fade out any diary playback and restore Canvas soundscape if unmuted
      audioEngine.fadeOut(0.4);
      setTimeout(() => {
        audioEngine.setArtistPreset(state.activeArtistId, false);
        audioEngine.setMix(state.stemMix);
        if (!state.isMuted) {
          audioEngine.fadeIn(0.65);
        }
      }, 420);
    }
  };

  const handleJoinRoom = (code: string) => {
    setRoomId(code);
    try {
      window.localStorage.setItem('evolving_canvas_room_id_v2', code);
      const url = new URL(window.location.href);
      url.searchParams.set('room', code);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
    setIncomingToast(`Joined live room ${code}`);
    setTimeout(() => setIncomingToast(null), 3000);
  };

  // Leave Room: cleanly disconnect, mint brand-new room code, reset shared canvas database cleanly
  // while keeping this device's own private Visual Diary untouched!
  const handleLeaveRoom = () => {
    roomHandleRef.current?.close();
    roomHandleRef.current = null;

    const freshCode = generateRoomCode();
    const freshPatches = createInitialGlobalPatches();

    commitState((prev) => ({
      ...prev,
      patches: freshPatches,
    }));
    setCanvasPhase('EXPLORE');
    setPeers([]);
    setRoomId(freshCode);

    try {
      window.localStorage.setItem('evolving_canvas_room_id_v2', freshCode);
      const url = new URL(window.location.href);
      url.searchParams.set('room', freshCode);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }

    setIncomingToast(`Left previous room · Started fresh room ${freshCode}`);
    setTimeout(() => setIncomingToast(null), 4000);
  };

  const handleSelectArtistPreset = (presetId: ArtistPresetId) => {
    const preset = getArtistPreset(presetId);
    audioEngine.setArtistPreset(presetId, true);
    commitState((prev) => ({
      ...prev,
      activeArtistId: presetId,
      stemMix: { ...preset.defaultMix },
    }));
  };

  const handleVisitCityCanvas = (pin: WorldCanvasPin) => {
    const preset = getArtistPreset(pin.artistPresetId);
    audioEngine.setArtistPreset(pin.artistPresetId, true);
    const meta = SCENE_META[pin.sceneId];

    commitState((prev) => {
      const visitPatch: CanvasPatch = {
        id: `visit-${pin.id}-${Date.now()}`,
        city: pin.city,
        sceneId: pin.sceneId,
        texture: meta.textureFallback,
        stem: 'cello',
        note: pin.caption,
        timestamp: new Date().toISOString(),
        seed: 600 + prev.patches.length * 41,
        artistCredit: preset.credit,
        mix: { ...preset.defaultMix },
      };
      return {
        ...prev,
        activeArtistId: pin.artistPresetId,
        stemMix: { ...preset.defaultMix },
        patches: [...prev.patches, visitPatch],
      };
    });

    setActiveTab('canvas');
    setCanvasPhase('EXPLORE');
    setIncomingToast(`Viewing ${pin.city} canvas · ${pin.moodLabel}`);
    setTimeout(() => setIncomingToast(null), 3800);
  };

  const handleTakePiece = () => {
    let nextPatches: CanvasPatch[] = [];
    let nextHealing = state.healingPlays + 1;
    let senderCity = state.userCity;

    commitState((prev) => {
      const latest = prev.patches[prev.patches.length - 1];
      const sceneId: SceneId = latest?.sceneId ?? 'hk-harbour-dusk';
      const meta = SCENE_META[sceneId];
      const activeArtist = getArtistPreset(prev.activeArtistId);
      const now = new Date();
      const dateLabel = now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      const timeLabel = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });

      const newMemory: DiaryMemory = {
        id: `mem-${Date.now()}`,
        dateLabel,
        timeLabel,
        dayIndex: prev.trialDay,
        cityTrail: prev.patches.slice(-4).map((p) => p.city),
        privateNote: '',
        caption: latest?.note || 'Evening Light Rail in Yuen Long, finally exhaling.',
        sceneId,
        title: meta.title,
        location: meta.location,
        texture: meta.textureFallback,
        stem: latest?.stem || 'cello',
        seed: (latest?.seed ?? 417) + Math.floor(Math.random() * 120),
        artistCredit: activeArtist.credit,
        evolutionStageIndex: prev.patches.length - 1,
        collectedAtPatchCount: prev.patches.length,
        mix: { ...prev.stemMix },
        atmosphere: prev.atmosphere,
        artistPresetId: prev.activeArtistId,
      };

      nextPatches = prev.patches;
      nextHealing = prev.healingPlays + 1;
      senderCity = prev.userCity;

      return {
        ...prev,
        memories: [newMemory, ...prev.memories],
        selectedMemoryId: newMemory.id,
        healingPlays: nextHealing,
      };
    });

    roomHandleRef.current?.publishCanvas({
      senderCity,
      event: 'PIECE_TAKEN',
      patches: nextPatches,
      healingPlays: nextHealing,
    });
  };

  const handleGiveBack = (payload: {
    sceneId: SceneId;
    stem: StemId;
    note: string;
    atmosphere: AtmosphereMode;
  }) => {
    let updatedPatches: CanvasPatch[] = [];
    let updatedHealing = state.healingPlays + 1;
    let updatedMix: StemMix = state.stemMix;
    const senderCity = state.userCity;

    commitState((prev) => {
      const meta = SCENE_META[payload.sceneId];
      const activeArtist = getArtistPreset(prev.activeArtistId);
      const boostedMix: StemMix = {
        cello:
          payload.stem === 'cello'
            ? Math.min(1, prev.stemMix.cello + 0.14)
            : prev.stemMix.cello,
        rhodes:
          payload.stem === 'rhodes'
            ? Math.min(1, prev.stemMix.rhodes + 0.14)
            : prev.stemMix.rhodes,
        guitar:
          payload.stem === 'guitar'
            ? Math.min(1, prev.stemMix.guitar + 0.14)
            : prev.stemMix.guitar,
        air:
          payload.stem === 'air'
            ? Math.min(1, prev.stemMix.air + 0.14)
            : prev.stemMix.air,
        rain:
          payload.stem === 'rain'
            ? Math.min(1, prev.stemMix.rain + 0.14)
            : prev.stemMix.rain,
      };

      const newPatch: CanvasPatch = {
        id: `patch-${Date.now()}`,
        city: prev.userCity || 'HK',
        sceneId: payload.sceneId,
        texture: meta.textureFallback,
        stem: payload.stem,
        note: payload.note,
        timestamp: new Date().toISOString(),
        seed: 500 + prev.patches.length * 73,
        artistCredit: activeArtist.credit,
        artistPresetId: prev.activeArtistId,
        mix: boostedMix,
        atmosphere: payload.atmosphere,
      };

      updatedPatches = [...prev.patches, newPatch];
      updatedHealing = prev.healingPlays + 1;
      updatedMix = boostedMix;
      audioEngine.setMix(boostedMix);

      return {
        ...prev,
        patches: updatedPatches,
        stemMix: boostedMix,
        healingPlays: updatedHealing,
        atmosphere: payload.atmosphere,
      };
    });

    roomHandleRef.current?.publishCanvas({
      senderCity,
      event: 'PATCH_ADDED',
      patches: updatedPatches,
      healingPlays: updatedHealing,
      artistPresetId: state.activeArtistId,
      atmosphere: payload.atmosphere,
      latestMix: updatedMix,
      notePreview: payload.note,
    });
  };

  const handleSimulateStrangerPatch = async () => {
    const preset =
      STRANGER_PATCH_PRESETS[
        strangerCursorRef.current % STRANGER_PATCH_PRESETS.length
      ];
    strangerCursorRef.current += 1;

    await audioEngine.playGiveBackChord(preset.stem);
    let updatedPatches: CanvasPatch[] = [];
    let updatedHealing = state.healingPlays + 1;
    let updatedMix: StemMix = state.stemMix;

    commitState((prev) => {
      const nextMix: StemMix = {
        cello: preset.stem === 'cello' ? 0.88 : 0.62,
        rhodes: preset.stem === 'rhodes' ? 0.88 : 0.64,
        guitar: preset.stem === 'guitar' ? 0.88 : 0.4,
        air: preset.stem === 'air' ? 0.9 : 0.72,
        rain: preset.stem === 'rain' ? 0.88 : 0.5,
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
      updatedPatches = [...prev.patches, newPatch];
      updatedHealing = prev.healingPlays + 1;
      updatedMix = nextMix;
      audioEngine.setMix(nextMix);
      return {
        ...prev,
        patches: updatedPatches,
        stemMix: nextMix,
        healingPlays: updatedHealing,
      };
    });

    roomHandleRef.current?.publishCanvas({
      senderCity: preset.city,
      event: 'PATCH_ADDED',
      patches: updatedPatches,
      healingPlays: updatedHealing,
      latestMix: updatedMix,
      notePreview: preset.note,
    });

    setActiveTab('canvas');
    setCanvasPhase('EXPLORE');
    setIncomingToast(`Incoming patch from ${preset.city} — "${preset.note}"`);
    setTimeout(() => setIncomingToast(null), 5000);
  };

  const handleLoadSampleDiary = () => {
    const samples = createSamplePitchMemories();
    commitState((prev) => ({
      ...prev,
      memories: samples,
      selectedMemoryId: samples[0].id,
      trialDay: 3,
      trialState: 'active',
    }));
  };

  const handleToggleTrialState = () => {
    commitState((prev) => ({
      ...prev,
      trialState: prev.trialState === 'vaulted' ? 'active' : 'vaulted',
    }));
  };

  const handleToggleMute = async () => {
    await audioEngine.ensureStarted();
    commitState((prev) => {
      const nextMuted = !prev.isMuted;
      audioEngine.setMuted(nextMuted);
      return { ...prev, isMuted: nextMuted };
    });
  };

  const handleResetFresh = () => {
    const fresh = storageRepo.resetFreshState();
    setState(fresh);
    setCanvasPhase('EXPLORE');
    setIsSoundscapeOpen(false);
    setDemoMode(false);
    audioEngine.setArtistPreset(fresh.activeArtistId, true);
    audioEngine.setMuted(false);
    roomHandleRef.current?.publishCanvas({
      senderCity: fresh.userCity,
      event: 'SYNC',
      patches: fresh.patches,
      healingPlays: fresh.healingPlays,
      latestMix: fresh.stemMix,
    });
    setIncomingToast('Reset to fresh Day 1 sanctuary.');
    setTimeout(() => setIncomingToast(null), 3200);
  };

  const openMemoryExport = (memory: DiaryMemory) => {
    const trail = memory.cityTrail.filter((c) => c !== 'Now');
    const resolvedArtist: ArtistPresetId = memory.artistPresetId ?? state.activeArtistId;
    const personalThought = memory.privateNote?.trim() || undefined;
    setExportModalState({
      open: true,
      sceneId: memory.sceneId,
      atmosphere: memory.atmosphere ?? state.atmosphere,
      artistPresetId: resolvedArtist,
      mix: memory.mix ?? getArtistPreset(resolvedArtist).defaultMix,
      seed: memory.seed,
      cityTrail: trail.length > 0 ? trail : ['HK', 'Tokyo', 'London'],
      artistCredit: memory.artistCredit,
      caption: personalThought,
    });
  };

  const handleToggleAnimated = () => {
    commitState((prev) => ({ ...prev, isAnimated: !prev.isAnimated }));
  };

  const handleChangeAtmosphere = (atmosphere: AtmosphereMode) => {
    commitState((prev) => ({ ...prev, atmosphere }));
  };

  const latestPatchNote =
    state.patches[state.patches.length - 1]?.note ||
    'Evening Light Rail in Yuen Long, finally exhaling.';

  return (
    <main className="relative min-h-[100dvh] w-full bg-[#14171B] text-white overflow-x-hidden">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        roomId={roomId || 'SYNC'}
        syncStatus={syncStatus}
        peers={peers}
        userCity={state.userCity}
        memoryCount={state.memories.length}
        trialState={state.trialState}
        isMuted={state.isMuted}
        demoMode={demoMode}
        onChangeUserCity={(city) => commitState((prev) => ({ ...prev, userCity: city }))}
        onJoinRoom={handleJoinRoom}
        onLeaveRoom={handleLeaveRoom}
        onToggleDemoMode={() => {
          setDemoMode((prev) => {
            const next = !prev;
            if (next) setCanvasPhase('EXPLORE');
            return next;
          });
        }}
        onToggleTrialState={handleToggleTrialState}
        onLoadSampleDiary={handleLoadSampleDiary}
        onSimulateStrangerPatch={handleSimulateStrangerPatch}
        onToggleMute={handleToggleMute}
        onResetFresh={handleResetFresh}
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
              userCity={state.userCity}
              activeArtistId={state.activeArtistId}
              canvasPhase={canvasPhase}
              isSoundscapeOpen={isSoundscapeOpen}
              demoMode={demoMode}
              isMuted={state.isMuted}
              isAnimated={state.isAnimated}
              atmosphere={state.atmosphere}
              stemMix={state.stemMix}
              healingPlays={state.healingPlays}
              incomingToast={incomingToast}
              onChangePhase={setCanvasPhase}
              onToggleSoundscape={() => setIsSoundscapeOpen((prev) => !prev)}
              onCloseSoundscape={() => setIsSoundscapeOpen(false)}
              onToggleMute={handleToggleMute}
              onToggleAnimated={handleToggleAnimated}
              onChangeAtmosphere={handleChangeAtmosphere}
              onSelectArtistPreset={handleSelectArtistPreset}
              onChangeMix={(mix) => commitState((prev) => ({ ...prev, stemMix: mix }))}
              onLogHealingInteraction={() =>
                commitState((prev) => ({
                  ...prev,
                  healingPlays: prev.healingPlays + 1,
                }))
              }
              onTakePiece={handleTakePiece}
              onGiveBack={handleGiveBack}
              onOpenDiary={() => handleSelectTab('diary')}
            />
          </motion.div>
        )}

        {activeTab === 'world' && (
          <motion.div
            key="view-world"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
          >
            <WorldGlobeView
              peers={peers}
              userCity={state.userCity}
              latestNote={latestPatchNote}
              onListenPreset={handleSelectArtistPreset}
              onVisitCityCanvas={handleVisitCityCanvas}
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
              memories={state.memories}
              selectedMemoryId={state.selectedMemoryId}
              trialState={state.trialState}
              trialDay={state.trialDay}
              privacyShield={state.privacyShield}
              isAnimated={state.isAnimated}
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
              onToggleAnimated={handleToggleAnimated}
              onOpenExport={openMemoryExport}
              onUnlockDiary={() =>
                commitState((prev) => ({ ...prev, trialState: 'unlocked' }))
              }
              onReturnToCanvas={() => handleSelectTab('canvas')}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ExportKeepsakeModal
        open={exportModalState.open}
        onClose={() => setExportModalState((prev) => ({ ...prev, open: false }))}
        sceneId={exportModalState.sceneId}
        atmosphere={exportModalState.atmosphere}
        defaultAnimated={state.isAnimated}
        artistPresetId={exportModalState.artistPresetId}
        initialMix={exportModalState.mix}
        seed={exportModalState.seed}
        username={state.username ?? ''}
        onChangeUsername={(name) =>
          commitState((prev) => ({ ...prev, username: name }))
        }
        artistCredit={exportModalState.artistCredit}
        caption={exportModalState.caption}
      />

      {!hydrated && <span className="sr-only">Initializing living canvas…</span>}
    </main>
  );
}
