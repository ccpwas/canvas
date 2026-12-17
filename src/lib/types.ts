// Core V3 Application State Schema

export type ActiveTab = 'canvas' | 'world' | 'diary';
export type CanvasPhase = 'EXPLORE' | 'TEARING' | 'PATCHING';
export type TrialState = 'active' | 'vaulted' | 'unlocked';

export type SceneId =
  | 'hk-yuenlong-lrt'
  | 'hk-namsangwai'
  | 'hk-harbour-dusk'
  | 'hk-tram-rain'
  | 'hk-peak-mist'
  | 'hk-shek-o'
  | 'window-sea'
  | 'mediterranean-terrace'
  | 'hokkaido-snow'
  | 'lisbon-tram'
  | 'tokyo-rain-alley'
  | 'european-hills'
  | 'starry-sea'
  | 'amber-paper';

export type AtmosphereMode =
  | 'natural'
  | 'golden-dusk'
  | 'soft-rain'
  | 'morning-mist'
  | 'quiet-midnight';

export interface AtmosphereOption {
  id: AtmosphereMode;
  label: string;
  zhLabel: string;
  accent: string;
}

export const ATMOSPHERE_OPTIONS: AtmosphereOption[] = [
  { id: 'natural', label: 'Daylight', zhLabel: '日頭', accent: '#E8DFD1' },
  { id: 'golden-dusk', label: 'Golden Dusk', zhLabel: '黃昏', accent: '#F5A64B' },
  { id: 'soft-rain', label: 'Soft Rain', zhLabel: '細雨', accent: '#7DB2E8' },
  { id: 'morning-mist', label: 'Morning Mist', zhLabel: '薄霧', accent: '#A8D0CB' },
  { id: 'quiet-midnight', label: 'Midnight', zhLabel: '深夜', accent: '#8E9CE6' },
];

/**
 * Resolves the appropriate artwork image path for a scene + atmosphere.
 * For Nam Sang Wai (南生圍): daytime ('natural') shows the painting with egrets/birds;
 * night or any other weather atmosphere switches to the calm bird-free variant.
 */
export function resolveSceneImagePath(
  sceneId: SceneId,
  atmosphere: AtmosphereMode = 'natural'
): string | undefined {
  if (sceneId === 'hk-namsangwai' && atmosphere !== 'natural') {
    return '/scenes/hk-namsangwai-calm.jpg';
  }
  return SCENE_META[sceneId]?.imagePath;
}

export type TextureId = 'indigo' | 'amber' | 'cream' | 'silver';
export type StemId = 'cello' | 'rhodes' | 'air' | 'guitar' | 'rain';
export type ArtistPresetId =
  | 'chamber'
  | 'hana-tokyo'
  | 'sora-hk'
  | 'lukas-lisbon'
  | 'elin-reykjavik';

export interface StemMix {
  cello: number; // 0..1
  rhodes: number; // 0..1
  air: number; // 0..1
  guitar: number; // 0..1
  rain: number; // 0..1
}

export interface CustomStemDef {
  id: StemId;
  label: string;
  subtitle: string;
  audioPath: string;
}

export interface ArtistPreset {
  id: ArtistPresetId;
  artistName: string;
  city: string;
  trackTitle: string;
  mood: string;
  bpm: number;
  credit: string;
  defaultMix: StemMix;
  celloChords: string[][];
  rhodesVoicings: string[][];
  guitarArp: string[];
  /** Exclusive real audio stems for this preset; when set, UI only shows these stems */
  customStems?: CustomStemDef[];
}

export interface CanvasPatch {
  id: string;
  city: string;
  sceneId: SceneId;
  texture: TextureId;
  stem: StemId;
  note: string;
  timestamp: string;
  seed: number;
  artistCredit: string;
  artistPresetId?: ArtistPresetId;
  mix: StemMix;
  atmosphere?: AtmosphereMode;
}

