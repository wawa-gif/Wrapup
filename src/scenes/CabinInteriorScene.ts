import { Container, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { createPixelCabinTextures, PIXEL_H, PIXEL_W, type PixelCabinTextures } from '../animations/pixelArtTextures';
import { EmberSystem, SnowSystem } from '../systems/particleSystem';
import type { SantaExpression } from '../types/narrative';

export class CabinInteriorScene {
  public readonly container = new Container();
  private readonly textures: PixelCabinTextures;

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
    this.textures = createPixelCabinTextures();
    this.container.addChild(this.world);

    const bg = new Sprite(this.textures.backdrop);

    // Falling pixel snow masked outside the frosty cabin window (160, 42, 74×70)
    const winMask = new Graphics();
    winMask.rect(160, 42, 74, 70).fill(0xffffff);
    const winSnowWrap = new Container();
    winSnowWrap.x = 160;
    winSnowWrap.y = 42;
    winSnowWrap.mask = winMask;
    this.windowSnow = new SnowSystem(this.textures.snowDot, 74, 70, 18, 'far');
    winSnowWrap.addChild(this.windowSnow.container);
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
    );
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

  public pulseCameraGentle(zoom = 1.035): void {
    gsap.to(this.world.scale, { x: zoom, y: zoom, duration: 3.0, ease: 'power1.inOut' });
    gsap.to(this.world, { x: -PIXEL_W * ((zoom - 1) / 2), y: -PIXEL_H * ((zoom - 1) / 2) * 0.6, duration: 3.0, ease: 'power1.inOut' });
  }

  public resetCamera(): void {
    gsap.to(this.world.scale, { x: 1, y: 1, duration: 1.8, ease: 'power1.out' });
    gsap.to(this.world, { x: 0, y: 0, duration: 1.8, ease: 'power1.out' });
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

    if (!reducedMotion) {
      this.fireGlow.alpha = 0.56 + Math.sin(this.elapsed * 4.8) * 0.06 + Math.sin(this.elapsed * 9.3) * 0.03;
      this.candleGlow.alpha = 0.5 + Math.sin(this.elapsed * 6.4) * 0.08;
      this.treeLights.alpha = 0.72 + Math.sin(this.elapsed * 2.0) * 0.25;
      const breath = Math.sin(this.elapsed * 1.55);
      this.santaBody.scale.set(1 + breath * 0.014, 1 - breath * 0.016);
      this.santaHead.y = -54 + breath * 0.8;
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

  public dispose(): void {
    gsap.killTweensOf(this.santaHead);
    gsap.killTweensOf(this.world);
    gsap.killTweensOf(this.world.scale);
  }
}
