import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import gsap from 'gsap';
import { createOutdoorTextures, STAGE_H, STAGE_W, type OutdoorTextures } from '../animations/painterlyTextures';
import { SmokeSystem, SnowSystem } from '../systems/particleSystem';

interface Star {
  gfx: Graphics;
  baseAlpha: number;
  speed: number;
  phase: number;
}

export class OutdoorScene {
  public readonly container = new Container();
  private readonly textures: OutdoorTextures;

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

  // Cabin placement in logical 1600x900 world coordinates
  private readonly cabinX = 965;
  private readonly cabinY = 300;
  // Exact door hinge world coordinate relative to cabin sprite
  private readonly doorWorldX = 965 + 172;
  private readonly doorWorldY = 300 + 278;

  constructor() {
    this.textures = createOutdoorTextures();
    this.container.addChild(this.world);

    // 1. Sky + crescent moon
    const sky = new Sprite(this.textures.sky);
    this.skyLayer.addChild(sky);

    const moon = new Sprite(this.textures.moon);
    moon.anchor.set(0.5);
    moon.x = 760;
    moon.y = 148;
    moon.scale.set(0.9);
    this.skyLayer.addChild(moon);

    // Twinkling hand-drawn stars
    for (let i = 0; i < 68; i++) {
      const g = new Graphics();
      const x = Math.random() * STAGE_W;
      const y = Math.random() * (STAGE_H * 0.56);
      const r = 1 + Math.random() * 2.2;
      if (i % 7 === 0) {
        // Subtle 4-point storybook twinkle star
        g.moveTo(0, -r * 3.1)
          .quadraticCurveTo(0.8, -0.8, r * 3.1, 0)
          .quadraticCurveTo(0.8, 0.8, 0, r * 3.1)
          .quadraticCurveTo(-0.8, 0.8, -r * 3.1, 0)
          .quadraticCurveTo(-0.8, -0.8, 0, -r * 3.1)
          .fill({ color: 0xf0ebdf, alpha: 0.9 });
      } else {
        g.circle(0, 0, r).fill({ color: 0xdce5f0, alpha: 0.85 });
      }
      g.x = x;
      g.y = y;
      const baseAlpha = 0.28 + Math.random() * 0.68;
      g.alpha = baseAlpha;
      this.skyLayer.addChild(g);
      this.stars.push({
        gfx: g,
        baseAlpha,
        speed: 0.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 2. Distant mountains (oversized for smooth parallax)
    const mts = new Sprite(this.textures.mountainsFar);
    mts.x = -100;
    this.mountainsLayer.addChild(mts);

    // 3. Far snow & background treeline
    this.snowFar = new SnowSystem(this.textures.snowFlake, STAGE_W, STAGE_H, 76, 'far');
    const trees = new Sprite(this.textures.treesBack);
    trees.x = -100;
    this.treesLayer.addChild(trees);

    // 4. Midground hills & curved pathway
    const hills = new Sprite(this.textures.midgroundHills);
    hills.x = -80;
    this.midLayer.addChild(hills);

    // 5. Santa's Cabin (chimney smoke behind roofline, door hinged, warm glow overlay)
    this.smoke = new SmokeSystem(this.textures.smokePuff, this.cabinX + 385, this.cabinY + 56);

    const cabinBody = new Sprite(this.textures.cabinBody);
    cabinBody.x = this.cabinX;
    cabinBody.y = this.cabinY;

    this.windowsGlow = new Sprite(this.textures.cabinWindowsGlow);
    this.windowsGlow.x = this.cabinX;
    this.windowsGlow.y = this.cabinY;

    // Warm golden atmosphere wash that strengthens as player approaches
    this.warmAtmosphere = new Sprite(this.textures.softGlow);
    this.warmAtmosphere.anchor.set(0.5);
    this.warmAtmosphere.x = this.cabinX + 260;
    this.warmAtmosphere.y = this.cabinY + 320;
    this.warmAtmosphere.scale.set(2.5);
    this.warmAtmosphere.alpha = 0.24;

    // Light spill onto snow (hidden until door opens)
    this.lightSpill = new Sprite(this.textures.cabinLightSpill);
    this.lightSpill.anchor.set(0.5, 0);
    this.lightSpill.x = this.doorWorldX + 34;
    this.lightSpill.y = this.doorWorldY + 112;
    this.lightSpill.alpha = 0;
    this.lightSpill.scale.set(0.6, 0.3);

    // Hinged door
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

    // 6. Player character
    this.player = new Sprite(this.textures.walkFrames[0]);
    this.player.anchor.set(0.5, 0.94);
    this.player.visible = false;
    this.resetPlayerPosition();

    // 7. Foreground snowbanks & near snowfall
    const fgSnow = new Sprite(this.textures.foregroundSnow);
    fgSnow.x = -120;
    fgSnow.y = STAGE_H - 210;
    this.fgLayer.addChild(fgSnow);

    this.snowNear = new SnowSystem(this.textures.snowFlake, STAGE_W, STAGE_H, 92, 'near');

    // Subtle paper grain over whole outdoor painting
    const grain = new TilingSprite({ texture: this.textures.paperGrain, width: STAGE_W, height: STAGE_H });
    grain.alpha = 0.55;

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
      grain,
    );
  }

  private resetPlayerPosition(): void {
    this.player.x = -70;
    this.player.y = 812;
    this.player.scale.set(1.0);
    this.player.alpha = 1;
    this.player.texture = this.textures.walkFrames[0];
    this.doorSprite.scale.x = 1;
    this.doorSprite.skew.y = 0;
    this.lightSpill.alpha = 0;
    this.warmAtmosphere.alpha = 0.24;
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
    this.skyLayer.x = -progress * 8;
    this.mountainsLayer.x = -progress * 26;
    this.treesLayer.x = -progress * 44;
    this.midLayer.x = -progress * 60;
    this.footprintsLayer.x = -progress * 60;
    this.cabinLayer.x = -progress * 60;
    this.fgLayer.x = -progress * 88;
  }

  private stampFootprint(worldX: number, worldY: number, scale: number): void {
    const dx = worldX - this.lastFootprintX;
    const dy = worldY - this.lastFootprintY;
    if (Math.hypot(dx, dy) < 42 * scale) return;
    this.lastFootprintX = worldX;
    this.lastFootprintY = worldY;
    this.footSide *= -1;

    const fp = new Sprite(this.textures.footprint);
    fp.anchor.set(0.5);
    // Store in midLayer-aligned coordinates so parallax matches the snow path
    fp.x = worldX - this.cabinLayer.x;
    fp.y = worldY + this.footSide * 5 * scale;
    fp.scale.set(scale * 0.92);
    fp.rotation = Math.atan2(dy || 0, dx || 1) * 0.25;
    fp.alpha = 0.72;
    this.footprintsLayer.addChild(fp);
    gsap.to(fp, { alpha: 0.4, duration: 8, ease: 'power1.out' });
  }

  public playWalkingSequence(
    options: {
      reducedMotion: boolean;
      skipImmediate?: boolean;
      onFootstep: () => void;
      onComplete: () => void;
    },
  ): void {
    this.activeTimeline?.kill();
    this.resetPlayerPosition();
    this.player.visible = true;
    this.stepCallback = options.onFootstep;

    const targetX = this.doorWorldX - 24;
    const targetY = this.doorWorldY + 122;

    if (options.skipImmediate) {
      this.applyParallax(0.85);
      this.player.x = targetX - 60 * 0.85;
      this.player.y = targetY;
      this.player.scale.set(0.68);
      this.warmAtmosphere.alpha = 0.56;
      this.isWalking = false;
      options.onComplete();
      return;
    }

    this.isWalking = true;
    const duration = options.reducedMotion ? 3.2 : 6.0;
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
        // Curved path matching the painted snowy trail
        const p0x = -40, p0y = 815;
        const p1x = 420, p1y = 790;
        const p2x = 840, p2y = 746;
        const p3x = targetX, p3y = targetY;
        const inv = 1 - u;
        const bx = inv ** 3 * p0x + 3 * inv ** 2 * u * p1x + 3 * inv * u ** 2 * p2x + u ** 3 * p3x;
        const by = inv ** 3 * p0y + 3 * inv ** 2 * u * p1y + 3 * inv * u ** 2 * p2y + u ** 3 * p3y;

        this.applyParallax(u * 0.85);
        this.player.x = bx + this.cabinLayer.x;
        this.player.y = by;
        const scale = 1.0 - u * 0.34;
        this.player.scale.set(scale);

        // Warm cabin light bloom swells gently as traveler nears the porch
        this.warmAtmosphere.alpha = 0.24 + u * 0.38;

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
    this.player.x = this.doorWorldX - 24 + this.cabinLayer.x;
    this.player.y = this.doorWorldY + 122;
    this.player.scale.set(0.66);
    this.warmAtmosphere.alpha = 0.62;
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
    // Little knock gesture pulse
    tl.call(() => options.onKnock())
      .to(this.player, { y: this.player.y - 3, duration: 0.14, repeat: 5, yoyo: true, ease: 'power1.inOut' })
      .call(() => {
        this.player.texture = this.textures.walkFrames[0];
        options.onDialogueTrigger();
      })
      .to({}, { duration: 2.35 }) // Hold for Santa's muffled greeting from inside
      .call(() => options.onDoorOpen())
      .to(this.doorSprite.scale, { x: 0.16, duration: 1.05, ease: 'power2.inOut' }, 'open')
      .to(this.doorSprite.skew, { y: 0.16, duration: 1.05, ease: 'power2.inOut' }, 'open')
      .to(this.lightSpill, { alpha: 0.92, duration: 0.95, ease: 'power2.out' }, 'open+=0.15')
      .to(this.lightSpill.scale, { x: 1.08, y: 1.05, duration: 1.1, ease: 'power2.out' }, 'open+=0.15')
      .to(this.warmAtmosphere, { alpha: 0.88, duration: 1.1, ease: 'power2.out' }, 'open+=0.1')
      .to({}, { duration: 0.55 })
      .call(() => {
        this.isWalking = true;
        options.onEnterStart();
      })
      .to(this.player, {
        x: this.doorWorldX + 32 + this.cabinLayer.x,
        y: this.doorWorldY + 114,
        alpha: 0,
        duration: 1.1,
        ease: 'power2.in',
      }, 'enter')
      .to(this.player.scale, { x: 0.52, y: 0.52, duration: 1.1, ease: 'power2.in' }, 'enter')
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
    this.player.visible = true;
    this.doorSprite.scale.x = 0.24;
    this.lightSpill.alpha = 0.72;
    this.lightSpill.scale.set(0.95, 0.92);
    this.warmAtmosphere.alpha = 0.58;

    this.player.x = this.doorWorldX + 30 + this.cabinLayer.x;
    this.player.y = this.doorWorldY + 116;
    this.player.scale.set(-0.58, 0.58); // Face gently left as leaving home
    this.player.alpha = 0;

    this.isWalking = true;
    const prog = { t: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        this.isWalking = false;
      },
    });
    tl.to(this.player, { alpha: 1, duration: 0.8, ease: 'power1.out' }, 0)
      .to(prog, {
        t: 1,
        duration: 5.8,
        ease: 'power1.out',
        onUpdate: () => {
          const u = prog.t;
          const startX = this.doorWorldX + 30 + this.cabinLayer.x;
          const endX = 480;
          const startY = this.doorWorldY + 116;
          const endY = 790;
          this.player.x = startX + (endX - startX) * u;
          this.player.y = startY + (endY - startY) * u + Math.sin(u * Math.PI) * 14;
          const s = 0.58 + u * 0.26;
          this.player.scale.set(-s, s);
          this.stampFootprint(this.player.x, this.player.y, s);
        },
      }, 0.2)
      .to(this.doorSprite.scale, { x: 1, duration: 1.2, ease: 'power2.inOut' }, 1.6)
      .to(this.lightSpill, { alpha: 0, duration: 1.2, ease: 'power2.inOut' }, 1.6)
      .to(this.warmAtmosphere, { alpha: 0.34, duration: 2.0 }, 2.2);

    this.activeTimeline = tl;
  }

