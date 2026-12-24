import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import gsap from 'gsap';
import { createCabinTextures, STAGE_H, STAGE_W, type CabinTextures } from '../animations/painterlyTextures';
import { EmberSystem, SnowSystem } from '../systems/particleSystem';
import type { SantaExpression } from '../types/narrative';

export class CabinInteriorScene {
  public readonly container = new Container();
  private readonly textures: CabinTextures;

  private readonly world = new Container();
  private readonly flameSprite: Sprite;
  private readonly fireGlow: Sprite;
  private readonly candleFlame: Sprite;
  private readonly candleGlow: Sprite;
  private readonly treeLights: Sprite;
  private readonly windowSnow: SnowSystem;
  private readonly embers: EmberSystem;

  private readonly santaGroup = new Container();
  private readonly santaBody: Sprite;
  private readonly santaHead: Sprite;

  private elapsed = 0;
  private flameTimer = 0;
  private flameIdx = 0;
  private blinkTimer = 3.2;
  private isBlinking = false;
  private currentExpression: SantaExpression = 'warm';

  constructor() {
    this.textures = createCabinTextures();
    this.container.addChild(this.world);

    // 1. Hand-painted timber cabin interior backdrop
    const bg = new Sprite(this.textures.backdrop);

    // 2. Masked snow falling gently outside the back frosty window (x:532, y:138, w:248, h:236)
    const winMask = new Graphics();
    winMask.rect(532, 138, 248, 236).fill(0xffffff);
    const winSnowWrap = new Container();
    winSnowWrap.x = 532;
    winSnowWrap.y = 138;
    winSnowWrap.mask = winMask;
    this.windowSnow = new SnowSystem(this.createSoftDot(), 248, 236, 26, 'far');
    winSnowWrap.addChild(this.windowSnow.container);
    const winFrost = new Sprite(this.textures.windowSnowOverlay);
    winFrost.x = 532;
    winFrost.y = 138;

    // 3. Fireplace animated flames, glow, and rising embers
    this.fireGlow = new Sprite(this.textures.warmGlow);
    this.fireGlow.anchor.set(0.5);
    this.fireGlow.x = 270;
    this.fireGlow.y = 535;
    this.fireGlow.scale.set(2.4);
    this.fireGlow.alpha = 0.6;

    this.flameSprite = new Sprite(this.textures.fireplaceFlames[0]);
    this.flameSprite.anchor.set(0.5, 1);
    this.flameSprite.x = 270;
    this.flameSprite.y = 582;

    this.embers = new EmberSystem(this.textures.sparkle, 270, 540);

    // 4. Decorated Christmas tree + twinkling lights + wrapped presents
    const tree = new Sprite(this.textures.tree);
    tree.x = 1220;
    tree.y = 120;
    this.treeLights = new Sprite(this.textures.treeLights);
    this.treeLights.x = 1220;
    this.treeLights.y = 120;

    const presents = new Sprite(this.textures.presents);
    presents.x = 1196;
    presents.y = 576;

    // 5. Santa in cozy wingback armchair (center-left framing so visitor feels seated across from him)
    const chair = new Sprite(this.textures.chair);
    chair.anchor.set(0.5, 1);
    chair.x = 812;
    chair.y = 758;

    this.santaGroup.x = 812;
    this.santaGroup.y = 665;

    this.santaBody = new Sprite(this.textures.santaBody);
    this.santaBody.anchor.set(0.5, 0.85);
    this.santaBody.y = 32;

    this.santaHead = new Sprite(this.textures.santaHeads.warm);
    this.santaHead.anchor.set(0.5, 0.62);
    this.santaHead.y = -182;

    this.santaGroup.addChild(this.santaBody, this.santaHead);

    // 6. Wooden writing desk with Santa's list, quill, books & glowing candle
    const desk = new Sprite(this.textures.deskAndList);
    desk.x = 1002;
    desk.y = 432;
    desk.scale.set(0.86);

    this.candleGlow = new Sprite(this.textures.warmGlow);
    this.candleGlow.anchor.set(0.5);
    this.candleGlow.x = 1002 + 58 * 0.86;
    this.candleGlow.y = 432 + 44 * 0.86;
    this.candleGlow.scale.set(0.58);
    this.candleGlow.alpha = 0.55;

    this.candleFlame = new Sprite(this.textures.candleFlame);
    this.candleFlame.anchor.set(0.5, 0.85);
    this.candleFlame.x = 1002 + 58 * 0.86;
    this.candleFlame.y = 432 + 58 * 0.86;

    // Subtle warm paper grain overlay
    const grain = new TilingSprite({ texture: this.textures.paperGrain, width: STAGE_W, height: STAGE_H });
    grain.alpha = 0.45;

    this.world.addChild(
      bg,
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
      grain,
    );
  }

