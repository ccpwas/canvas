import {
  AppState,
  ARTIST_CREDIT,
  CanvasPatch,
  DiaryMemory,
  getArtistPreset,
  SCENE_META,
  SceneId,
  StemId,
  StemMix,
  TextureId,
} from './types';

const STORAGE_KEY = 'tactile_canvas_state_v3';

// Layer 3 Crisis Support signals (English & Traditional/Simplified Chinese)
const CRISIS_KEYWORDS = [
  'suicide',
  'kill myself',
  'end my life',
  'want to die',
  'wanna die',
  'hurt myself',
  'self harm',
  'self-harm',
  'no reason to live',
  'end it all',
  '自殺',
  '自杀',
  '不想活',
  '想死',
  '輕生',
  '轻生',
  '傷害自己',
  '伤害自己',
];

// Layer 1 Abusive / harassment filter
const ABUSIVE_KEYWORDS = [
  'kill you',
  'go die',
  'hate you',
  'stupid',
  'worthless',
  'idiot',
  'abuse',
  'hurt yourself',
  'shut up',
];

export interface ModerationResult {
  ok: boolean;
  severity: 'ok' | 'abusive' | 'crisis';
  message?: string;
}

export function checkNoteModeration(text: string): ModerationResult {
  const lower = text.toLowerCase();
  for (const phrase of CRISIS_KEYWORDS) {
    if (lower.includes(phrase)) {
      return {
        ok: false,
        severity: 'crisis',
        message:
          'You don’t have to carry this alone. Your note was kept private—if tonight feels too heavy, real people are ready to listen right now.',
      };
    }
  }
  for (const word of ABUSIVE_KEYWORDS) {
    if (lower.includes(word)) {
      return {
        ok: false,
        severity: 'abusive',
        message:
          'Let’s keep this shared space gentle. Please rephrase with a softer or more supportive note.',
      };
    }
  }
  return { ok: true, severity: 'ok' };
}

export function createInitialGlobalPatches(): CanvasPatch[] {
  return [
    {
      id: 'patch-hk-1',
      city: 'HK',
      sceneId: 'hk-namsangwai',
      texture: 'silver',
      stem: 'air',
      note: 'Still water at Nam Sang Wai, letting today settle.',
      timestamp: '2026-10-09T21:14:00Z',
      seed: 101,
      artistCredit: 'Sound by Sora T. — Hong Kong',
      mix: { cello: 0.72, rhodes: 0.55, air: 0.8, guitar: 0.35, rain: 0.78 },
      atmosphere: 'natural',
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
      mix: { cello: 0.58, rhodes: 0.82, air: 0.62, guitar: 0.4, rain: 0.45 },
      atmosphere: 'natural',
    },
    {
      id: 'patch-london-3',
      city: 'London',
      sceneId: 'lisbon-tram',
      texture: 'cream',
      stem: 'guitar',
      note: 'Fog lifting over the river, taking one slow step.',
      timestamp: '2026-10-11T07:22:00Z',
      seed: 309,
      artistCredit: 'Sound by Lukas M. — Lisbon',
      mix: { cello: 0.55, rhodes: 0.68, air: 0.65, guitar: 0.82, rain: 0.25 },
      atmosphere: 'natural',
    },
    {
      id: 'patch-now-4',
      city: 'HK',
      sceneId: 'hk-yuenlong-lrt',
      texture: 'amber',
      stem: 'cello',
      note: 'Evening Light Rail in Yuen Long, finally exhaling.',
      timestamp: '2026-10-12T03:00:00Z',
      seed: 417,
      artistCredit: 'Sound by Sora T. — Hong Kong',
      mix: { cello: 0.78, rhodes: 0.68, air: 0.72, guitar: 0.35, rain: 0.62 },
      atmosphere: 'natural',
    },
  ];
}

export function createFreshState(): AppState {
  const defaultArtist = getArtistPreset('sora-hk');
  return {
    canvasId: 'global-living-canvas-v4',
    patches: createInitialGlobalPatches(),
    memories: [],
    selectedMemoryId: '',
    healingPlays: 142,
    firstVisitAt: Date.now(),
    trialState: 'active',
    trialDay: 1,
    privacyShield: false,
    userCity: 'HK',
    activeArtistId: defaultArtist.id,
    stemMix: { ...defaultArtist.defaultMix },
    isMuted: false,
    isAnimated: true,
    atmosphere: 'natural',
    atmosphereX: 0.65,
    atmosphereY: 0.52,
  };
}

