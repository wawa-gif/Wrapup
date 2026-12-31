import { BlurFilter, Container, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { createPixelCabinTextures, PIXEL_H, PIXEL_W, type PixelCabinTextures } from '../animations/pixelArtTextures';
import { EmberSystem, SnowSystem } from '../systems/particleSystem';
import type { SantaExpression } from '../types/narrative';

interface DustMote {
  sprite: Sprite;
  baseY: number;
  speedX: number;
  bobAmp: number;
  bobSpeed: number;
  phase: number;
}

export type CabinCameraShot = 'wide' | 'closeup' | 'ledger';

export interface CabinEntranceOptions {
  reducedMotion: boolean;
  skipImmediate?: boolean;
  onFloorStep: () => void;
  onDoorClose: () => void;
  onSeeSanta: () => void;
  onComplete: () => void;
}

interface WindowFireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface WindowFirework {
  gfx: Graphics;
  color: number;
  sparks: WindowFireworkSpark[];
}

const WIN_FIREWORK_COLORS = [0xffe694, 0x8fd8ff, 0xf79aa0, 0xd9c2ff];

export class CabinInteriorScene {
  public readonly container = new Container();
  private readonly textures: PixelCabinTextures;

  private readonly world = new Container();
  private readonly fgContainer = new Container();
  private readonly flameSprite: Sprite;
  private readonly fireGlow: Sprite;
  private readonly lightShafts: Sprite;
  private readonly candleFlame: Sprite;
  private readonly candleGlow: Sprite;
  private readonly treeLights: Sprite;
  private readonly windowSnow: SnowSystem;
  private readonly windowFireworksLayer = new Container();
  private readonly windowFireworks: WindowFirework[] = [];
  private winFwCooldown = 1.2;
  private readonly embers: EmberSystem;
  private readonly dustMotes: DustMote[] = [];

  private readonly interiorDoorLeaf: Sprite;
  private readonly coldDoorGlow: Sprite;
  private readonly traveler: Sprite;
  private readonly wonderSpark: Sprite;

  private readonly santaGroup = new Container();
  private readonly santaBody: Sprite;
  private readonly santaHead: Sprite;

  private elapsed = 0;
  private flameTimer = 0;
  private flameIdx = 0;
  private blinkTimer = 3.2;
  private isBlinking = false;
  private currentExpression: SantaExpression = 'warm';

  private entranceTimeline: gsap.core.Timeline | null = null;
  private isTravelerWalking = false;
  private walkFrameTimer = 0;
  private walkFrameIdx = 0;
  private stepCallback: (() => void) | null = null;

  constructor() {
    this.textures = createPixelCabinTextures();
    this.container.addChild(this.world);

    const bg = new Sprite(this.textures.backdrop);

    // Interior doorway on far-left wall so traveler walks seamlessly inside
    const doorFrame = new Sprite(this.textures.interiorDoorFrame);
    doorFrame.x = 0;
    doorFrame.y = 112;

    this.coldDoorGlow = new Sprite(this.textures.coldDoorGlow);
    this.coldDoorGlow.x = 26;
    this.coldDoorGlow.y = 148;
    this.coldDoorGlow.alpha = 0;

    this.interiorDoorLeaf = new Sprite(this.textures.interiorDoorLeaf);
    this.interiorDoorLeaf.x = 3;
    this.interiorDoorLeaf.y = 119;

    // Falling pixel snow masked outside the frosty cabin window (160, 42, 74×70)
    const winMask = new Graphics();
    winMask.rect(160, 42, 74, 70).fill(0xffffff);
    const winSnowWrap = new Container();
    winSnowWrap.x = 160;
    winSnowWrap.y = 42;
    winSnowWrap.mask = winMask;
    this.windowSnow = new SnowSystem(this.textures.snowDot, 74, 70, 18, 'far');
    winSnowWrap.addChild(this.windowFireworksLayer, this.windowSnow.container);
    const winFrost = new Sprite(this.textures.windowSnowOverlay);
    winFrost.x = 160;
    winFrost.y = 42;

    // Fireplace glow, animated pixel flames & rising embers
    this.fireGlow = new Sprite(this.textures.warmGlow);
    this.fireGlow.anchor.set(0.5);
    this.fireGlow.x = 80;
    this.fireGlow.y = 158;
    this.fireGlow.scale.set(0.76);
    this.fireGlow.alpha = 0.62;

    this.flameSprite = new Sprite(this.textures.fireplaceFlames[0]);
    this.flameSprite.anchor.set(0.5, 1);
    this.flameSprite.x = 80;
    this.flameSprite.y = 174;

    this.embers = new EmberSystem(this.textures.sparkle, 80, 160);

    // Decorated pixel tree + twinkling lights + wrapped presents
    const tree = new Sprite(this.textures.tree);
    tree.x = 368;
    tree.y = 34;
    this.treeLights = new Sprite(this.textures.treeLights);
    this.treeLights.x = 368;
    this.treeLights.y = 34;

    const presents = new Sprite(this.textures.presents);
    presents.x = 360;
    presents.y = 172;

    // Armchair + expressive pixel Santa
    const chair = new Sprite(this.textures.chair);
    chair.anchor.set(0.5, 1);
    chair.x = 242;
    chair.y = 228;

    this.santaGroup.x = 242;
    this.santaGroup.y = 200;

    this.santaBody = new Sprite(this.textures.santaBody);
    this.santaBody.anchor.set(0.5, 0.85);
    this.santaBody.y = 10;

    this.santaHead = new Sprite(this.textures.santaHeads.warm);
    this.santaHead.anchor.set(0.5, 0.62);
    this.santaHead.y = -54;

    this.santaGroup.addChild(this.santaBody, this.santaHead);

    // Wooden desk with ledger, quill & flickering candle
    const desk = new Sprite(this.textures.deskAndList);
    desk.x = 300;
    desk.y = 128;
    desk.scale.set(0.88);

    this.candleGlow = new Sprite(this.textures.warmGlow);
    this.candleGlow.anchor.set(0.5);
    this.candleGlow.x = 300 + 18 * 0.88;
    this.candleGlow.y = 128 + 13 * 0.88;
    this.candleGlow.scale.set(0.2);
    this.candleGlow.alpha = 0.56;

    this.candleFlame = new Sprite(this.textures.candleFlame);
    this.candleFlame.anchor.set(0.5, 0.85);
    this.candleFlame.x = 300 + 18 * 0.88;
    this.candleFlame.y = 128 + 16 * 0.88;

    // Indoor traveler sprite (enters from far-left doorway and stands on braided rug facing Santa)
    this.traveler = new Sprite(this.textures.travelerIdle);
    this.traveler.anchor.set(0.5, 0.94);
    this.traveler.x = 158;
    this.traveler.y = 228;
    this.traveler.scale.set(1.18);
    this.traveler.visible = false;

    this.wonderSpark = new Sprite(this.textures.wonderSpark);
    this.wonderSpark.anchor.set(0.5, 1);
    this.wonderSpark.visible = false;
    this.wonderSpark.alpha = 0;

    // 2.5D diagonal volumetric light shafts, floor reflections & AO
    this.lightShafts = new Sprite(this.textures.lightShafts);
    this.lightShafts.alpha = 0.88;

    // Floating warm firelit dust motes across the cabin air
    const motesWrap = new Container();
    for (let i = 0; i < 22; i++) {
      const s = new Sprite(this.textures.dustMote);
      s.anchor.set(0.5);
      s.scale.set(0.4 + Math.random() * 0.65);
      s.x = Math.random() * PIXEL_W;
      const by = 36 + Math.random() * 195;
      s.y = by;
      s.alpha = 0.2 + Math.random() * 0.45;
      motesWrap.addChild(s);
      this.dustMotes.push({
        sprite: s,
        baseY: by,
        speedX: 2.5 + Math.random() * 5,
        bobAmp: 3 + Math.random() * 6,
        bobSpeed: 0.7 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Softly blurred foreground lens-occlusion props (1.1a.png 3-plane 2.5D depth)
    const fgSprite = new Sprite(this.textures.foregroundProps);
    fgSprite.x = -24;
    this.fgContainer.addChild(fgSprite);
    this.fgContainer.filters = [new BlurFilter({ strength: 3.5 })];
    this.fgContainer.alpha = 0.92;

    this.world.addChild(
      bg,
      doorFrame,
      this.coldDoorGlow,
      this.interiorDoorLeaf,
      winMask,
      winSnowWrap,
      winFrost,
      this.fireGlow,
      this.flameSprite,
      this.embers.container,
      tree,
      this.treeLights,
      presents,
      desk,
      this.candleGlow,
      this.candleFlame,
      chair,
      this.santaGroup,
      this.traveler,
      this.wonderSpark,
      this.lightShafts,
      motesWrap,
    );
    this.container.addChild(this.fgContainer);
  }

  public placeTravelerOnRug(): void {
    this.entranceTimeline?.kill();
    this.entranceTimeline = null;
    this.isTravelerWalking = false;
    this.stepCallback = null;
    this.interiorDoorLeaf.scale.x = 1;
    this.coldDoorGlow.alpha = 0;
    this.traveler.visible = true;
    this.traveler.texture = this.textures.travelerIdle;
    this.traveler.x = 158;
    this.traveler.y = 228;
    this.traveler.scale.set(1.18);
    this.traveler.alpha = 1;
    this.wonderSpark.visible = false;
  }

  /**
   * Continuous cinematic in-cabin entrance:
   *   1. Door ajar with cold blue winter spill → traveler walks inside past the fireplace
   *   2. Door swings shut softly behind them as warm firelight wraps around them
   *   3. Camera pans gently right to frame both traveler & Santa Claus
   *   4. Wonder spark pops above traveler; Santa lifts gaze from ledger and beams warmly
   *   5. Gentle camera push-in to hand off seamlessly to the close-up conversation
   */
  public playEntranceCutscene(options: CabinEntranceOptions): void {
    this.entranceTimeline?.kill();
    this.stepCallback = options.onFloorStep;

    if (options.skipImmediate) {
      this.placeTravelerOnRug();
      this.setExpression('delighted');
      this.resetCamera();
      options.onComplete();
      return;
    }

    const durScale = options.reducedMotion ? 0.55 : 1.0;

    // Initial beat: framed toward the open left doorway
    this.interiorDoorLeaf.scale.x = 0.14;
    this.coldDoorGlow.alpha = 0.85;
    this.traveler.visible = true;
    this.traveler.alpha = 0;
    this.traveler.x = 18;
    this.traveler.y = 210;
    this.traveler.scale.set(1.02);
    this.wonderSpark.visible = false;
    this.wonderSpark.alpha = 0;
    this.setExpression('checking_list');

    gsap.set(this.world.scale, { x: 1.08, y: 1.08 });
    gsap.set(this.world, { x: 0, y: -12 });
    gsap.set(this.fgContainer, { x: 8 });

    this.isTravelerWalking = true;
    const tl = gsap.timeline({
      onComplete: () => {
        this.isTravelerWalking = false;
        this.stepCallback = null;
        options.onComplete();
      },
    });

    // 1. Step through the doorway & walk across wooden floorboards
    tl.to(this.traveler, { alpha: 1, duration: 0.35 * durScale, ease: 'power1.out' }, 0)
      .to(
        this.traveler,
        {
          x: 158,
          y: 228,
          duration: 1.95 * durScale,
          ease: 'power1.inOut',
        },
        0.05,
      )
      .to(
        this.traveler.scale,
        { x: 1.18, y: 1.18, duration: 1.95 * durScale, ease: 'power1.inOut' },
        0.05,
      )
      // Camera tracks gently rightward across the cabin as traveler walks
      .to(this.world, { x: -PIXEL_W * 0.04, y: -8, duration: 2.1 * durScale, ease: 'power1.inOut' }, 0.25 * durScale)
      .to(this.fgContainer, { x: -12, duration: 2.1 * durScale, ease: 'power1.inOut' }, 0.25 * durScale)
      // Door swings shut softly behind the traveler
      .call(() => options.onDoorClose(), [], 0.95 * durScale)
      .to(this.interiorDoorLeaf.scale, { x: 1, duration: 0.65 * durScale, ease: 'power2.inOut' }, 0.95 * durScale)
      .to(this.coldDoorGlow, { alpha: 0, duration: 0.7 * durScale, ease: 'power2.out' }, 0.95 * durScale)
      // 2. Traveler stops on the braided rug & spots Santa!
      .call(
        () => {
          this.isTravelerWalking = false;
          this.traveler.texture = this.textures.travelerIdle;
          this.wonderSpark.x = this.traveler.x + 2;
          this.wonderSpark.y = this.traveler.y - 52;
          this.wonderSpark.visible = true;
          options.onSeeSanta();
        },
        [],
        2.05 * durScale,
      )
      .fromTo(
        this.wonderSpark,
        { alpha: 0, y: 178 },
        { alpha: 1, y: 168, duration: 0.28 * durScale, ease: 'back.out(2)' },
        2.05 * durScale,
      )
      .to(this.wonderSpark, { alpha: 0, y: 162, duration: 0.42 * durScale, ease: 'power1.in' }, 2.72 * durScale)
      // Santa glances up: surprised → delighted welcome bounce!
      .call(() => this.setExpression('surprised'), [], 2.15 * durScale)
      .call(() => this.setExpression('delighted'), [], 2.68 * durScale)
      .to(this.santaGroup, { y: 194, duration: 0.22 * durScale, yoyo: true, repeat: 1, ease: 'power1.out' }, 2.68 * durScale)
      // 3. Gentle push-in toward Santa before close-up portrait cutscene takes over
      .to(this.world.scale, { x: 1.13, y: 1.13, duration: 1.05 * durScale, ease: 'power2.inOut' }, 3.05 * durScale)
      .to(this.world, { x: -PIXEL_W * 0.068, y: -16, duration: 1.05 * durScale, ease: 'power2.inOut' }, 3.05 * durScale)
      .to(this.fgContainer, { x: -20, duration: 1.05 * durScale, ease: 'power2.inOut' }, 3.05 * durScale);

    this.entranceTimeline = tl;
  }

  public skipEntrance(onComplete: () => void): void {
    this.entranceTimeline?.kill();
    this.entranceTimeline = null;
    this.placeTravelerOnRug();
    this.setExpression('delighted');
    this.resetCamera();
    onComplete();
  }

  public setExpression(expr: SantaExpression): void {
    if (expr === this.currentExpression) return;
    this.currentExpression = expr;
    gsap.killTweensOf(this.santaHead, 'rotation,y');
    this.santaHead.texture = this.textures.santaHeads[expr];
    gsap.fromTo(
      this.santaHead,
      { y: -52, rotation: expr === 'thinking' || expr === 'checking_list' ? -0.05 : 0.03 },
      { y: -54, rotation: expr === 'thinking' ? -0.04 : expr === 'checking_list' ? 0.04 : 0, duration: 0.4, ease: 'power2.out' },
    );
  }

  public setCameraShot(shot: CabinCameraShot): void {
    gsap.killTweensOf(this.world);
    gsap.killTweensOf(this.world.scale);
    gsap.killTweensOf(this.fgContainer, 'x');
    if (shot === 'closeup') {
      gsap.to(this.world.scale, { x: 1.07, y: 1.07, duration: 1.8, ease: 'power2.out' });
      gsap.to(this.world, { x: -PIXEL_W * 0.032, y: -PIXEL_H * 0.024, duration: 1.8, ease: 'power2.out' });
      gsap.to(this.fgContainer, { x: -12, duration: 1.8, ease: 'power2.out' });
    } else if (shot === 'ledger') {
      gsap.to(this.world.scale, { x: 1.1, y: 1.1, duration: 1.6, ease: 'power2.out' });
      gsap.to(this.world, { x: -PIXEL_W * 0.068, y: -PIXEL_H * 0.032, duration: 1.6, ease: 'power2.out' });
      gsap.to(this.fgContainer, { x: -20, duration: 1.6, ease: 'power2.out' });
    } else {
      gsap.to(this.world.scale, { x: 1.0, y: 1.0, duration: 1.6, ease: 'power2.out' });
      gsap.to(this.world, { x: 0, y: 0, duration: 1.6, ease: 'power2.out' });
      gsap.to(this.fgContainer, { x: 0, duration: 1.6, ease: 'power2.out' });
    }
  }

  public pulseCameraGentle(zoom = 1.035): void {
    gsap.to(this.world.scale, { x: zoom, y: zoom, duration: 3.0, ease: 'power1.inOut' });
    gsap.to(this.world, { x: -PIXEL_W * ((zoom - 1) / 2), y: -PIXEL_H * ((zoom - 1) / 2) * 0.6, duration: 3.0, ease: 'power1.inOut' });
  }

  public resetCamera(): void {
    gsap.to(this.world.scale, { x: 1, y: 1, duration: 1.8, ease: 'power1.out' });
    gsap.to(this.world, { x: 0, y: 0, duration: 1.8, ease: 'power1.out' });
    gsap.to(this.fgContainer, { x: 0, duration: 1.8, ease: 'power1.out' });
  }

  public update(dtSec: number, reducedMotion: boolean): void {
    this.elapsed += dtSec;
    this.windowSnow.update(dtSec * 0.35, reducedMotion);
    this.embers.update(dtSec * 0.4, reducedMotion);

    this.flameTimer += dtSec;
    if (this.flameTimer >= (reducedMotion ? 0.3 : 0.13)) {
      this.flameTimer = 0;
      this.flameIdx = (this.flameIdx + 1) % this.textures.fireplaceFlames.length;
      this.flameSprite.texture = this.textures.fireplaceFlames[this.flameIdx];
    }

    if (this.isTravelerWalking) {
      this.walkFrameTimer += dtSec;
      if (this.walkFrameTimer >= 0.12) {
        this.walkFrameTimer = 0;
        const prev = this.walkFrameIdx;
        this.walkFrameIdx = (this.walkFrameIdx + 1) % this.textures.travelerWalkFrames.length;
        this.traveler.texture = this.textures.travelerWalkFrames[this.walkFrameIdx];
        if ((this.walkFrameIdx === 0 || this.walkFrameIdx === 3) && prev !== this.walkFrameIdx) {
          this.stepCallback?.();
        }
      }
    }

    if (!reducedMotion) {
      this.updateWindowFireworks(dtSec);
      const firePulse = Math.sin(this.elapsed * 4.8) * 0.06 + Math.sin(this.elapsed * 9.3) * 0.03;
      this.fireGlow.alpha = 0.56 + firePulse;
      this.lightShafts.alpha = 0.84 + firePulse * 0.8;
      this.candleGlow.alpha = 0.5 + Math.sin(this.elapsed * 6.4) * 0.08;
      this.treeLights.alpha = 0.72 + Math.sin(this.elapsed * 2.0) * 0.25;
      const breath = Math.sin(this.elapsed * 1.55);
      this.santaBody.scale.set(1 + breath * 0.014, 1 - breath * 0.016);
      this.santaHead.y = -54 + breath * 0.8;

      for (const m of this.dustMotes) {
        m.sprite.x += m.speedX * dtSec;
        if (m.sprite.x > PIXEL_W + 8) m.sprite.x = -8;
        m.sprite.y = m.baseY + Math.sin(this.elapsed * m.bobSpeed + m.phase) * m.bobAmp;
      }
    } else if (this.windowFireworks.length > 0) {
      this.clearWindowFireworks();
    }

    if (this.currentExpression !== 'delighted' && this.currentExpression !== 'fond') {
      this.blinkTimer -= dtSec;
      if (this.blinkTimer <= 0 && !this.isBlinking) {
        this.isBlinking = true;
        this.santaHead.texture = this.textures.santaBlink;
        window.setTimeout(() => {
          this.isBlinking = false;
          this.santaHead.texture = this.textures.santaHeads[this.currentExpression];
          this.blinkTimer = 3.2 + Math.random() * 2.8;
        }, 140);
      }
    }
  }

  private clearWindowFireworks(): void {
    for (const fw of this.windowFireworks) {
      this.windowFireworksLayer.removeChild(fw.gfx);
      fw.gfx.destroy();
    }
    this.windowFireworks.length = 0;
  }

  private updateWindowFireworks(dtSec: number): void {
    this.winFwCooldown -= dtSec;
    if (this.winFwCooldown <= 0 && this.windowFireworks.length < 2) {
      const cx = 10 + Math.random() * 54;
      const cy = 8 + Math.random() * 26;
      const color = WIN_FIREWORK_COLORS[Math.floor(Math.random() * WIN_FIREWORK_COLORS.length)];
      const gfx = new Graphics();
      this.windowFireworksLayer.addChild(gfx);
      const count = 6 + Math.floor(Math.random() * 3);
      const sparks: WindowFireworkSpark[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 7 + Math.random() * 10;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.35,
        });
      }
      this.windowFireworks.push({ gfx, color, sparks });
      this.winFwCooldown = 2.4 + Math.random() * 1.8;
    }

    for (let i = this.windowFireworks.length - 1; i >= 0; i--) {
      const fw = this.windowFireworks[i];
      fw.gfx.clear();
      let alive = false;
      for (const sp of fw.sparks) {
        sp.life += dtSec;
        if (sp.life >= sp.maxLife) continue;
        alive = true;
        sp.x += sp.vx * dtSec;
        sp.y += sp.vy * dtSec;
        sp.vx *= 0.96;
        sp.vy = sp.vy * 0.96 + 6 * dtSec;
        const alpha = 0.85 * Math.pow(1 - sp.life / sp.maxLife, 1.4);
        fw.gfx.rect(Math.round(sp.x), Math.round(sp.y), 1, 1).fill({ color: fw.color, alpha });
      }
      if (!alive) {
        this.windowFireworksLayer.removeChild(fw.gfx);
        fw.gfx.destroy();
        this.windowFireworks.splice(i, 1);
      }
    }
  }

  public dispose(): void {
    this.entranceTimeline?.kill();
    this.clearWindowFireworks();
    gsap.killTweensOf(this.santaHead);
    gsap.killTweensOf(this.santaGroup);
    gsap.killTweensOf(this.world);
    gsap.killTweensOf(this.world.scale);
    gsap.killTweensOf(this.fgContainer);
  }
}
