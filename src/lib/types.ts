// Core V2 Application State Schema

export type ActiveTab = 'canvas' | 'diary';
export type CanvasPhase = 'EXPLORE' | 'TEARING' | 'PATCHING';
export type DiaryViewMode = 'PERSONAL' | 'WORLD_CANVAS';
export type TrialState = 'active' | 'vaulted' | 'unlocked';

export type SceneId =
  | 'window-sea'
  | 'mediterranean-terrace'
  | 'hokkaido-snow'
  | 'lisbon-tram'
  | 'tokyo-rain-alley'
  | 'european-hills'
  | 'starry-sea'
  | 'amber-paper';

export type TextureId = 'indigo' | 'amber' | 'cream' | 'silver';
export type StemId = 'rhodes' | 'cello' | 'air';

export interface StemMix {
  cello: number; // 0..1
  rhodes: number; // 0..1
  air: number; // 0..1
}

export interface CanvasPiece {
  id: string;
  sceneId: SceneId;
  title: string;
  location: string; // e.g., "Tokyo", "Lisbon", "Hokkaido", "Mediterranean"
  weatherTime: string; // e.g., "Rainy Night", "Snowy Dawn", "Golden Sunset"
  kind: 'painted_scene' | 'torn_paper_bridge';
  imageUrl?: string;
  caption?: string;
  artistCredit: string;
  defaultStems: StemMix;
  isFeatured?: boolean;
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
  mix: StemMix;
}

export interface EvolutionSnapshot {
  milestone: 'HK' | 'Tokyo' | 'London' | 'Now';
  timestamp: string;
  canvasSnapshotId: string;
  stemProfile: StemMix;
}

export interface DiaryMemory {
  id: string;
  dateLabel: string; // e.g., "Oct 12"
  dayIndex: number; // 1..7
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
  mix: StemMix;
}

export interface AppState {
  canvasId: string;
  patches: CanvasPatch[];
  memories: DiaryMemory[];
  selectedMemoryId: string;
  healingPlays: number;
  trialState: TrialState;
  trialDay: number;
  privacyShield: boolean;
  stemMix: StemMix;
  isMuted: boolean;
  atmosphereX: number;
  atmosphereY: number;
}

export interface PatchSwatchOption {
  id: SceneId;
  label: string;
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

// Figure 2: 4 circular swatches mixing 3 painted global scenes + 1 V2 amber watercolor paper texture
export const PATCH_SWATCHES: PatchSwatchOption[] = [
  {
    id: 'mediterranean-terrace',
    label: 'Mediterranean Coast',
    location: 'Amalfi',
    kind: 'painted_scene',
    textureFallback: 'cream',
    imagePath: '/scenes/mediterranean-terrace.jpg',
  },
  {
    id: 'hokkaido-snow',
    label: 'Snowy Hokkaido Dawn',
    location: 'Hokkaido',
    kind: 'painted_scene',
    textureFallback: 'silver',
    imagePath: '/scenes/hokkaido-snow.jpg',
  },
  {
    id: 'tokyo-rain-alley',
    label: 'Rainy Lantern Alley',
    location: 'Tokyo',
    kind: 'painted_scene',
    textureFallback: 'indigo',
    imagePath: '/scenes/tokyo-rain-alley.jpg',
  },
  {
    id: 'amber-paper',
    label: 'Warm Amber Watercolor',
    location: 'V2 Paper',
    kind: 'torn_paper_bridge',
    textureFallback: 'amber',
  },
];

export const STEM_OPTIONS: StemOption[] = [
  { id: 'rhodes', label: 'Warm Rhodes', subtitle: 'Electric piano chords' },
  { id: 'cello', label: 'Soft Cello', subtitle: 'Sustained warm strings' },
  { id: 'air', label: 'Ambient Air', subtitle: 'Breathy room texture' },
];

export const ARTIST_CREDIT = 'Sound by Hana K. — Tokyo';
export const ARTIST_SHORT = 'Sound by Hana K.';