export interface DiaryMemory {
  id: string;
  dateLabel: string;
  timeLabel?: string;
  dayIndex: number;
  cityTrail: string[];
  privateNote: string;
  caption: string;
  sceneId: SceneId;
  title: string;
  location: string;
  texture: TextureId;
  stem: StemId;
  seed: number;
  artistCredit: string;
  evolutionStageIndex: number;
  collectedAtPatchCount: number;
  mix: StemMix;
  atmosphere?: AtmosphereMode;
  artistPresetId?: ArtistPresetId;
}

export interface WorldCanvasPin {
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  status: 'live' | 'recent';
  editedAgoLabel: string; // e.g., "Editing right now", "2h ago"
  activeEditors: number;
  sceneId: SceneId;
  moodLabel: string;
  caption: string;
  artistPresetId: ArtistPresetId;
}

export interface AppState {
  canvasId: string;
  patches: CanvasPatch[];
  memories: DiaryMemory[];
  selectedMemoryId: string;
  healingPlays: number;
  firstVisitAt: number;
  trialState: TrialState;
  trialDay: number;
  privacyShield: boolean;
  userCity: string;
  username?: string;
  activeArtistId: ArtistPresetId;
  stemMix: StemMix;
  isMuted: boolean;
  isAnimated: boolean;
  atmosphere: AtmosphereMode;
  atmosphereX: number;
  atmosphereY: number;
}

export interface PatchSwatchOption {
  id: SceneId;
  label: string;
  mood: string;
  location: string;
  kind: 'painted_scene' | 'torn_paper_bridge';
  textureFallback: TextureId;
  imagePath?: string;
}

export interface StemOption {
  id: StemId;
  label: string;
  subtitle: string;
}

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function assetPath(path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}

export const CITY_PRESETS = ['HK', 'Tokyo', 'Seoul', 'London', 'Lisbon', 'Taipei', 'NYC'];

export const CITY_DISPLAY_NAMES: Record<string, string> = {
  HK: 'Hong Kong',
  Tokyo: 'Tokyo',
  Seoul: 'Seoul',
  London: 'London',
  Lisbon: 'Lisbon',
  Taipei: 'Taipei',
  NYC: 'New York',
};

