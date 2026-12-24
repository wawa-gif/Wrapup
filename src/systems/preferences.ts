import type { UserPreferences } from '../types/narrative';

const STORAGE_KEY = 'wrapup_preferences_v1';

export function getDefaultPreferences(): UserPreferences {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    masterVolume: 0.78,
    musicVolume: 0.55,
    sfxVolume: 0.85,
    textSpeed: 'normal',
    reducedMotion: Boolean(prefersReduced),
    skipCinematics: false,
  };
}

export function loadPreferences(): UserPreferences {
  const defaults = getDefaultPreferences();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      masterVolume: typeof parsed.masterVolume === 'number' ? clamp01(parsed.masterVolume) : defaults.masterVolume,
      musicVolume: typeof parsed.musicVolume === 'number' ? clamp01(parsed.musicVolume) : defaults.musicVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : defaults.sfxVolume,
      textSpeed:
        parsed.textSpeed === 'slow' ||
        parsed.textSpeed === 'normal' ||
        parsed.textSpeed === 'fast' ||
        parsed.textSpeed === 'instant'
          ? parsed.textSpeed
          : defaults.textSpeed,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : defaults.reducedMotion,
      skipCinematics: typeof parsed.skipCinematics === 'boolean' ? parsed.skipCinematics : defaults.skipCinematics,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
