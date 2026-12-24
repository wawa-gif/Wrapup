import { Howl, Howler } from 'howler';
import type { UserPreferences } from '../types/narrative';

export type SfxName =
  | 'menu_hover'
  | 'menu_select'
  | 'footstep_snow'
  | 'door_knock'
  | 'door_open'
  | 'dialogue_blip'
  | 'paper_rustle'
  | 'gift_unwrap'
  | 'magic_chime'
  | 'floor_creak';

const BASE = '/assets/audio';

export class AudioManager {
  private prefs: UserPreferences;
  private unlocked = false;
  private currentEnv: 'none' | 'outdoor' | 'indoor' = 'none';
  private initialized = false;
  private stepIdx = 0;

  private outdoorMusic: Howl | null = null;
  private indoorMusic: Howl | null = null;
  private windAmbience: Howl | null = null;
  private fireAmbience: Howl | null = null;
  private sfx: Record<string, Howl> = {};

  constructor(initialPrefs: UserPreferences) {
    this.prefs = initialPrefs;
  }

  private ensureInit(): void {
    if (this.initialized) return;
    this.initialized = true;

    Howler.volume(this.prefs.masterVolume);

    this.outdoorMusic = new Howl({ src: [`${BASE}/music/outdoor_piano.wav`], loop: true, volume: 0, html5: false, preload: true });
    this.indoorMusic = new Howl({ src: [`${BASE}/music/cabin_christmas.wav`], loop: true, volume: 0, html5: false, preload: true });
    this.windAmbience = new Howl({ src: [`${BASE}/ambience/winter_wind.wav`], loop: true, volume: 0, html5: false, preload: true });
    this.fireAmbience = new Howl({ src: [`${BASE}/ambience/fireplace_crackle.wav`], loop: true, volume: 0, html5: false, preload: true });

    const sfxMap: Record<string, string> = {
      menu_hover: `${BASE}/effects/menu_hover.wav`,
      menu_select: `${BASE}/effects/menu_select.wav`,
      footstep_1: `${BASE}/effects/footstep_snow_1.wav`,
      footstep_2: `${BASE}/effects/footstep_snow_2.wav`,
      footstep_3: `${BASE}/effects/footstep_snow_3.wav`,
      door_knock: `${BASE}/effects/door_knock.wav`,
      door_open: `${BASE}/effects/door_open.wav`,
      dialogue_blip: `${BASE}/effects/dialogue_blip.wav`,
      paper_rustle: `${BASE}/effects/paper_rustle.wav`,
      gift_unwrap: `${BASE}/effects/gift_unwrap.wav`,
      magic_chime: `${BASE}/effects/magic_chime.wav`,
      floor_creak: `${BASE}/effects/floor_creak.wav`,
    };

    for (const [key, src] of Object.entries(sfxMap)) {
      this.sfx[key] = new Howl({ src: [src], volume: this.getSfxVol(key), preload: true });
    }
  }

