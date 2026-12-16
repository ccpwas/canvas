import {
  AppState,
  ARTIST_CREDIT,
  CanvasPatch,
  DiaryMemory,
  SCENE_META,
  SceneId,
  StemId,
  TextureId,
} from './types';

const STORAGE_KEY = 'tactile_canvas_state_v2';
const CHANNEL_NAME = 'tactile_canvas_realtime_sync_v2';

export const BLOCKED_WORDS = [
  'kill',
  'suicide',
  'die',
  'hate',
  'stupid',
  'worthless',
  'idiot',
  'abuse',
  'hurt yourself',
];

export function checkNoteModeration(text: string): { ok: boolean; message?: string } {
  const lower = text.toLowerCase();
  for (const word of BLOCKED_WORDS) {
    if (lower.includes(word)) {
      return {
        ok: false,
        message:
          'Let’s keep this shared space gentle. Please rephrase with a softer or more supportive note.',
      };
    }
  }
  return { ok: true };
}

export function createSeededState(): AppState {
  const patches: CanvasPatch[] = [
    {
      id: 'patch-hk-1',
      city: 'HK',
      sceneId: 'tokyo-rain-alley',
      texture: 'indigo',
      stem: 'air',
      note: 'Rain on the harbour glass, finally quiet.',
      timestamp: '2026-10-09T21:14:00Z',
      seed: 101,
      artistCredit: ARTIST_CREDIT,
      mix: { cello: 0.45, rhodes: 0.55, air: 0.85 },
    },
    {
      id: 'patch-tokyo-2',
      city: 'Tokyo',
      sceneId: 'hokkaido-snow',
      texture: 'amber',
      stem: 'rhodes',
      note: 'Last train home, warm streetlight on my sleeves.',
      timestamp: '2026-10-10T15:40:00Z',
      seed: 204,
      artistCredit: ARTIST_CREDIT,
      mix: { cello: 0.58, rhodes: 0.82, air: 0.62 },
    },
    {
      id: 'patch-london-3',
      city: 'London',
      sceneId: 'lisbon-tram',
      texture: 'cream',
      stem: 'cello',
      note: 'Fog lifting over the river, taking one slow step.',
      timestamp: '2026-10-11T07:22:00Z',
      seed: 309,
      artistCredit: ARTIST_CREDIT,
      mix: { cello: 0.82, rhodes: 0.64, air: 0.7 },
    },
    {
      id: 'patch-now-4',
      city: 'Now',
      sceneId: 'window-sea',
      texture: 'amber',
      stem: 'cello',
      note: '3AM, still trying to catch my breath',
      timestamp: '2026-10-12T03:00:00Z',
      seed: 417,
      artistCredit: ARTIST_CREDIT,
      mix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    },
  ];

  // Figure 3: Collected Memories 2x2 painted grid (Window, Hokkaido Snow, Lisbon Tram, Tokyo Rainy Alley + 2 archive pieces)
  const memories: DiaryMemory[] = [
    {
      id: 'mem-1',
      dateLabel: 'Oct 12',
      dayIndex: 3,
      cityTrail: ['HK', 'Tokyo', 'London', 'Now'],
      privateNote: 'Finally exhaled tonight.',
      caption: '3AM, still trying to catch my breath',
      sceneId: 'window-sea',
      title: SCENE_META['window-sea'].title,
      location: SCENE_META['window-sea'].location,
      texture: 'amber',
      stem: 'cello',
      seed: 417,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 2,
      mix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    },
    {
      id: 'mem-2',
      dateLabel: 'Oct 11',
      dayIndex: 2,
      cityTrail: ['HK', 'Tokyo', 'London'],
      privateNote: 'Walked through quiet snow in my head until my pulse slowed.',
      caption: 'Quiet winter dawn, one slow breath at a time.',
      sceneId: 'hokkaido-snow',
      title: SCENE_META['hokkaido-snow'].title,
      location: SCENE_META['hokkaido-snow'].location,
      texture: 'silver',
      stem: 'rhodes',
      seed: 309,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 1,
      mix: { cello: 0.52, rhodes: 0.86, air: 0.68 },
    },
    {
      id: 'mem-3',
      dateLabel: 'Oct 10',
      dayIndex: 2,
      cityTrail: ['HK', 'Tokyo'],
      privateNote: 'Tea was still warm when I came back to my desk.',
      caption: 'Golden hour tram gliding down quiet cobblestones.',
      sceneId: 'lisbon-tram',
      title: SCENE_META['lisbon-tram'].title,
      location: SCENE_META['lisbon-tram'].location,
      texture: 'amber',
      stem: 'rhodes',
      seed: 204,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 2,
      mix: { cello: 0.62, rhodes: 0.78, air: 0.7 },
    },
    {
      id: 'mem-4',
      dateLabel: 'Oct 09',
      dayIndex: 1,
      cityTrail: ['HK'],
      privateNote: 'Letting go of what I couldn’t finish today.',
      caption: 'Rain on lantern glass, finally quiet.',
      sceneId: 'tokyo-rain-alley',
      title: SCENE_META['tokyo-rain-alley'].title,
      location: SCENE_META['tokyo-rain-alley'].location,
      texture: 'indigo',
      stem: 'air',
      seed: 101,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 0,
      mix: { cello: 0.84, rhodes: 0.48, air: 0.88 },
    },
    {
      id: 'mem-5',
      dateLabel: 'Oct 08',
      dayIndex: 1,
      cityTrail: ['HK', 'Seoul'],
      privateNote: 'A stranger’s note made the room feel less empty.',
      caption: 'Sunlit coastal terrace after a heavy week.',
      sceneId: 'mediterranean-terrace',
      title: SCENE_META['mediterranean-terrace'].title,
      location: SCENE_META['mediterranean-terrace'].location,
      texture: 'cream',
      stem: 'rhodes',
      seed: 512,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 2,
      mix: { cello: 0.6, rhodes: 0.8, air: 0.65 },
    },
    {
      id: 'mem-6',
      dateLabel: 'Oct 07',
      dayIndex: 1,
      cityTrail: ['HK', 'Taipei', 'Tokyo'],
      privateNote: 'First night I slept before midnight.',
      caption: 'Crescent moon over calm midnight water.',
      sceneId: 'starry-sea',
      title: SCENE_META['starry-sea'].title,
      location: SCENE_META['starry-sea'].location,
      texture: 'indigo',
      stem: 'air',
      seed: 625,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 3,
      mix: { cello: 0.5, rhodes: 0.62, air: 0.88 },
    },
  ];

  return {
    canvasId: 'global-living-canvas-v2',
    patches,
    memories,
    selectedMemoryId: 'mem-1',
    healingPlays: 142,
    trialState: 'active',
    trialDay: 3,
    privacyShield: false,
    stemMix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    isMuted: false,
    atmosphereX: 0.65,
    atmosphereY: 0.52,
  };
}

