export type NarrativeState =
  | 'MAIN_MENU'
  | 'WALKING'
  | 'ARRIVAL'
  | 'ENTERING_CABIN'
  | 'SANTA_INTRO'
  | 'NAME_INPUT'
  | 'RECIPIENT_VERIFICATION'
  | 'PERSONALIZED_DIALOGUE'
  | 'GIFT_REVEAL'
  | 'LETTER'
  | 'ENDING';

export type SantaExpression =
  | 'warm'
  | 'surprised'
  | 'thinking'
  | 'checking_list'
  | 'searching'
  | 'delighted'
  | 'fond';

export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant';

export interface DialogueLine {
  speaker: string;
  text: string;
  expression?: SantaExpression;
  /** Optional sound cue triggered when this line begins */
  sfx?: 'paper_rustle' | 'magic_chime' | 'floor_creak' | 'door_knock';
  /** If true, renders softly as an atmospheric narration / inner cabin whisper */
  variant?: 'default' | 'whisper' | 'muffled';
}

export interface UserPreferences {
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  textSpeed: TextSpeed;
  reducedMotion: boolean;
  skipCinematics: boolean;
}

export const TEXT_SPEED_MS: Record<TextSpeed, number> = {
  slow: 46,
  normal: 28,
  fast: 12,
  instant: 0,
};

export const WRAPUP_COLORS = {
  midnightSky: '#101522',
  deepWinterBlue: '#1E2D49',
  mutedBlue: '#48658B',
  snowShadow: '#8DAACD',
  softSnow: '#DCE5F0',
  warmCabinLight: '#E8BA7C',
  fireplaceGlow: '#D98C55',
  parchment: '#F0EBDF',
} as const;