  public unlock(): void {
    this.ensureInit();
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume().catch(() => undefined);
      }
    } catch {
      // Ignore locked context errors
    }
    if (this.currentEnv === 'outdoor') this.playOutdoor(1200);
    else if (this.currentEnv === 'indoor') this.playIndoor(1200);
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public updatePreferences(prefs: UserPreferences): void {
    this.prefs = prefs;
    if (!this.initialized) return;
    Howler.volume(prefs.masterVolume);

    if (this.currentEnv === 'outdoor') {
      this.outdoorMusic?.volume(this.targetOutdoorMusicVol());
      this.windAmbience?.volume(this.targetWindVol());
    } else if (this.currentEnv === 'indoor') {
      this.indoorMusic?.volume(this.targetIndoorMusicVol());
      this.fireAmbience?.volume(this.targetFireVol());
    }

    for (const [key, h] of Object.entries(this.sfx)) {
      h.volume(this.getSfxVol(key));
    }
  }

  private targetOutdoorMusicVol(): number {
    return 0.42 * this.prefs.musicVolume;
  }

  private targetIndoorMusicVol(): number {
    return 0.46 * this.prefs.musicVolume;
  }

  private targetWindVol(): number {
    return 0.28 * this.prefs.sfxVolume;
  }

  private targetFireVol(): number {
    return 0.36 * this.prefs.sfxVolume;
  }

  private getSfxVol(key: string): number {
    const base =
      key === 'dialogue_blip'
        ? 0.22
        : key === 'menu_hover'
          ? 0.28
          : key.startsWith('footstep')
            ? 0.48
            : key === 'floor_creak'
              ? 0.25
              : 0.62;
    return base * this.prefs.sfxVolume;
  }

  public playOutdoor(fadeMs = 1800): void {
    this.currentEnv = 'outdoor';
    this.ensureInit();
    if (!this.unlocked) return;

    // Fade down indoor
    this.indoorMusic?.fade(this.indoorMusic.volume(), 0, fadeMs);
    this.fireAmbience?.fade(this.fireAmbience.volume(), 0, fadeMs);
    window.setTimeout(() => {
      if (this.currentEnv !== 'indoor') {
        this.indoorMusic?.pause();
        this.fireAmbience?.pause();
      }
    }, fadeMs + 60);

    // Fade up outdoor
    if (this.outdoorMusic && !this.outdoorMusic.playing()) {
      this.outdoorMusic.volume(0);
      this.outdoorMusic.play();
    }
    if (this.windAmbience && !this.windAmbience.playing()) {
      this.windAmbience.volume(0);
      this.windAmbience.play();
    }
    this.outdoorMusic?.fade(this.outdoorMusic.volume(), this.targetOutdoorMusicVol(), fadeMs);
    this.windAmbience?.fade(this.windAmbience.volume(), this.targetWindVol(), fadeMs);
  }

  public playIndoor(fadeMs = 2000): void {
    this.currentEnv = 'indoor';
    this.ensureInit();
    if (!this.unlocked) return;

    // Fade down outdoor
    this.outdoorMusic?.fade(this.outdoorMusic.volume(), 0, fadeMs);
    this.windAmbience?.fade(this.windAmbience.volume(), 0, fadeMs);
    window.setTimeout(() => {
      if (this.currentEnv !== 'outdoor') {
        this.outdoorMusic?.pause();
        this.windAmbience?.pause();
      }
    }, fadeMs + 60);

    // Fade up indoor
    if (this.indoorMusic && !this.indoorMusic.playing()) {
      this.indoorMusic.volume(0);
      this.indoorMusic.play();
    }
    if (this.fireAmbience && !this.fireAmbience.playing()) {
      this.fireAmbience.volume(0);
      this.fireAmbience.play();
    }
    this.indoorMusic?.fade(this.indoorMusic.volume(), this.targetIndoorMusicVol(), fadeMs);
    this.fireAmbience?.fade(this.fireAmbience.volume(), this.targetFireVol(), fadeMs);
  }

  /** Briefly hushes outdoor music when knocking on Santa's door */
  public duckMusic(toRatio = 0.14, fadeMs = 420): void {
    if (!this.unlocked || !this.outdoorMusic) return;
    this.outdoorMusic.fade(this.outdoorMusic.volume(), this.targetOutdoorMusicVol() * toRatio, fadeMs);
  }

  public restoreOutdoorMusic(fadeMs = 1200): void {
    if (!this.unlocked || !this.outdoorMusic || this.currentEnv !== 'outdoor') return;
    this.outdoorMusic.fade(this.outdoorMusic.volume(), this.targetOutdoorMusicVol(), fadeMs);
  }

  public playSfx(name: SfxName): void {
    this.ensureInit();
    if (!this.unlocked) return;
    if (name === 'footstep_snow') {
      this.stepIdx = (this.stepIdx + 1) % 3;
      const key = `footstep_${this.stepIdx + 1}`;
      const h = this.sfx[key];
      if (h) {
        h.rate(0.94 + Math.random() * 0.14);
        h.volume(this.getSfxVol(key));
        h.play();
      }
      return;
    }
    const h = this.sfx[name];
    if (h) {
      if (name === 'dialogue_blip') {
        h.rate(0.92 + Math.random() * 0.18);
      }
      h.volume(this.getSfxVol(name));
      h.play();
    }
  }

  public dispose(): void {
    this.outdoorMusic?.unload();
    this.indoorMusic?.unload();
    this.windAmbience?.unload();
    this.fireAmbience?.unload();
    Object.values(this.sfx).forEach((h) => h.unload());
    this.sfx = {};
    this.initialized = false;
  }
}
