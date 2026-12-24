import { Container, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { createPixelOutdoorTextures, PIXEL_H, PIXEL_W, type PixelOutdoorTextures } from '../animations/pixelArtTextures';
import { SmokeSystem, SnowSystem } from '../systems/particleSystem';

interface Star {
  gfx: Graphics;
  baseAlpha: number;
  speed: number;
  phase: number;
}

export class OutdoorScene {
  public readonly container = new Container();
  private readonly textures: PixelOutdoorTextures;

  private readonly world = new Container();
  private readonly skyLayer = new Container();
  private readonly mountainsLayer = new Container();
  private readonly treesLayer = new Container();
  private readonly midLayer = new Container();
  private readonly footprintsLayer = new Container();
  private readonly cabinLayer = new Container();
  private readonly fgLayer = new Container();

  private readonly stars: Star[] = [];
  private readonly snowFar: SnowSystem;
  private readonly snowNear: SnowSystem;
  private readonly smoke: SmokeSystem;
  private readonly windowsGlow: Sprite;
  private readonly doorSprite: Sprite;
  private readonly lightSpill: Sprite;
  private readonly warmAtmosphere: Sprite;
  private readonly player: Sprite;

  private elapsed = 0;
  private activeTimeline: gsap.core.Timeline | null = null;
  private walkFrameTimer = 0;
  private walkFrameIdx = 0;
  private isWalking = false;
  private lastFootprintX = -999;
  private lastFootprintY = -999;
  private footSide = 1;
  private stepCallback: (() => void) | null = null;

  // Cabin placement in native 480×270 pixel coordinates (right side, matching reference composition)
  private readonly cabinX = 290;
  private readonly cabinY = 90;
  private readonly doorWorldX = 290 + 48;
  private readonly doorWorldY = 90 + 75;

  constructor() {
    this.textures = createPixelOutdoorTextures();
    this.container.addChild(this.world);

    // 1. Bayer-dithered sky + crisp pixel crescent moon
    const sky = new Sprite(this.textures.sky);
    this.skyLayer.addChild(sky);

    const moon = new Sprite(this.textures.moon);
    moon.anchor.set(0.5);
    moon.x = 228;
    moon.y = 44;
    this.skyLayer.addChild(moon);

    // Twinkling pixel stars
    for (let i = 0; i < 62; i++) {
      const g = new Graphics();
      const x = Math.floor(Math.random() * PIXEL_W);
      const y = Math.floor(Math.random() * (PIXEL_H * 0.56));
      if (i % 7 === 0) {
        g.rect(-2, 0, 5, 1).rect(0, -2, 1, 5).fill({ color: 0xf0ebdf, alpha: 0.95 });
      } else {
        g.rect(0, 0, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1).fill({ color: 0xdce5f0, alpha: 0.9 });
      }
      g.x = x;
      g.y = y;
      const baseAlpha = 0.28 + Math.random() * 0.72;
      g.alpha = baseAlpha;
      this.skyLayer.addChild(g);
      this.stars.push({
        gfx: g,
        baseAlpha,
        speed: 0.9 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 2. Distant pixel mountains
    const mts = new Sprite(this.textures.mountainsFar);
    mts.x = -32;
    this.mountainsLayer.addChild(mts);

    // 3. Far snow & treeline
    this.snowFar = new SnowSystem(this.textures.snowFlake, PIXEL_W, PIXEL_H, 58, 'far');
    const trees = new Sprite(this.textures.treesBack);
    trees.x = -32;
    this.treesLayer.addChild(trees);

    // 4. Rolling snow hills & footpath
    const hills = new Sprite(this.textures.midgroundHills);
    hills.x = -24;
    this.midLayer.addChild(hills);

    // 5. Santa's pixel cabin + smooth volumetric light blooms
    this.smoke = new SmokeSystem(this.textures.smokePuff, this.cabinX + 107, this.cabinY + 12);

    const cabinBody = new Sprite(this.textures.cabinBody);
    cabinBody.x = this.cabinX;
    cabinBody.y = this.cabinY;

    this.windowsGlow = new Sprite(this.textures.cabinWindowsGlow);
    this.windowsGlow.x = this.cabinX;
    this.windowsGlow.y = this.cabinY;

    this.warmAtmosphere = new Sprite(this.textures.softGlow);
    this.warmAtmosphere.anchor.set(0.5);
    this.warmAtmosphere.x = this.cabinX + 76;
    this.warmAtmosphere.y = this.cabinY + 86;
    this.warmAtmosphere.scale.set(0.75);
    this.warmAtmosphere.alpha = 0.28;

    this.lightSpill = new Sprite(this.textures.cabinLightSpill);
    this.lightSpill.anchor.set(0.5, 0);
    this.lightSpill.x = this.doorWorldX + 9;
    this.lightSpill.y = this.doorWorldY + 30;
    this.lightSpill.alpha = 0;
    this.lightSpill.scale.set(0.6, 0.35);

    this.doorSprite = new Sprite(this.textures.cabinDoor);
    this.doorSprite.x = this.doorWorldX;
    this.doorSprite.y = this.doorWorldY;

    this.cabinLayer.addChild(
      this.warmAtmosphere,
      this.smoke.container,
      cabinBody,
      this.windowsGlow,
      this.lightSpill,
      this.doorSprite,
    );

    // 6. Player character sprite
    this.player = new Sprite(this.textures.walkFrames[0]);
    this.player.anchor.set(0.5, 0.94);
    this.player.visible = false;
    this.resetPlayerPosition();

    // 7. Foreground snowbanks & near snowfall
    const fgSnow = new Sprite(this.textures.foregroundSnow);
    fgSnow.x = -36;
    fgSnow.y = PIXEL_H - 58;
    this.fgLayer.addChild(fgSnow);

    this.snowNear = new SnowSystem(this.textures.snowFlake, PIXEL_W, PIXEL_H, 68, 'near');

    this.world.addChild(
      this.skyLayer,
      this.mountainsLayer,
      this.snowFar.container,
      this.treesLayer,
      this.midLayer,
      this.footprintsLayer,
      this.cabinLayer,
      this.player,
      this.fgLayer,
      this.snowNear.container,
    );
  }

  private resetPlayerPosition(): void {
    this.player.x = -20;
    this.player.y = 242;
    this.player.scale.set(1.0);
    this.player.alpha = 1;
    this.player.texture = this.textures.walkFrames[0];
    this.doorSprite.scale.x = 1;
    this.lightSpill.alpha = 0;
    this.warmAtmosphere.alpha = 0.28;
    this.footprintsLayer.removeChildren();
    this.lastFootprintX = -999;
    this.lastFootprintY = -999;
  }

  public resetForMenu(): void {
    this.activeTimeline?.kill();
    this.activeTimeline = null;
    this.isWalking = false;
    this.stepCallback = null;
    this.player.visible = false;
    this.resetPlayerPosition();
    this.applyParallax(0);
    gsap.set(this.world, { x: 0, y: 0, scale: 1 });
  }

  private applyParallax(progress: number): void {
    this.skyLayer.x = -progress * 3;
    this.mountainsLayer.x = -progress * 9;
    this.treesLayer.x = -progress * 14;
    this.midLayer.x = -progress * 18;
    this.footprintsLayer.x = -progress * 18;
    this.cabinLayer.x = -progress * 18;
    this.fgLayer.x = -progress * 26;
  }

  private stampFootprint(worldX: number, worldY: number, scale: number): void {
    const dx = worldX - this.lastFootprintX;
    const dy = worldY - this.lastFootprintY;
    if (Math.hypot(dx, dy) < 13 * scale) return;
    this.lastFootprintX = worldX;
    this.lastFootprintY = worldY;
    this.footSide *= -1;

    const fp = new Sprite(this.textures.footprint);
    fp.anchor.set(0.5);
    fp.x = Math.round(worldX - this.cabinLayer.x);
    fp.y = Math.round(worldY + this.footSide * 2 * scale);
    fp.scale.set(scale);
    fp.alpha = 0.72;
    this.footprintsLayer.addChild(fp);
    gsap.to(fp, { alpha: 0.35, duration: 8, ease: 'power1.out' });
  }

  public playWalkingSequence(options: {
    reducedMotion: boolean;
    skipImmediate?: boolean;
    onFootstep: () => void;
    onComplete: () => void;
  }): void {
    this.activeTimeline?.kill();
    this.resetPlayerPosition();
    this.player.visible = true;
    this.stepCallback = options.onFootstep;

    const targetX = this.doorWorldX - 8;
    const targetY = this.doorWorldY + 34;

    if (options.skipImmediate) {
      this.applyParallax(0.85);
      this.player.x = targetX - 18 * 0.85;
      this.player.y = targetY;
      this.player.scale.set(0.72);
      this.warmAtmosphere.alpha = 0.62;
      this.isWalking = false;
      options.onComplete();
      return;
    }

    this.isWalking = true;
    const duration = options.reducedMotion ? 3.0 : 5.8;
    const prog = { t: 0 };

    const tl = gsap.timeline({
      onComplete: () => {
        this.isWalking = false;
        this.stepCallback = null;
        options.onComplete();
      },
    });

    tl.to(prog, {
      t: 1,
      duration,
      ease: 'power1.inOut',
      onUpdate: () => {
        const u = prog.t;
        const p0x = -12, p0y = 242;
        const p1x = 128, p1y = 236;
        const p2x = 260, p2y = 222;
        const p3x = targetX, p3y = targetY;
        const inv = 1 - u;
        const bx = inv ** 3 * p0x + 3 * inv ** 2 * u * p1x + 3 * inv * u ** 2 * p2x + u ** 3 * p3x;
        const by = inv ** 3 * p0y + 3 * inv ** 2 * u * p1y + 3 * inv * u ** 2 * p2y + u ** 3 * p3y;

        this.applyParallax(u * 0.85);
        this.player.x = bx + this.cabinLayer.x;
        this.player.y = by;
        const scale = 1.0 - u * 0.3;
        this.player.scale.set(scale);
        this.warmAtmosphere.alpha = 0.28 + u * 0.42;

        // Subtle cinematic camera tracking
        this.world.scale.set(1 + u * 0.06);
        this.world.x = -PIXEL_W * u * 0.04;
        this.world.y = -PIXEL_H * u * 0.025;

        this.stampFootprint(this.player.x, this.player.y, scale);
      },
    });

    this.activeTimeline = tl;
  }

  public skipWalkToArrival(onComplete: () => void): void {
    if (!this.activeTimeline) return;
    this.activeTimeline.kill();
    this.activeTimeline = null;
    this.isWalking = false;
    this.stepCallback = null;
    this.applyParallax(0.85);
    this.player.visible = true;
    this.player.x = this.doorWorldX - 8 + this.cabinLayer.x;
    this.player.y = this.doorWorldY + 34;
    this.player.scale.set(0.7);
    this.warmAtmosphere.alpha = 0.66;
    onComplete();
  }

  public playArrivalAndEnter(options: {
    onKnock: () => void;
    onDialogueTrigger: () => void;
    onDoorOpen: () => void;
    onEnterStart: () => void;
    onEntered: () => void;
  }): void {
    this.activeTimeline?.kill();
    this.isWalking = false;
    this.player.visible = true;
    this.player.texture = this.textures.knockFrame;

    const tl = gsap.timeline();
    tl.call(() => options.onKnock())
      .to(this.player, { y: this.player.y - 1.5, duration: 0.14, repeat: 5, yoyo: true, ease: 'power1.inOut' })
      .call(() => {
        this.player.texture = this.textures.walkFrames[0];
        options.onDialogueTrigger();
      })
      .to({}, { duration: 2.2 })
      .call(() => options.onDoorOpen())
      .to(this.doorSprite.scale, { x: 0.15, duration: 1.0, ease: 'power2.inOut' }, 'open')
      .to(this.lightSpill, { alpha: 0.94, duration: 0.95, ease: 'power2.out' }, 'open+=0.1')
      .to(this.lightSpill.scale, { x: 1.08, y: 1.05, duration: 1.05, ease: 'power2.out' }, 'open+=0.1')
      .to(this.warmAtmosphere, { alpha: 0.92, duration: 1.0, ease: 'power2.out' }, 'open+=0.1')
      .to({}, { duration: 0.5 })
      .call(() => {
        this.isWalking = true;
        options.onEnterStart();
      })
      .to(this.player, {
        x: this.doorWorldX + 10 + this.cabinLayer.x,
        y: this.doorWorldY + 31,
        alpha: 0,
        duration: 1.05,
        ease: 'power2.in',
      }, 'enter')
      .to(this.player.scale, { x: 0.52, y: 0.52, duration: 1.05, ease: 'power2.in' }, 'enter')
      .call(() => {
        this.isWalking = false;
        options.onEntered();
      });

    this.activeTimeline = tl;
  }

  public playLeavingSequence(): void {
    this.activeTimeline?.kill();
    this.resetPlayerPosition();
    this.applyParallax(0.65);
    gsap.set(this.world, { x: 0, y: 0, scale: 1 });
    this.player.visible = true;
    this.doorSprite.scale.x = 0.22;
    this.lightSpill.alpha = 0.72;
    this.lightSpill.scale.set(0.95, 0.92);
    this.warmAtmosphere.alpha = 0.58;

    this.player.x = this.doorWorldX + 9 + this.cabinLayer.x;
    this.player.y = this.doorWorldY + 32;
    this.player.scale.set(-0.62, 0.62);
    this.player.alpha = 0;

    this.isWalking = true;
    const prog = { t: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        this.isWalking = false;
      },
    });
    tl.to(this.player, { alpha: 1, duration: 0.75, ease: 'power1.out' }, 0)
      .to(prog, {
        t: 1,
        duration: 5.5,
        ease: 'power1.out',
        onUpdate: () => {
          const u = prog.t;
          const startX = this.doorWorldX + 9 + this.cabinLayer.x;
          const endX = 148;
          const startY = this.doorWorldY + 32;
          const endY = 236;
          this.player.x = startX + (endX - startX) * u;
          this.player.y = startY + (endY - startY) * u + Math.sin(u * Math.PI) * 5;
          const s = 0.62 + u * 0.28;
          this.player.scale.set(-s, s);
          this.stampFootprint(this.player.x, this.player.y, s);
        },
      }, 0.2)
      .to(this.doorSprite.scale, { x: 1, duration: 1.1, ease: 'power2.inOut' }, 1.5)
      .to(this.lightSpill, { alpha: 0, duration: 1.1, ease: 'power2.inOut' }, 1.5)
      .to(this.warmAtmosphere, { alpha: 0.32, duration: 2.0 }, 2.1);

    this.activeTimeline = tl;
  }

  public update(dtSec: number, reducedMotion: boolean): void {
    this.elapsed += dtSec;
    this.snowFar.update(dtSec * 0.4, reducedMotion);
    this.snowNear.update(dtSec * 0.45, reducedMotion);
    this.smoke.update(dtSec * 0.55, reducedMotion);

    if (!reducedMotion) {
      for (const s of this.stars) {
        s.gfx.alpha = s.baseAlpha * (0.62 + 0.38 * Math.sin(this.elapsed * s.speed + s.phase));
      }
      this.windowsGlow.alpha =
        0.92 + Math.sin(this.elapsed * 3.1) * 0.04 + Math.sin(this.elapsed * 7.3) * 0.025;
    }

    if (this.isWalking) {
      this.walkFrameTimer += dtSec;
      if (this.walkFrameTimer >= 0.12) {
        this.walkFrameTimer = 0;
        const prev = this.walkFrameIdx;
        this.walkFrameIdx = (this.walkFrameIdx + 1) % this.textures.walkFrames.length;
        this.player.texture = this.textures.walkFrames[this.walkFrameIdx];
        if ((this.walkFrameIdx === 0 || this.walkFrameIdx === 3) && prev !== this.walkFrameIdx) {
          this.stepCallback?.();
        }
      }
    }
  }

  public dispose(): void {
    this.activeTimeline?.kill();
  }
}