export const ARTIST_PRESETS: ArtistPreset[] = [
  {
    id: 'chamber',
    artistName: 'Chamber',
    city: 'Hong Kong',
    trackTitle: 'Chamber Sessions',
    mood: '5 Studio Stems · Exclusive',
    bpm: 84,
    credit: 'Sound by Chamber — Hong Kong',
    defaultMix: { rhodes: 0.85, air: 0.78, cello: 0.82, rain: 0.72, guitar: 0.76 },
    celloChords: [['A2', 'E3']],
    rhodesVoicings: [['A3', 'C4', 'E4', 'G4']],
    guitarArp: ['E4'],
    customStems: [
      {
        id: 'rhodes',
        label: 'Rhodes Chords',
        subtitle: 'Warm electric piano chords',
        audioPath: '/audio/chamber/stem_rhodes_chords.mp3',
      },
      {
        id: 'air',
        label: 'Sample Bed',
        subtitle: 'Textured ambient sample layer',
        audioPath: '/audio/chamber/stem_sample_bed.mp3',
      },
      {
        id: 'cello',
        label: 'Sub Bass',
        subtitle: 'Deep foundational sub bass',
        audioPath: '/audio/chamber/stem_sub_bass.mp3',
      },
      {
        id: 'rain',
        label: 'Minimal Perc',
        subtitle: 'Subtle rhythmic percussion',
        audioPath: '/audio/chamber/stem_minimal_perc.mp3',
      },
      {
        id: 'guitar',
        label: 'Vox Chops',
        subtitle: 'Atmospheric vocal chops',
        audioPath: '/audio/chamber/stem_vox_chops.mp3',
      },
    ],
  },
  {
    id: 'hana-tokyo',
    artistName: 'Hana K.',
    city: 'Tokyo',
    trackTitle: 'Midnight Rain',
    mood: 'A minor · Calm Nocturne',
    bpm: 80,
    credit: 'Sound by Hana K. — Tokyo',
    defaultMix: { cello: 0.78, rhodes: 0.68, air: 0.72, guitar: 0.35, rain: 0.62 },
    celloChords: [
      ['A2', 'E3'],
      ['F2', 'C3'],
      ['C2', 'G2'],
      ['G2', 'D3'],
    ],
    rhodesVoicings: [
      ['A3', 'C4', 'E4', 'G4'],
      ['F3', 'A3', 'C4', 'E4'],
      ['C3', 'G3', 'B3', 'D4'],
      ['G3', 'B3', 'D4', 'E4'],
    ],
    guitarArp: ['E4', 'A4', 'C5', 'G4', 'E4', 'D4', 'C4', 'E4'],
  },
  {
    id: 'sora-hk',
    artistName: 'Sora T.',
    city: 'Hong Kong',
    trackTitle: 'Harbour Mist',
    mood: 'D minor 9 · Warm Dusk',
    bpm: 76,
    credit: 'Sound by Sora T. — Hong Kong',
    defaultMix: { cello: 0.84, rhodes: 0.56, air: 0.82, guitar: 0.42, rain: 0.74 },
    celloChords: [
      ['D2', 'A2'],
      ['Bb2', 'F3'],
      ['G2', 'D3'],
      ['A2', 'E3'],
    ],
    rhodesVoicings: [
      ['D3', 'F3', 'A3', 'C4', 'E4'],
      ['Bb3', 'D4', 'F4', 'A4'],
      ['G3', 'Bb3', 'D4', 'F4'],
      ['A3', 'C4', 'E4', 'G4'],
    ],
    guitarArp: ['D4', 'F4', 'A4', 'C5', 'A4', 'G4', 'F4', 'E4'],
  },
  {
    id: 'lukas-lisbon',
    artistName: 'Lukas M.',
    city: 'Lisbon',
    trackTitle: 'Golden Tram',
    mood: 'C major 7 · Sunlit Drift',
    bpm: 78,
    credit: 'Sound by Lukas M. — Lisbon',
    defaultMix: { cello: 0.48, rhodes: 0.76, air: 0.54, guitar: 0.86, rain: 0.22 },
    celloChords: [
      ['C2', 'G2'],
      ['A2', 'E3'],
      ['F2', 'C3'],
      ['G2', 'D3'],
    ],
    rhodesVoicings: [
      ['C3', 'E3', 'G3', 'B3', 'D4'],
      ['A3', 'C4', 'E4', 'G4'],
      ['F3', 'A3', 'C4', 'E4'],
      ['G3', 'B3', 'D4', 'A4'],
    ],
    guitarArp: ['G4', 'B4', 'E4', 'C5', 'G4', 'D4', 'E4', 'B4'],
  },
  {
    id: 'elin-reykjavik',
    artistName: 'Elin V.',
    city: 'Reykjavik',
    trackTitle: 'Snowy Dawn',
    mood: 'F major 7 · Still Air',
    bpm: 72,
    credit: 'Sound by Elin V. — Reykjavik',
    defaultMix: { cello: 0.68, rhodes: 0.82, air: 0.9, guitar: 0.52, rain: 0.35 },
    celloChords: [
      ['F2', 'C3'],
      ['D2', 'A2'],
      ['Bb2', 'F3'],
      ['C2', 'G2'],
    ],
    rhodesVoicings: [
      ['F3', 'A3', 'C4', 'E4'],
      ['D3', 'F3', 'A3', 'C4'],
      ['Bb3', 'D4', 'F4', 'A4'],
      ['C3', 'G3', 'A3', 'D4'],
    ],
    guitarArp: ['F4', 'A4', 'C5', 'E5', 'C5', 'A4', 'G4', 'F4'],
  },
];

export function getArtistPreset(id: ArtistPresetId): ArtistPreset {
  return ARTIST_PRESETS.find((p) => p.id === id) ?? ARTIST_PRESETS[0];
}

