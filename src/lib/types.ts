export type TextureId = 'indigo' | 'amber' | 'cream' | 'silver';

export type StemId = 'rhodes' | 'cello' | 'air';

export type ActiveTab = 'canvas' | 'soundscape' | 'diary';

export type TrialState = 'active' | 'vaulted' | 'unlocked';

export interface StemMix {
  cello: number; // 0..1
  rhodes: number; // 0..1
  air: number; // 0..1
}

export interface CanvasPatch {
  id: string;
  city: string;
  texture: TextureId;
  stem: StemId;
  note: string;
  timestamp: string;
  seed: number;
  artistCredit: string;
  mix: StemMix;
}

export interface DiaryMemory {
  id: string;
  dateLabel: string;
  cityTrail: string[];
  privateNote: string;
  caption: string;
  texture: TextureId;
  stem: StemId;
  seed: number;
  artistCredit: string;
  evolutionStageIndex: number; // index in canvas patches at time of collection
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
  atmosphereX: number; // 0..1 filter cutoff
  atmosphereY: number; // 0..1 reverb wet
}

export interface SwatchOption {
  id: TextureId;
  label: string;
  description: string;
}

export interface StemOption {
  id: StemId;
  label: string;
  subtitle: string;
}

export const TEXTURE_SWATCHES: SwatchOption[] = [
  { id: 'indigo', label: 'Deep Indigo Ink', description: 'Midnight watercolor wash' },
  { id: 'amber', label: 'Warm Amber Watercolor', description: 'Golden ochre pigment' },
  { id: 'cream', label: 'Cream Linen Paper', description: 'Tactile cotton rag' },
  { id: 'silver', label: 'Metallic Silver Grain', description: 'Soft graphite shimmer' },
];

export const STEM_OPTIONS: StemOption[] = [
  { id: 'rhodes', label: 'Warm Rhodes', subtitle: 'Electric piano chords' },
  { id: 'cello', label: 'Soft Cello', subtitle: 'Sustained warm strings' },
  { id: 'air', label: 'Ambient Air', subtitle: 'Breathy room texture' },
];

export const ARTIST_CREDIT = 'Sound by Hana K. — Tokyo';
export const ARTIST_SHORT = 'Sound by Hana K.';
