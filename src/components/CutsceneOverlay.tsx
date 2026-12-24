import React, { useEffect, useRef, useState } from 'react';
import { PORTRAIT_H, PORTRAIT_W, renderSantaCutsceneCanvas } from '../animations/cutscenePortraits';
import type { CabinCameraShot } from '../scenes/CabinInteriorScene';
import type { SantaExpression } from '../types/narrative';

interface CutsceneOverlayProps {
  expression: SantaExpression;
  shot?: CabinCameraShot;
  isSpeaking: boolean;
  reducedMotion: boolean;
}

/**
 * 4-Plane 2.5D Cutscene Stage inspired by Until Then:
 *   Plane 1: Blurred live cabin DOF backdrop + diagonal firelight shafts + bokeh orbs
 *   Plane 2: Razor-sharp 224×196 pixel-art Santa portrait (blinks, breathes, speaks)
 *   Plane 3: Floating warm firelit dust motes passing gently across the lens
 *   Plane 4: Softly blurred foreground lens-occlusion props + vertical edge vignette
 * Includes subtle pointer parallax across depth planes (disabled if reducedMotion).
 */
export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  expression,
  shot = 'closeup',
  isSpeaking,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [blinking, setBlinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Subtle 2.5D pointer parallax across depth planes
  useEffect(() => {
    if (reducedMotion) {
      setParallax({ x: 0, y: 0 });
      return undefined;
    }
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  // Natural blinking
  useEffect(() => {
    if (reducedMotion || expression === 'delighted' || expression === 'fond') {
      setBlinking(false);
      return undefined;
    }
    let timeoutId: number;
    const scheduleBlink = () => {
      timeoutId = window.setTimeout(() => {
        setBlinking(true);
        timeoutId = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 145);
      }, 2700 + Math.random() * 2600);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, [expression, reducedMotion]);

  // Speaking lip-sync pulse
  useEffect(() => {
    if (!isSpeaking || reducedMotion) {
      setMouthOpen(false);
      return undefined;
    }
    const id = window.setInterval(() => setMouthOpen((prev) => !prev), 130);
    return () => window.clearInterval(id);
  }, [isSpeaking, reducedMotion]);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderSantaCutsceneCanvas(canvasRef.current, expression, {
      blinking,
      speaking: isSpeaking && mouthOpen,
    });
  }, [expression, blinking, isSpeaking, mouthOpen]);

  const bgShift = `translate(${parallax.x * -6}px, ${parallax.y * -4}px)`;
  const subjectShift = `translate(${parallax.x * 5}px, ${parallax.y * 3}px)`;
  const fgShift = `translate(${parallax.x * 13}px, ${parallax.y * 6}px)`;

  return (
    <div className={`cutscene-stage shot-${shot}`} aria-hidden="true">
      {/* Plane 1: Shallow DOF blur + diagonal hearth light rays + bokeh circles */}
      <div className="cutscene-dof-backdrop" style={{ transform: bgShift }}>
        <div className="cutscene-light-shaft" />
        <div className="cutscene-light-shaft cool" />
        <span className="cutscene-bokeh amber" style={{ left: '6%', top: '24%', width: 96, height: 96, animationDelay: '0s' }} />
        <span className="cutscene-bokeh amber" style={{ left: '16%', top: '58%', width: 68, height: 68, animationDelay: '1.2s' }} />
        <span className="cutscene-bokeh blue" style={{ left: '44%', top: '18%', width: 84, height: 84, animationDelay: '0.6s' }} />
        <span className="cutscene-bokeh green" style={{ right: '14%', top: '32%', width: 62, height: 62, animationDelay: '1.8s' }} />
        <span className="cutscene-bokeh green" style={{ right: '20%', top: '50%', width: 38, height: 38, animationDelay: '0.9s' }} />
        <span className="cutscene-bokeh amber" style={{ right: '8%', top: '60%', width: 92, height: 92, animationDelay: '2.1s' }} />
      </div>

      {/* Plane 2: Razor-sharp pixel-art Santa portrait */}
      <div className="cutscene-subject-plane" style={{ transform: subjectShift }}>
        <div className={`cutscene-portrait-wrap ${reducedMotion ? 'still' : ''} expr-${expression}`}>
          <canvas
            ref={canvasRef}
            width={PORTRAIT_W}
            height={PORTRAIT_H}
            className="cutscene-portrait-canvas"
          />
        </div>
      </div>

      {/* Plane 3: Soft firelit dust motes drifting in front of Santa */}
      {!reducedMotion && (
        <div className="cutscene-motes-plane" style={{ transform: fgShift }}>
          <span className="cutscene-mote" style={{ left: '18%', top: '34%', animationDelay: '0s' }} />
          <span className="cutscene-mote" style={{ left: '36%', top: '22%', animationDelay: '1.4s' }} />
          <span className="cutscene-mote" style={{ left: '54%', top: '62%', animationDelay: '2.1s' }} />
          <span className="cutscene-mote" style={{ left: '72%', top: '42%', animationDelay: '0.7s' }} />
          <span className="cutscene-mote" style={{ left: '84%', top: '68%', animationDelay: '3.2s' }} />
        </div>
      )}

      {/* Plane 4: Softly blurred foreground lens-occlusion props + vertical cinematic gradient */}
      <div className="cutscene-fg-plane" style={{ transform: fgShift }}>
        <div className="cutscene-fg-cocoa" />
        <div className="cutscene-fg-pine" />
      </div>
      <div className="cutscene-vertical-gradient" />
    </div>
  );
};