export const STRANGER_PATCH_PRESETS: Array<{
  city: string;
  sceneId: SceneId;
  texture: TextureId;
  stem: StemId;
  note: string;
}> = [
  {
    city: 'Seoul',
    sceneId: 'tokyo-rain-alley',
    texture: 'indigo',
    stem: 'rhodes',
    note: 'Warm street tea after midnight, shoulders finally dropping.',
  },
  {
    city: 'London',
    sceneId: 'hokkaido-snow',
    texture: 'silver',
    stem: 'cello',
    note: 'Listening to distant rain, reminding myself to go gently.',
  },
  {
    city: 'Lisbon',
    sceneId: 'lisbon-tram',
    texture: 'amber',
    stem: 'air',
    note: 'Leaving a small patch of golden daylight for whoever arrives next.',
  },
  {
    city: 'Amalfi',
    sceneId: 'mediterranean-terrace',
    texture: 'cream',
    stem: 'cello',
    note: 'Salt air through an open window, breathing in for four and out for six.',
  },
];

export const storageRepo = {
  loadState(): AppState {
    if (typeof window === 'undefined') return createSeededState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeededState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const fallback = createSeededState();
      return {
        ...fallback,
        ...parsed,
        patches: parsed.patches && parsed.patches.length > 0 ? parsed.patches : fallback.patches,
        memories: parsed.memories && parsed.memories.length > 0 ? parsed.memories : fallback.memories,
        stemMix: parsed.stemMix ?? fallback.stemMix,
      };
    } catch {
      return createSeededState();
    }
  },

  saveState(state: AppState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  },

  resetState(): AppState {
    const fresh = createSeededState();
    this.saveState(fresh);
    return fresh;
  },
};

export interface SyncMessage {
  type: 'STATE_SYNC' | 'PATCH_ADDED';
  senderId: string;
  state: AppState;
  patchCity?: string;
}

export function createSyncChannel(
  senderId: string,
  onMessage: (msg: SyncMessage) => void
): { broadcast: (state: AppState, patchCity?: string) => void; close: () => void } {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return {
      broadcast: () => {},
      close: () => {},
    };
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event: MessageEvent<SyncMessage>) => {
    const data = event.data;
    if (!data || data.senderId === senderId) return;
    onMessage(data);
  };

  return {
    broadcast: (state: AppState, patchCity?: string) => {
      const payload: SyncMessage = {
        type: patchCity ? 'PATCH_ADDED' : 'STATE_SYNC',
        senderId,
        state,
        patchCity,
      };
      channel.postMessage(payload);
    },
    close: () => {
      channel.close();
    },
  };
}
