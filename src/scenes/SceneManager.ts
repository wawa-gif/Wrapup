import { Application, Graphics } from 'pixi.js';
import { PIXEL_H, PIXEL_W } from '../animations/pixelArtTextures';
import { crossfadeScenes } from '../animations/transitions';
import type { SantaExpression } from '../types/narrative';
import { CabinInteriorScene, type CabinCameraShot, type CabinEntranceOptions } from './CabinInteriorScene';
import { OutdoorScene } from './OutdoorScene';

export class SceneManager {
  public readonly app = new Application();
  private outdoor!: OutdoorScene;
  private interior!: CabinInteriorScene;
  private fadeOverlay!: Graphics;
  private active: 'outdoor' | 'interior' = 'outdoor';
  private reducedMotion = false;
  private destroyed = false;
  private resizeHandler: (() => void) | null = null;

  public async init(host: HTMLElement): Promise<boolean> {
    await this.app.init({
      width: host.clientWidth || window.innerWidth,
      height: host.clientHeight || window.innerHeight,
      backgroundColor: 0x101522,
      antialias: false,
      roundPixels: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    if (this.destroyed) {
      this.app.destroy(true);
      return false;
    }

    host.appendChild(this.app.canvas);
    this.app.canvas.style.display = 'block';
    this.app.canvas.style.width = '100%';
    this.app.canvas.style.height = '100%';

    this.outdoor = new OutdoorScene();
    this.interior = new CabinInteriorScene();
    this.interior.container.visible = false;
    this.interior.container.alpha = 0;

    this.fadeOverlay = new Graphics();
    this.fadeOverlay.rect(0, 0, PIXEL_W, PIXEL_H).fill(0x281810);
    this.fadeOverlay.alpha = 0;

    this.app.stage.addChild(this.outdoor.container, this.interior.container, this.fadeOverlay);

    this.resizeHandler = () => this.fitStage(host);
    window.addEventListener('resize', this.resizeHandler);
    this.fitStage(host);

    this.app.ticker.add((ticker) => {
      if (this.destroyed) return;
      const dtSec = Math.min(ticker.deltaMS / 1000, 0.06);
      if (this.active === 'outdoor' || this.outdoor.container.visible) {
        this.outdoor.update(dtSec, this.reducedMotion);
      }
      if (this.active === 'interior' || this.interior.container.visible) {
        this.interior.update(dtSec, this.reducedMotion);
      }
    });

    return true;
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  private fitStage(host: HTMLElement): void {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    this.app.renderer.resize(w, h);

    // Cover scaling keeping the 480×270 pixel art sharp across desktop & mobile
    const scale = Math.max(w / PIXEL_W, h / PIXEL_H);
    const isNarrow = w / h < 0.85;
    const rawBiasX = -338 * scale + w * 0.5;
    const minX = w - PIXEL_W * scale;
    const biasX = isNarrow ? Math.max(minX, Math.min(0, rawBiasX)) : (w - PIXEL_W * scale) * 0.5;
    const posY = (h - PIXEL_H * scale) * 0.52;

    for (const c of [this.outdoor.container, this.interior.container]) {
      c.scale.set(scale);
      c.x = c === this.interior.container ? (w - PIXEL_W * scale) * 0.5 : biasX;
      c.y = posY;
    }

    this.fadeOverlay.clear();
    this.fadeOverlay.rect(0, 0, w, h).fill(0x281810);
    this.fadeOverlay.scale.set(1);
    this.fadeOverlay.x = 0;
    this.fadeOverlay.y = 0;
  }

  public resetToMenu(): void {
    this.active = 'outdoor';
    this.outdoor.container.visible = true;
    this.outdoor.container.alpha = 1;
    this.interior.container.visible = false;
    this.interior.container.alpha = 0;
    this.fadeOverlay.alpha = 0;
    this.outdoor.resetForMenu();
  }

  public playWalk(options: {
    skipImmediate?: boolean;
    onFootstep: () => void;
    onComplete: () => void;
  }): void {
    this.outdoor.playWalkingSequence({
      reducedMotion: this.reducedMotion,
      skipImmediate: options.skipImmediate,
      onFootstep: options.onFootstep,
      onComplete: options.onComplete,
    });
  }

  public skipWalk(onComplete: () => void): void {
    this.outdoor.skipWalkToArrival(onComplete);
  }

  public playArrival(options: {
    onKnock: () => void;
    onDialogueTrigger: () => void;
    onDoorOpen: () => void;
    onEnterStart: () => void;
    onEntered: () => void;
  }): void {
    this.outdoor.playArrivalAndEnter(options);
  }

  public async transitionToCabin(): Promise<void> {
    this.active = 'interior';
    await crossfadeScenes(this.outdoor.container, this.interior.container, this.fadeOverlay, this.reducedMotion ? 0.45 : 1.0);
  }

  public playCabinEntrance(options: CabinEntranceOptions): void {
    this.interior.playEntranceCutscene(options);
  }

  public skipCabinEntrance(onComplete: () => void): void {
    this.interior.skipEntrance(onComplete);
  }

  public async transitionToCabinImmediate(): Promise<void> {
    this.active = 'interior';
    this.outdoor.container.visible = false;
    this.interior.container.visible = true;
    this.interior.container.alpha = 1;
    this.fadeOverlay.alpha = 0;
    this.interior.placeTravelerOnRug();
    this.interior.resetCamera();
  }

  public async transitionToEnding(): Promise<void> {
    this.active = 'outdoor';
    this.outdoor.playLeavingSequence();
    await crossfadeScenes(this.interior.container, this.outdoor.container, this.fadeOverlay, this.reducedMotion ? 0.45 : 1.25);
  }

  public setSantaExpression(expr: SantaExpression): void {
    this.interior.setExpression(expr);
  }

  public setCabinShot(shot: CabinCameraShot): void {
    this.interior.setCameraShot(shot);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }
    this.outdoor?.dispose();
    this.interior?.dispose();
    try {
      this.app.destroy(true, { children: true });
    } catch {
      // Ignore if init did not complete
    }
  }
}
