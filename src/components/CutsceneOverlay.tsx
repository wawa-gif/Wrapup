import React, { useEffect, useRef, useState } from 'react';
import { PORTRAIT_H, PORTRAIT_W, renderSantaCutsceneCanvas } from '../animations/cutscenePortraits';
import type { SantaExpression } from '../types/narrative';

interface CutsceneOverlayProps {
  expression: SantaExpression;
  isSpeaking: boolean;
  reducedMotion: boolean;
}

/**
 * Until Then-style close-up cutscene stage:
 *   • Shallow depth-of-field blur over the live PixiJS cabin interior
 *   • Floating warm amber, emerald & winter-blue bokeh circles
 *   • Crisp pixel-art close-up Santa with breathing, natural blinking & mouth movement
 */
export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  expression,
  isSpeaking,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [blinking, setBlinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  // Periodic natural eye blink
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
      }, 2800 + Math.random() * 2600);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, [expression, reducedMotion]);

  // Subtle speaking mouth cadence synchronized with typewriter text
  useEffect(() => {
    if (!isSpeaking || reducedMotion) {
      setMouthOpen(false);
      return undefined;
    }
    const id = window.setInterval(() => {
      setMouthOpen((prev) => !prev);
    }, 135);
    return () => window.clearInterval(id);
  }, [isSpeaking, reducedMotion]);

  // Redraw crisp pixel portrait whenever expression, blink, or speaking changes
  useEffect(() => {
    if (!canvasRef.current) return;
    renderSantaCutsceneCanvas(canvasRef.current, expression, {
      blinking,
      speaking: isSpeaking && mouthOpen,
    });
  }, [expression, blinking, isSpeaking, mouthOpen]);

  return (
    <div className="cutscene-stage" aria-hidden="true">
      {/* Shallow depth-of-field bokeh backdrop over live cabin */}
      <div className="cutscene-dof-backdrop" />

      {/* Soft cinematic out-of-focus holiday lights (matching reference bokeh feel) */}
      <span className="cutscene-bokeh amber" style={{ left: '8%', top: '26%', width: 92, height: 92, animationDelay: '0s' }} />
      <span className="cutscene-bokeh amber" style={{ left: '16%', top: '58%', width: 64, height: 64, animationDelay: '1.2s' }} />
      <span className="cutscene-bokeh blue" style={{ left: '46%', top: '22%', width: 78, height: 78, animationDelay: '0.6s' }} />
      <span className="cutscene-bokeh green" style={{ right: '14%', top: '34%', width: 58, height: 58, animationDelay: '1.8s' }} />
      <span className="cutscene-bokeh green" style={{ right: '20%', top: '52%', width: 34, height: 34, animationDelay: '0.9s' }} />
      <span className="cutscene-bokeh amber" style={{ right: '8%', top: '62%', width: 86, height: 86, animationDelay: '2.1s' }} />

      {/* Close-up pixel-art Santa portrait */}
      <div className={`cutscene-portrait-wrap ${reducedMotion ? 'still' : ''}`}>
        <canvas
          ref={canvasRef}
          width={PORTRAIT_W}
          height={PORTRAIT_H}
          className="cutscene-portrait-canvas"
        />
      </div>
    </div>
  );
};
