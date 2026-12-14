import { AppState, CanvasPatch, DiaryMemory, StemId, TextureId } from './types';

const STORAGE_KEY = 'tactile_canvas_state_v1';
const CHANNEL_NAME = 'tactile_canvas_realtime_sync_v1';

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
      texture: 'indigo',
      stem: 'air',
      note: 'Rain on the harbour glass, finally quiet.',
      timestamp: '2026-10-09T21:14:00Z',
      seed: 101,
      artistCredit: 'Sound by Hana K. — Tokyo',
      mix: { cello: 0.45, rhodes: 0.55, air: 0.85 },
    },
    {
      id: 'patch-tokyo-2',
      city: 'Tokyo',
      texture: 'amber',
      stem: 'rhodes',
      note: 'Last train home, warm streetlight on my sleeves.',
      timestamp: '2026-10-10T15:40:00Z',
      seed: 204,
      artistCredit: 'Sound by Hana K. — Tokyo',
      mix: { cello: 0.58, rhodes: 0.82, air: 0.62 },
    },
    {
      id: 'patch-london-3',
      city: 'London',
      texture: 'cream',
      stem: 'cello',
      note: 'Fog lifting over the Thames, taking one slow step.',
      timestamp: '2026-10-11T07:22:00Z',
      seed: 309,
      artistCredit: 'Sound by Hana K. — Tokyo',
      mix: { cello: 0.82, rhodes: 0.64, air: 0.7 },
    },
    {
      id: 'patch-now-4',
      city: 'Now',
      texture: 'amber',
      stem: 'cello',
      note: '3AM, still trying to catch my breath',
      timestamp: '2026-10-12T03:00:00Z',
      seed: 417,
      artistCredit: 'Sound by Hana K. — Tokyo',
      mix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    },
  ];

  const memories: DiaryMemory[] = [
    {
      id: 'mem-1',
      dateLabel: 'Oct 12',
      cityTrail: ['HK', 'Tokyo', 'London', 'Now'],
      privateNote: 'Finally exhaled tonight.',
      caption: '3AM, still trying to catch my breath',
      texture: 'amber',
      stem: 'cello',
      seed: 417,
      artistCredit: 'Sound by Hana K. — Tokyo',
      evolutionStageIndex: 3,
      mix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    },
    {
      id: 'mem-2',
      dateLabel: 'Oct 11',
      cityTrail: ['HK', 'Tokyo', 'London'],
      privateNote: 'Walked by the water without checking my phone.',
      caption: 'Fog lifting over the Thames, taking one slow step.',
      texture: 'cream',
      stem: 'rhodes',
      seed: 309,
      artistCredit: 'Sound by Hana K. — Tokyo',
      evolutionStageIndex: 2,
      mix: { cello: 0.52, rhodes: 0.86, air: 0.68 },
    },
    {
      id: 'mem-3',
      dateLabel: 'Oct 10',
      cityTrail: ['HK', 'Tokyo'],
      privateNote: 'Tea was still warm when I came back to my desk.',
      caption: 'Last train home, warm streetlight on my sleeves.',
      texture: 'indigo',
      stem: 'air',
      seed: 204,
      artistCredit: 'Sound by Hana K. — Tokyo',
      evolutionStageIndex: 1,
      mix: { cello: 0.62, rhodes: 0.54, air: 0.9 },
    },
    {
      id: 'mem-4',
      dateLabel: 'Oct 09',
      cityTrail: ['HK'],
      privateNote: 'Letting go of what I couldn’t finish today.',
      caption: 'Rain on the harbour glass, finally quiet.',
      texture: 'silver',
      stem: 'cello',
      seed: 101,
      artistCredit: 'Sound by Hana K. — Tokyo',
      evolutionStageIndex: 0,
      mix: { cello: 0.84, rhodes: 0.48, air: 0.72 },
    },
    {
      id: 'mem-5',
      dateLabel: 'Oct 08',
      cityTrail: ['HK', 'Seoul'],
      privateNote: 'A stranger’s note made the room feel less empty.',
      caption: 'Quiet skylight after a long week.',
      texture: 'amber',
      stem: 'rhodes',
      seed: 512,
      artistCredit: 'Sound by Hana K. — Tokyo',
      evolutionStageIndex: 2,
      mix: { cello: 0.6, rhodes: 0.8, air: 0.65 },
    },
    {
      id: 'mem-6',
      dateLabel: 'Oct 07',
      cityTrail: ['HK', 'Taipei', 'Tokyo'],
      privateNote: 'First night I slept before midnight.',
      caption: 'Soft amber light on paper edges.',
      texture: 'indigo',
      stem: 'air',
      seed: 625,
      artistCredit: 'Sound by Hana K. — Tokyo',
      evolutionStageIndex: 3,
      mix: { cello: 0.5, rhodes: 0.62, air: 0.88 },
    },
  ];

  return {
    canvasId: 'global-living-canvas-01',
    patches,
    memories,
    selectedMemoryId: 'mem-1',
    healingPlays: 142,
    trialState: 'active',
    trialDay: 3,
    privacyShield: true,
    stemMix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    isMuted: false,
    atmosphereX: 0.65,
    atmosphereY: 0.52,
  };
}

export const STRANGER_PATCH_PRESETS: Array<{
  city: string;
  texture: TextureId;
  stem: StemId;
  note: string;
}> = [
  {
    city: 'Seoul',
    texture: 'amber',
    stem: 'rhodes',
    note: 'Warm street tea after midnight, shoulders finally dropping.',
  },
  {
    city: 'London',
    texture: 'indigo',
    stem: 'cello',
    note: 'Listening to distant rain, reminding myself to go gently.',
  },
  {
    city: 'São Paulo',
    texture: 'cream',
    stem: 'air',
    note: 'Leaving a small patch of daylight for whoever arrives next.',
  },
  {
    city: 'Reykjavik',
    texture: 'silver',
    stem: 'cello',
    note: 'Still winter sky, breathing in for four and out for six.',
  },
];

// Repository layer designed for clean Phase 2 Supabase drop-in replacement
// Tables: canvases, canvas_patches, diary_entries, impact_logs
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
      // Ignore storage quota errors in private browsing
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
