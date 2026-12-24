import gsap from 'gsap';
import type { Container, Graphics } from 'pixi.js';

export function fadeToColor(
  overlay: Graphics,
  toAlpha: number,
  duration = 0.95,
  ease = 'power2.inOut',
): Promise<void> {
  return new Promise((resolve) => {
    gsap.killTweensOf(overlay);
    gsap.to(overlay, {
      alpha: toAlpha,
      duration,
      ease,
      onComplete: resolve,
    });
  });
}

export function crossfadeScenes(
  from: Container,
  to: Container,
  overlay: Graphics,
  duration = 1.0,
): Promise<void> {
  return new Promise((resolve) => {
    to.visible = true;
    to.alpha = 0;
    const tl = gsap.timeline({
      onComplete: () => {
        from.visible = false;
        resolve();
      },
    });
    tl.to(overlay, { alpha: 0.92, duration: duration * 0.48, ease: 'power2.in' })
      .call(() => {
        from.alpha = 0;
        to.alpha = 1;
      })
      .to(overlay, { alpha: 0, duration: duration * 0.62, ease: 'power2.out' });
  });
}
