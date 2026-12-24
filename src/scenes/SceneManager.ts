import { Application, Graphics } from 'pixi.js';
import { STAGE_H, STAGE_W } from '../animations/painterlyTextures';
import { crossfadeScenes } from '../animations/transitions';
import type { SantaExpression } from '../types/narrative';
import { CabinInteriorScene } from './CabinInteriorScene';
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
      antialias: true,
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

    // Warm golden fade veil used for cinematic cabin entry/exit
    this.fadeOverlay = new Graphics();
    this.fadeOverlay.rect(0, 0, STAGE_W, STAGE_H).fill(0x281a12);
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

    // Cover scaling: keep the entire viewport filled with zero letterbox bars
    const scale = Math.max(w / STAGE_W, h / STAGE_H);
    const isNarrow = w / h < 0.85;
    // On mobile portrait, bias framing right so Santa's cabin stays clearly visible below/beside menu
    const biasX = isNarrow ? -STAGE_W * scale * 0.56 + w * 0.5 : (w - STAGE_W * scale) * 0.5;
    const posY = (h - STAGE_H * scale) * 0.52;

    for (const c of [this.outdoor.container, this.interior.container, this.fadeOverlay]) {
      c.scale.set(scale);
      c.x = c === this.interior.container ? (w - STAGE_W * scale) * 0.5 : biasX;
      c.y = posY;
    }
    this.fadeOverlay.clear();
    this.fadeOverlay.rect(0, 0, w / scale + 800, h / scale + 400).fill(0x281810);
    this.fadeOverlay.x = -400;
    this.fadeOverlay.y = -200;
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
    await crossfadeScenes(this.outdoor.container, this.interior.container, this.fadeOverlay, this.reducedMotion ? 0.5 : 1.3);
    this.interior.resetCamera();
    this.interior.pulseCameraGentle(1.03);
  }

  public async transitionToCabinImmediate(): Promise<void> {
    this.active = 'interior';
    this.outdoor.container.visible = false;
    this.interior.container.visible = true;
    this.interior.container.alpha = 1;
    this.fadeOverlay.alpha = 0;
    this.interior.resetCamera();
  }

  public async transitionToEnding(): Promise<void> {
    this.active = 'outdoor';
    this.outdoor.playLeavingSequence();
    await crossfadeScenes(this.interior.container, this.outdoor.container, this.fadeOverlay, this.reducedMotion ? 0.5 : 1.35);
  }

  public setSantaExpression(expr: SantaExpression): void {
    this.interior.setExpression(expr);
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