  public update(dtSec: number, reducedMotion: boolean): void {
    this.elapsed += dtSec;
    this.snowFar.update(dtSec, reducedMotion);
    this.snowNear.update(dtSec, reducedMotion);
    this.smoke.update(dtSec, reducedMotion);

    // Subtle twinkling stars
    if (!reducedMotion) {
      for (const s of this.stars) {
        s.gfx.alpha = s.baseAlpha * (0.62 + 0.38 * Math.sin(this.elapsed * s.speed + s.phase));
      }
      // Gentle hearth glow flickering through cabin windows
      const flicker =
        0.92 +
        Math.sin(this.elapsed * 3.1) * 0.04 +
        Math.sin(this.elapsed * 7.3) * 0.025 +
        Math.sin(this.elapsed * 1.1) * 0.015;
      this.windowsGlow.alpha = flicker;
    }

    // Player stride animation frames
    if (this.isWalking) {
      this.walkFrameTimer += dtSec;
      const frameDur = 0.17;
      if (this.walkFrameTimer >= frameDur) {
        this.walkFrameTimer = 0;
        const prev = this.walkFrameIdx;
        this.walkFrameIdx = (this.walkFrameIdx + 1) % this.textures.walkFrames.length;
        this.player.texture = this.textures.walkFrames[this.walkFrameIdx];
        if ((this.walkFrameIdx === 0 || this.walkFrameIdx === 2) && prev !== this.walkFrameIdx) {
          this.stepCallback?.();
        }
      }
    }
  }

  public dispose(): void {
    this.activeTimeline?.kill();
  }
}