export function resolveArtistPresetId(
  presetId?: ArtistPresetId,
  artistCredit?: string
): ArtistPresetId {
  if (presetId && ARTIST_PRESETS.some((p) => p.id === presetId)) {
    return presetId;
  }
  if (artistCredit) {
    const lower = artistCredit.toLowerCase();
    const matched = ARTIST_PRESETS.find(
      (p) =>
        lower.includes(p.artistName.toLowerCase()) ||
        lower.includes(p.credit.toLowerCase())
    );
    if (matched) return matched.id;
  }
  return 'sora-hk';
}

export function getActiveStemOptions(presetId: ArtistPresetId): StemOption[] {
  const preset = getArtistPreset(presetId);
  if (preset.customStems && preset.customStems.length > 0) {
    return preset.customStems.map((s) => ({
      id: s.id,
      label: s.label,
      subtitle: s.subtitle,
    }));
  }
  return STEM_OPTIONS;
}

export const SCENE_META: Record<
  SceneId,
  {
    title: string;
    location: string;
    weatherTime: string;
    kind: 'painted_scene' | 'torn_paper_bridge';
    imagePath?: string;
    textureFallback: TextureId;
  }
> = {
  'hk-yuenlong-lrt': {
    title: '元朗輕鐵 · Yuen Long LRT',
    location: 'Yuen Long, HK',
    weatherTime: 'Golden Dusk Avenue',
    kind: 'painted_scene',
    imagePath: '/scenes/hk-yuenlong-lrt.jpg',
    textureFallback: 'amber',
  },
  'hk-namsangwai': {
    title: '南生圍 · Nam Sang Wai',
    location: 'Yuen Long, HK',
    weatherTime: 'Wetland Reflection',
    kind: 'painted_scene',
    imagePath: '/scenes/hk-namsangwai.jpg',
    textureFallback: 'silver',
  },
  'hk-harbour-dusk': {
    title: 'Victoria Harbour Dusk',
    location: 'Hong Kong',
    weatherTime: 'Golden Twilight',
    kind: 'painted_scene',
    imagePath: '/scenes/hk-harbour-dusk.jpg',
    textureFallback: 'amber',
  },
  'hk-tram-rain': {
    title: 'Rainy Wan Chai Tram',
    location: 'Hong Kong',
    weatherTime: 'Rainy Night',
    kind: 'painted_scene',
    imagePath: '/scenes/hk-tram-rain.jpg',
    textureFallback: 'indigo',
  },
  'hk-peak-mist': {
    title: 'Misty Victoria Peak',
    location: 'Hong Kong',
    weatherTime: 'Morning Mist',
    kind: 'painted_scene',
    imagePath: '/scenes/hk-peak-mist.jpg',
    textureFallback: 'silver',
  },
  'hk-shek-o': {
    title: 'Sunlit Shek O Coast',
    location: 'Hong Kong',
    weatherTime: 'Breezy Afternoon',
    kind: 'painted_scene',
    imagePath: '/scenes/hk-shek-o.jpg',
    textureFallback: 'cream',
  },
  'window-sea': {
    title: 'Sunlit Window by the Sea',
    location: 'Mediterranean',
    weatherTime: 'Morning Breeze',
    kind: 'painted_scene',
    imagePath: '/scenes/window-sea.jpg',
    textureFallback: 'cream',
  },
  'mediterranean-terrace': {
    title: 'Coastal Stone Terrace',
    location: 'Amalfi',
    weatherTime: 'Sunlit Afternoon',
    kind: 'painted_scene',
    imagePath: '/scenes/mediterranean-terrace.jpg',
    textureFallback: 'cream',
  },
  'hokkaido-snow': {
    title: 'Snowy Dawn Cabin',
    location: 'Hokkaido',
    weatherTime: 'Snowy Dawn',
    kind: 'painted_scene',
    imagePath: '/scenes/hokkaido-snow.jpg',
    textureFallback: 'silver',
  },
  'lisbon-tram': {
    title: 'Golden Hour Tram',
    location: 'Lisbon',
    weatherTime: 'Golden Sunset',
    kind: 'painted_scene',
    imagePath: '/scenes/lisbon-tram.jpg',
    textureFallback: 'amber',
  },
  'tokyo-rain-alley': {
    title: 'Rainy Lantern Alley',
    location: 'Tokyo',
    weatherTime: 'Rainy Night',
    kind: 'painted_scene',
    imagePath: '/scenes/tokyo-rain-alley.jpg',
    textureFallback: 'indigo',
  },
  'european-hills': {
    title: 'Sunlit Wildflower Hills',
    location: 'Tuscany',
    weatherTime: 'Daytime Breeze',
    kind: 'painted_scene',
    imagePath: '/scenes/european-hills.jpg',
    textureFallback: 'cream',
  },
  'starry-sea': {
    title: 'Crescent Moon Sea',
    location: 'Pacific',
    weatherTime: 'Starry Midnight',
    kind: 'painted_scene',
    imagePath: '/scenes/starry-sea.jpg',
    textureFallback: 'indigo',
  },
  'amber-paper': {
    title: 'Warm Amber Watercolor',
    location: 'Studio Paper',
    weatherTime: 'Tactile Pigment',
    kind: 'torn_paper_bridge',
    textureFallback: 'amber',
  },
};