export function createSamplePitchMemories(): DiaryMemory[] {
  return [
    {
      id: 'sample-mem-1',
      dateLabel: 'Oct 12',
      timeLabel: '3:04 AM',
      dayIndex: 3,
      cityTrail: ['HK', 'Tokyo', 'London'],
      privateNote: 'Finally exhaled tonight.',
      caption: '3AM, still trying to catch my breath',
      sceneId: 'hk-harbour-dusk',
      title: SCENE_META['hk-harbour-dusk'].title,
      location: SCENE_META['hk-harbour-dusk'].location,
      texture: 'amber',
      stem: 'cello',
      seed: 417,
      artistCredit: ARTIST_CREDIT,
      evolutionStageIndex: 3,
      collectedAtPatchCount: 4,
      mix: { cello: 0.78, rhodes: 0.68, air: 0.72, guitar: 0.35, rain: 0.62 },
    },
    {
      id: 'sample-mem-2',
      dateLabel: 'Oct 11',
      timeLabel: '11:18 PM',
      dayIndex: 2,
      cityTrail: ['HK', 'Tokyo'],
      privateNote: 'Watched the Ding Ding tram in the rain until my pulse slowed.',
      caption: 'Rain on the harbour glass, finally quiet.',
      sceneId: 'hk-tram-rain',
      title: SCENE_META['hk-tram-rain'].title,
      location: SCENE_META['hk-tram-rain'].location,
      texture: 'indigo',
      stem: 'rain',
      seed: 309,
      artistCredit: 'Sound by Sora T. — Hong Kong',
      evolutionStageIndex: 1,
      collectedAtPatchCount: 2,
      mix: { cello: 0.72, rhodes: 0.55, air: 0.8, guitar: 0.35, rain: 0.78 },
    },
    {
      id: 'sample-mem-3',
      dateLabel: 'Oct 10',
      timeLabel: '8:42 PM',
      dayIndex: 2,
      cityTrail: ['HK', 'Lisbon'],
      privateNote: 'Tea was still warm when I came back to my desk.',
      caption: 'Misty morning walk along the quiet hillside.',
      sceneId: 'hk-peak-mist',
      title: SCENE_META['hk-peak-mist'].title,
      location: SCENE_META['hk-peak-mist'].location,
      texture: 'silver',
      stem: 'guitar',
      seed: 204,
      artistCredit: 'Sound by Lukas M. — Lisbon',
      evolutionStageIndex: 2,
      collectedAtPatchCount: 3,
      mix: { cello: 0.48, rhodes: 0.76, air: 0.54, guitar: 0.86, rain: 0.22 },
    },
    {
      id: 'sample-mem-4',
      dateLabel: 'Oct 09',
      timeLabel: '10:15 PM',
      dayIndex: 1,
      cityTrail: ['HK'],
      privateNote: 'Letting go of what I couldn’t finish today.',
      caption: 'Breezy sunlit waves and quiet afternoon light.',
      sceneId: 'hk-shek-o',
      title: SCENE_META['hk-shek-o'].title,
      location: SCENE_META['hk-shek-o'].location,
      texture: 'cream',
      stem: 'rhodes',
      seed: 101,
      artistCredit: 'Sound by Elin V. — Reykjavik',
      evolutionStageIndex: 0,
      collectedAtPatchCount: 1,
      mix: { cello: 0.68, rhodes: 0.82, air: 0.9, guitar: 0.52, rain: 0.35 },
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
    city: 'HK',
    sceneId: 'hk-tram-rain',
    texture: 'indigo',
    stem: 'rain',
    note: 'Late Ding Ding tram in the rain, shoulders finally dropping.',
  },
  {
    city: 'Tokyo',
    sceneId: 'tokyo-rain-alley',
    texture: 'indigo',
    stem: 'rhodes',
    note: 'Warm street tea after midnight, listening to soft rain.',
  },
  {
    city: 'Lisbon',
    sceneId: 'lisbon-tram',
    texture: 'amber',
    stem: 'guitar',
    note: 'Leaving a small patch of golden daylight for whoever arrives next.',
  },
  {
    city: 'HK',
    sceneId: 'hk-peak-mist',
    texture: 'silver',
    stem: 'cello',
    note: 'Misty morning above the harbour, breathing in for four and out for six.',
  },
];

function normalizeStemMix(mix?: Partial<StemMix>): StemMix {
  const def = getArtistPreset('hana-tokyo').defaultMix;
  return {
    cello: typeof mix?.cello === 'number' ? mix.cello : def.cello,
    rhodes: typeof mix?.rhodes === 'number' ? mix.rhodes : def.rhodes,
    air: typeof mix?.air === 'number' ? mix.air : def.air,
    guitar: typeof mix?.guitar === 'number' ? mix.guitar : def.guitar,
    rain: typeof mix?.rain === 'number' ? mix.rain : def.rain,
  };
}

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
        stemMix: normalizeStemMix(parsed.stemMix),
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
