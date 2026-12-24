import React, { useEffect, useRef, useState } from 'react';
import type { SantaExpression } from '../types/narrative';
import {
  drawP1Layer,
  drawP2Layer,
  drawP3Layer,
  drawP4Layer,
  drawP5BgAndFx,
  drawP5SantaPortrait,
  drawP6Layer,
} from './pixelCutscenePanels';

/**
 * Multi-layered crisp pixel-art comic cutscene panels matching Santa Claus's
 * exact design from `cutscenePortraits.ts`. Every animated part sits on its
 * own `<canvas data-layer="...">` so GSAP timelines move doors, arms, heads,
 * pupils, eyelids, eyebrows, scarves, flames, and light blooms independently.
 */

const PixelLayerCanvas: React.FC<{
  layerName: string;
  draw: (canvas: HTMLCanvasElement) => void;
  origin?: string;
  initialOpacity?: number;
}> = ({ layerName, draw, origin, initialOpacity }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) draw(ref.current);
  }, [draw]);
  return (
    <canvas
      ref={ref}
      className="comic-pixel-layer"
      data-layer={layerName}
      style={{
        transformOrigin: origin,
        opacity: initialOpacity,
      }}
    />
  );
};

/* PANEL 01 — The Door (144 × 224) */
export const Panel01DoorHand: React.FC = () => (
  <div className="comic-pixel-stack" aria-label="Player reaching toward Santa's wooden cabin door">
    <PixelLayerCanvas layerName="bg" draw={(c) => drawP1Layer('bg', c)} />
    <PixelLayerCanvas layerName="doorLeaf" origin="6% 50%" draw={(c) => drawP1Layer('doorLeaf', c)} />
    <PixelLayerCanvas layerName="warmLight" initialOpacity={0.35} draw={(c) => drawP1Layer('warmLight', c)} />
    <PixelLayerCanvas layerName="arm" origin="0% 78%" draw={(c) => drawP1Layer('arm', c)} />
    <PixelLayerCanvas layerName="snow" draw={(c) => drawP1Layer('snow', c)} />
  </div>
);

/* PANEL 02 — Peeking Inside (200 × 168) */
export const Panel02PeekingFace: React.FC = () => (
  <div className="comic-pixel-stack" aria-label="Player peeking cautiously inside Santa's cabin">
    <PixelLayerCanvas layerName="bg" draw={(c) => drawP2Layer('bg', c)} />
    <PixelLayerCanvas layerName="torso" draw={(c) => drawP2Layer('torso', c)} />
    <PixelLayerCanvas layerName="scarf" origin="50% 78%" draw={(c) => drawP2Layer('scarf', c)} />
    <PixelLayerCanvas layerName="head" origin="52% 66%" draw={(c) => drawP2Layer('head', c)} />
    <PixelLayerCanvas layerName="pupils" draw={(c) => drawP2Layer('pupils', c)} />
    <PixelLayerCanvas layerName="eyelids" initialOpacity={0} draw={(c) => drawP2Layer('eyelids', c)} />
    <PixelLayerCanvas layerName="warmLight" initialOpacity={0.22} draw={(c) => drawP2Layer('warmLight', c)} />
    <PixelLayerCanvas layerName="doorframeFg" draw={(c) => drawP2Layer('doorframeFg', c)} />
  </div>
);

/* PANEL 03 — Over-the-Shoulder Cabin Reveal (288 × 144) */
export const Panel03CabinPerspective: React.FC = () => (
  <div className="comic-pixel-stack" aria-label="Over-the-shoulder view inside Santa's glowing cabin">
    <PixelLayerCanvas layerName="bg" draw={(c) => drawP3Layer('bg', c)} />
    <PixelLayerCanvas layerName="fireFlames" origin="23% 68%" draw={(c) => drawP3Layer('fireFlames', c)} />
    <PixelLayerCanvas layerName="doorframeFg" draw={(c) => drawP3Layer('doorframeFg', c)} />
  </div>
);

/* PANEL 04 — The Realization Eye Strip (224 × 76) */
export const Panel04EyesRealization: React.FC = () => (
  <div className="comic-pixel-stack" aria-label="Close-up of player's eyes widening with wonder">
    <PixelLayerCanvas layerName="base" draw={(c) => drawP4Layer('base', c)} />
    <PixelLayerCanvas layerName="eyebrows" draw={(c) => drawP4Layer('eyebrows', c)} />
    <PixelLayerCanvas layerName="eyelids" initialOpacity={0.55} draw={(c) => drawP4Layer('eyelids', c)} />
    <PixelLayerCanvas layerName="eyeReflections" origin="50% 60%" draw={(c) => drawP4Layer('eyeReflections', c)} />
  </div>
);

/* PANEL 05 — Santa Notices (320 × 180) — directly composites Santa portrait! */
export const Panel05SantaNotices: React.FC<{
  expression?: SantaExpression;
  isSpeaking?: boolean;
  reducedMotion?: boolean;
}> = ({ expression = 'surprised', isSpeaking = false, reducedMotion = false }) => {
  const santaRef = useRef<HTMLCanvasElement | null>(null);
  const [blinking, setBlinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  useEffect(() => {
    if (reducedMotion || expression === 'delighted' || expression === 'fond') {
      setBlinking(false);
      return undefined;
    }
    let timer: number;
    const loop = () => {
      timer = window.setTimeout(() => {
        setBlinking(true);
        timer = window.setTimeout(() => {
          setBlinking(false);
          loop();
        }, 145);
      }, 2700 + Math.random() * 2400);
    };
    loop();
    return () => window.clearTimeout(timer);
  }, [expression, reducedMotion]);

  useEffect(() => {
    if (!isSpeaking || reducedMotion) {
      setMouthOpen(false);
      return undefined;
    }
    const id = window.setInterval(() => setMouthOpen((p) => !p), 130);
    return () => window.clearInterval(id);
  }, [isSpeaking, reducedMotion]);

  useEffect(() => {
    if (santaRef.current) {
      drawP5SantaPortrait(expression, blinking, isSpeaking && mouthOpen, santaRef.current);
    }
  }, [expression, blinking, isSpeaking, mouthOpen]);

  return (
    <div className="comic-pixel-stack" aria-label="Santa notices the traveler by the doorway">
      <PixelLayerCanvas layerName="bg" draw={(c) => drawP5BgAndFx('bg', c)} />
      <PixelLayerCanvas layerName="fireFlames" origin="16% 84%" draw={(c) => drawP5BgAndFx('fireFlames', c)} />
      <canvas ref={santaRef} className="comic-pixel-layer" data-layer="head" style={{ transformOrigin: '52% 82%' }} />
      <PixelLayerCanvas layerName="listScroll" origin="28% 82%" draw={(c) => drawP5BgAndFx('listScroll', c)} />
      <PixelLayerCanvas layerName="arm" origin="70% 80%" draw={(c) => drawP5BgAndFx('arm', c)} />
    </div>
  );
};

/* PANEL 06 — The Invitation Wide Two-Shot (320 × 180) */
export const Panel06TheInvitation: React.FC = () => (
  <div className="comic-pixel-stack" aria-label="Santa invites the traveler inside the warm cabin">
    <PixelLayerCanvas layerName="bg" draw={(c) => drawP6Layer('bg', c)} />
    <PixelLayerCanvas layerName="santaArm" origin="64% 62%" draw={(c) => drawP6Layer('santaArm', c)} />
    <PixelLayerCanvas layerName="playerGroup" draw={(c) => drawP6Layer('playerGroup', c)} />
  </div>
);