function makeSwatch(id: SceneId): PatchSwatchOption {
  const m = SCENE_META[id];
  return {
    id,
    label: m.title,
    mood: m.weatherTime,
    location: m.location,
    kind: m.kind,
    textureFallback: m.textureFallback,
    imagePath: m.imagePath,
  };
}

/**
 * Location-scoped patching swatches: users patch using scenes from THEIR current city/district
 * across contrasting local spots, weather, and moods.
 */
export function getLocationSwatches(city: string): PatchSwatchOption[] {
  switch (city) {
    case 'HK':
      return [
        makeSwatch('hk-yuenlong-lrt'),
        makeSwatch('hk-namsangwai'),
        makeSwatch('hk-harbour-dusk'),
        makeSwatch('hk-tram-rain'),
      ];
    case 'Tokyo':
      return [
        makeSwatch('tokyo-rain-alley'),
        makeSwatch('hokkaido-snow'),
        makeSwatch('starry-sea'),
        makeSwatch('amber-paper'),
      ];
    case 'Lisbon':
      return [
        makeSwatch('lisbon-tram'),
        makeSwatch('mediterranean-terrace'),
        makeSwatch('window-sea'),
        makeSwatch('amber-paper'),
      ];
    case 'London':
      return [
        makeSwatch('european-hills'),
        makeSwatch('hk-peak-mist'),
        makeSwatch('starry-sea'),
        makeSwatch('amber-paper'),
      ];
    case 'Seoul':
      return [
        makeSwatch('tokyo-rain-alley'),
        makeSwatch('hokkaido-snow'),
        makeSwatch('hk-harbour-dusk'),
        makeSwatch('amber-paper'),
      ];
    case 'Taipei':
      return [
        makeSwatch('hk-peak-mist'),
        makeSwatch('tokyo-rain-alley'),
        makeSwatch('hk-shek-o'),
        makeSwatch('amber-paper'),
      ];
    default:
      return [
        makeSwatch('hk-yuenlong-lrt'),
        makeSwatch('hk-namsangwai'),
        makeSwatch('hk-harbour-dusk'),
        makeSwatch('hk-tram-rain'),
      ];
  }
}

export const STEM_OPTIONS: StemOption[] = [
  { id: 'cello', label: 'Soft Cello', subtitle: 'Sustained warm strings' },
  { id: 'rhodes', label: 'Warm Rhodes', subtitle: 'Electric piano chords' },
  { id: 'guitar', label: 'Acoustic Guitar', subtitle: 'Gentle fingerpicked arps' },
  { id: 'air', label: 'Ambient Air', subtitle: 'Breathy room texture' },
  { id: 'rain', label: 'Rain & Vinyl', subtitle: 'Soft night rain texture' },
];

