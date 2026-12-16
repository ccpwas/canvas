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

const STORAGE_KEY = 'tactile_canvas_state_v2_real';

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

export function createInitialGlobalPatches(): CanvasPatch[] {
  return [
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
}

/**
 * Real Day-1 Fresh User State:
 * Starts on Day 1 of 7 with an empty personal Visual Diary so every memory
 * is genuinely collected by the user in real time.
 */
export function createFreshState(): AppState {
  return {
    canvasId: 'global-living-canvas-v2',
    patches: createInitialGlobalPatches(),
    memories: [],
    selectedMemoryId: '',
    healingPlays: 142,
    firstVisitAt: Date.now(),
    trialState: 'active',
    trialDay: 1,
    privacyShield: false,
    userCity: 'HK',
    stemMix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    isMuted: false,
    atmosphereX: 0.65,
    atmosphereY: 0.52,
  };
}

/** Optional pitch-only helper if presenter wants to preview a populated 6-memory archive */
export function createSamplePitchMemories(): DiaryMemory[] {
  return [
    {
      id: 'sample-mem-1',
      dateLabel: 'Oct 12',
      timeLabel: '3:04 AM',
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
      evolutionStageIndex: 3,
      collectedAtPatchCount: 4,
      mix: { cello: 0.78, rhodes: 0.68, air: 0.82 },
    },
    {
      id: 'sample-mem-2',
      dateLabel: 'Oct 11',
      timeLabel: '11:18 PM',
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
      collectedAtPatchCount: 2,
      mix: { cello: 0.52, rhodes: 0.86, air: 0.68 },
    },
    {
      id: 'sample-mem-3',
      dateLabel: 'Oct 10',
      timeLabel: '8:42 PM',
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
      collectedAtPatchCount: 3,
      mix: { cello: 0.62, rhodes: 0.78, air: 0.7 },
    },
    {
      id: 'sample-mem-4',
      dateLabel: 'Oct 09',
      timeLabel: '10:15 PM',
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
      collectedAtPatchCount: 1,
      mix: { cello: 0.84, rhodes: 0.48, air: 0.88 },
    },
    {
      id: 'sample-mem-5',
      dateLabel: 'Oct 08',
      timeLabel: '9:30 PM',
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
      collectedAtPatchCount: 3,
      mix: { cello: 0.6, rhodes: 0.8, air: 0.65 },
    },
    {
      id: 'sample-mem-6',
      dateLabel: 'Oct 07',
      timeLabel: '11:52 PM',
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
      collectedAtPatchCount: 4,
      mix: { cello: 0.5, rhodes: 0.62, air: 0.88 },
    },
  ];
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

function computeRealTrialDay(firstVisitAt: number): number {
  const diffDays = Math.floor(Math.max(0, Date.now() - firstVisitAt) / 86400000);
  return Math.max(1, diffDays + 1);
}

export const storageRepo = {
  loadState(): AppState {
    if (typeof window === 'undefined') return createFreshState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createFreshState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const fallback = createFreshState();
      const firstVisitAt =
        typeof parsed.firstVisitAt === 'number' ? parsed.firstVisitAt : fallback.firstVisitAt;
      const realDay = computeRealTrialDay(firstVisitAt);
      const memories = Array.isArray(parsed.memories) ? parsed.memories : [];
      const derivedTrialState =
        parsed.trialState === 'unlocked'
          ? 'unlocked'
          : parsed.trialState === 'vaulted' || realDay > 7
          ? 'vaulted'
          : 'active';

      return {
        ...fallback,
        ...parsed,
        firstVisitAt,
        trialDay: Math.min(7, realDay),
        trialState: derivedTrialState,
        patches:
          parsed.patches && parsed.patches.length > 0 ? parsed.patches : fallback.patches,
        memories,
        selectedMemoryId:
          parsed.selectedMemoryId && memories.some((m) => m.id === parsed.selectedMemoryId)
            ? parsed.selectedMemoryId
            : memories[0]?.id ?? '',
        stemMix: parsed.stemMix ?? fallback.stemMix,
      };
    } catch {
      return createFreshState();
    }
  },

  saveState(state: AppState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  },

  resetFreshState(): AppState {
    const fresh = createFreshState();
    this.saveState(fresh);
    return fresh;
  },
};
