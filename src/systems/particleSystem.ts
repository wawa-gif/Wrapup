import { Container, Sprite, Texture } from 'pixi.js';

interface Flake {
  sprite: Sprite;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  baseAlpha: number;
}

export class SnowSystem {
  public readonly container = new Container();
  private flakes: Flake[] = [];
  private w: number;
  private h: number;
  private wind = 18;
  private elapsed = 0;

  constructor(texture: Texture, width: number, height: number, count = 110, depthScale: 'far' | 'near' = 'near') {
    this.w = width;
    this.h = height;
    for (let i = 0; i < count; i++) {
      const s = new Sprite(texture);
      s.anchor.set(0.5);
      const size =
        depthScale === 'far'
          ? 2.2 + Math.random() * 4.5
          : 4 + Math.random() * 9;
      s.width = size;
      s.height = size;
      s.x = Math.random() * width;
      s.y = Math.random() * height;
      const baseAlpha = depthScale === 'far' ? 0.25 + Math.random() * 0.35 : 0.45 + Math.random() * 0.45;
      s.alpha = baseAlpha;
      this.container.addChild(s);
      this.flakes.push({
        sprite: s,
        speedY: (depthScale === 'far' ? 14 : 26) + Math.random() * (depthScale === 'far' ? 20 : 42),
        driftX: (Math.random() - 0.5) * 14,
        swayAmp: 8 + Math.random() * 20,
        swaySpeed: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        baseAlpha,
      });
    }
  }

  public update(dtSec: number, reducedMotion = false): void {
    const scale = reducedMotion ? 0.22 : 1;
    this.elapsed += dtSec * scale;
    const gust = Math.sin(this.elapsed * 0.28) * 12 + this.wind;
    for (const f of this.flakes) {
      f.sprite.y += f.speedY * dtSec * scale;
      f.sprite.x += (gust + f.driftX + Math.sin(this.elapsed * f.swaySpeed + f.phase) * f.swayAmp) * dtSec * scale;
      if (f.sprite.y > this.h + 18) {
        f.sprite.y = -18;
        f.sprite.x = Math.random() * (this.w + 80) - 40;
      }
      if (f.sprite.x > this.w + 30) f.sprite.x = -25;
      else if (f.sprite.x < -30) f.sprite.x = this.w + 25;
    }
  }
}

interface Puff {
  sprite: Sprite;
  age: number;
  life: number;
  vx: number;
  vy: number;
  startScale: number;
  endScale: number;
}

export class SmokeSystem {
  public readonly container = new Container();
  private puffs: Puff[] = [];
  private spawnTimer = 0;
  private texture: Texture;
  private originX: number;
  private originY: number;

  constructor(texture: Texture, originX: number, originY: number) {
    this.texture = texture;
    this.originX = originX;
    this.originY = originY;
    // Pre-warm a gentle curling trail
    for (let i = 0; i < 8; i++) {
      this.spawn(i * 0.55);
    }
  }

  private spawn(initialAge = 0): void {
    const s = new Sprite(this.texture);
    s.anchor.set(0.5);
    s.x = this.originX + (Math.random() - 0.5) * 10;
    s.y = this.originY;
    s.alpha = 0;
    this.container.addChild(s);
    const puff: Puff = {
      sprite: s,
      age: initialAge,
      life: 4.8 + Math.random() * 1.4,
      vx: 14 + Math.random() * 12,
      vy: -24 - Math.random() * 10,
      startScale: 0.24 + Math.random() * 0.08,
      endScale: 1.35 + Math.random() * 0.4,
    };
    puff.sprite.x += puff.vx * initialAge;
    puff.sprite.y += puff.vy * initialAge;
    this.puffs.push(puff);
  }

  public update(dtSec: number, reducedMotion = false): void {
    const step = reducedMotion ? dtSec * 0.3 : dtSec;
    this.spawnTimer += step;
    if (this.spawnTimer > 0.56) {
      this.spawnTimer = 0;
      this.spawn(0);
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += step;
      const t = p.age / p.life;
      if (t >= 1) {
        this.container.removeChild(p.sprite);
        p.sprite.destroy();
        this.puffs.splice(i, 1);
        continue;
      }
      p.sprite.x += (p.vx + Math.sin(p.age * 1.4) * 9) * step;
      p.sprite.y += p.vy * step;
      const scale = p.startScale + (p.endScale - p.startScale) * t;
      p.sprite.scale.set(scale);
      p.sprite.alpha = Math.sin(Math.PI * t) * 0.58;
    }
  }
}

interface Ember {
  sprite: Sprite;
  age: number;
  life: number;
  vx: number;
  vy: number;
}

export class EmberSystem {
  public readonly container = new Container();
  private embers: Ember[] = [];
  private timer = 0;
  private texture: Texture;
  private x: number;
  private y: number;

  constructor(texture: Texture, x: number, y: number) {
    this.texture = texture;
    this.x = x;
    this.y = y;
  }

  public update(dtSec: number, reducedMotion = false): void {
    const step = reducedMotion ? dtSec * 0.25 : dtSec;
    this.timer += step;
    if (this.timer > 0.32 && this.embers.length < 18) {
      this.timer = 0;
      const s = new Sprite(this.texture);
      s.anchor.set(0.5);
      s.scale.set(0.14 + Math.random() * 0.14);
      s.x = this.x + (Math.random() - 0.5) * 64;
      s.y = this.y + (Math.random() - 0.5) * 18;
      s.tint = Math.random() > 0.4 ? 0xf2b969 : 0xffe8b0;
      this.container.addChild(s);
      this.embers.push({
        sprite: s,
        age: 0,
        life: 1.8 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * 20,
        vy: -26 - Math.random() * 28,
      });
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.age += step;
      const t = e.age / e.life;
      if (t >= 1) {
        this.container.removeChild(e.sprite);
        e.sprite.destroy();
        this.embers.splice(i, 1);
        continue;
      }
      e.sprite.x += (e.vx + Math.sin(e.age * 4) * 10) * step;
      e.sprite.y += e.vy * step;
      e.sprite.alpha = Math.sin(Math.PI * t) * 0.85;
    }
  }
}