  private createSoftDot() {
    const c = document.createElement('canvas');
    c.width = 12;
    c.height = 12;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(6, 6, 1, 6, 6, 5.5);
    g.addColorStop(0, 'rgba(220,229,240,0.92)');
    g.addColorStop(1, 'rgba(220,229,240,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 12, 12);
    return this.textures.sparkle.source ? Sprite.from(c).texture : this.textures.sparkle;
  }

  public setExpression(expr: SantaExpression): void {
    if (expr === this.currentExpression) return;
    this.currentExpression = expr;
    // Gentle nodding head motion on expression shift
    gsap.killTweensOf(this.santaHead, 'rotation,y');
    this.santaHead.texture = this.textures.santaHeads[expr];
    gsap.fromTo(
      this.santaHead,
      { y: -178, rotation: expr === 'thinking' || expr === 'checking_list' ? -0.05 : 0.03 },
      { y: -182, rotation: expr === 'thinking' ? -0.04 : expr === 'checking_list' ? 0.04 : 0, duration: 0.45, ease: 'power2.out' },
    );
  }

  public pulseCameraGentle(zoom = 1.035): void {
    gsap.to(this.world.scale, { x: zoom, y: zoom, duration: 3.2, ease: 'power1.inOut' });
    gsap.to(this.world, { x: -STAGE_W * ((zoom - 1) / 2), y: -STAGE_H * ((zoom - 1) / 2) * 0.6, duration: 3.2, ease: 'power1.inOut' });
  }

  public resetCamera(): void {
    gsap.to(this.world.scale, { x: 1, y: 1, duration: 2.0, ease: 'power1.out' });
    gsap.to(this.world, { x: 0, y: 0, duration: 2.0, ease: 'power1.out' });
  }

  public update(dtSec: number, reducedMotion: boolean): void {
    this.elapsed += dtSec;
    this.windowSnow.update(dtSec, reducedMotion);
    this.embers.update(dtSec, reducedMotion);

    // Fireplace flicker cycle
    this.flameTimer += dtSec;
    const cycle = reducedMotion ? 0.34 : 0.14;
    if (this.flameTimer >= cycle) {
      this.flameTimer = 0;
      this.flameIdx = (this.flameIdx + 1) % this.textures.fireplaceFlames.length;
      this.flameSprite.texture = this.textures.fireplaceFlames[this.flameIdx];
    }

    if (!reducedMotion) {
      const firePulse = 0.54 + Math.sin(this.elapsed * 4.8) * 0.06 + Math.sin(this.elapsed * 9.3) * 0.035;
      this.fireGlow.alpha = firePulse;
      this.candleGlow.alpha = 0.48 + Math.sin(this.elapsed * 6.4) * 0.08;
      this.candleFlame.scale.set(0.95 + Math.sin(this.elapsed * 8.1) * 0.06, 0.94 + Math.cos(this.elapsed * 10.5) * 0.08);
      this.treeLights.alpha = 0.78 + Math.sin(this.elapsed * 1.9) * 0.2;

      // Santa gentle breathing
      const breath = Math.sin(this.elapsed * 1.55);
      this.santaBody.scale.set(1 + breath * 0.012, 1 - breath * 0.014);
      this.santaHead.y = -182 + breath * 2.2;
    }

    // Periodic eye blink for warm/surprised/thinking/searching/checking expressions
    if (
      this.currentExpression !== 'delighted' &&
      this.currentExpression !== 'fond'
    ) {
      this.blinkTimer -= dtSec;
      if (this.blinkTimer <= 0 && !this.isBlinking) {
        this.isBlinking = true;
        this.santaHead.texture = this.textures.santaBlink;
        window.setTimeout(() => {
          this.isBlinking = false;
          this.santaHead.texture = this.textures.santaHeads[this.currentExpression];
          this.blinkTimer = 3.4 + Math.random() * 2.8;
        }, 145);
      }
    }
  }

  public dispose(): void {
    gsap.killTweensOf(this.santaHead);
    gsap.killTweensOf(this.world);
    gsap.killTweensOf(this.world.scale);
  }
}