export const WORLD_CANVAS_PINS: WorldCanvasPin[] = [
  {
    id: 'world-hk',
    city: 'Hong Kong',
    country: 'HK',
    lat: 22.3193,
    lon: 114.1694,
    status: 'live',
    editedAgoLabel: 'Editing right now',
    activeEditors: 3,
    sceneId: 'hk-yuenlong-lrt',
    moodLabel: 'Golden Dusk · Yuen Long LRT',
    caption: 'Evening Light Rail in Yuen Long, finally exhaling.',
    artistPresetId: 'sora-hk',
  },
  {
    id: 'world-tokyo',
    city: 'Tokyo',
    country: 'Japan',
    lat: 35.6762,
    lon: 139.6503,
    status: 'live',
    editedAgoLabel: 'Editing right now',
    activeEditors: 2,
    sceneId: 'tokyo-rain-alley',
    moodLabel: 'Rainy Night · Lantern Alley',
    caption: '3AM, still trying to catch my breath',
    artistPresetId: 'hana-tokyo',
  },
  {
    id: 'world-lisbon',
    city: 'Lisbon',
    country: 'Portugal',
    lat: 38.7223,
    lon: -9.1393,
    status: 'live',
    editedAgoLabel: 'Editing right now',
    activeEditors: 2,
    sceneId: 'lisbon-tram',
    moodLabel: 'Golden Sunset · Old Tram',
    caption: 'Warm cobblestones after a long week.',
    artistPresetId: 'lukas-lisbon',
  },
  {
    id: 'world-london',
    city: 'London',
    country: 'UK',
    lat: 51.5072,
    lon: -0.1276,
    status: 'recent',
    editedAgoLabel: 'Edited 2h ago',
    activeEditors: 0,
    sceneId: 'european-hills',
    moodLabel: 'Soft Morning · Green Hills',
    caption: 'Fog lifting over the river, taking one slow step.',
    artistPresetId: 'elin-reykjavik',
  },
  {
    id: 'world-seoul',
    city: 'Seoul',
    country: 'South Korea',
    lat: 37.5665,
    lon: 126.978,
    status: 'recent',
    editedAgoLabel: 'Edited 4h ago',
    activeEditors: 0,
    sceneId: 'hokkaido-snow',
    moodLabel: 'Snowy Dawn · Quiet Pine',
    caption: 'Warm street tea after midnight, shoulders dropping.',
    artistPresetId: 'hana-tokyo',
  },
  {
    id: 'world-reykjavik',
    city: 'Reykjavik',
    country: 'Iceland',
    lat: 64.1466,
    lon: -21.9426,
    status: 'recent',
    editedAgoLabel: 'Edited 9h ago',
    activeEditors: 0,
    sceneId: 'starry-sea',
    moodLabel: 'Starry Midnight · Crescent Sea',
    caption: 'Still winter sky, breathing in for four and out for six.',
    artistPresetId: 'elin-reykjavik',
  },
  {
    id: 'world-nyc',
    city: 'New York',
    country: 'USA',
    lat: 40.7128,
    lon: -74.006,
    status: 'recent',
    editedAgoLabel: 'Edited 14h ago',
    activeEditors: 0,
    sceneId: 'window-sea',
    moodLabel: 'Morning Breeze · Open Window',
    caption: 'Leaving a small patch of daylight for whoever arrives next.',
    artistPresetId: 'lukas-lisbon',
  },
  {
    id: 'world-taipei',
    city: 'Taipei',
    country: 'Taiwan',
    lat: 25.033,
    lon: 121.5654,
    status: 'recent',
    editedAgoLabel: 'Edited 19h ago',
    activeEditors: 0,
    sceneId: 'tokyo-rain-alley',
    moodLabel: 'Rainy Lanterns · Jiufen Night',
    caption: 'Quiet mountain rain washing away today’s noise.',
    artistPresetId: 'sora-hk',
  },
];

export const ARTIST_CREDIT = 'Sound by Hana K. — Tokyo';
export const ARTIST_SHORT = 'Sound by Hana K.';
