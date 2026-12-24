import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Panel01DoorHand,
  Panel02PeekingFace,
  Panel03CabinPerspective,
  Panel04EyesRealization,
  Panel05SantaNotices,
  Panel06TheInvitation,
} from '../animations/cutsceneIllustrations';
import { CUTSCENE_INVITATION_LINES, CUTSCENE_SANTA_NOTICES_LINES } from '../systems/narrativeMachine';
import type { SfxName } from '../systems/audioManager';
import type { NarrativeState, TextSpeed } from '../types/narrative';
import { DialogueBox } from './DialogueBox';

interface CabinEntranceCutsceneProps {
  reducedMotion: boolean;
  textSpeed: TextSpeed;
  onStageChange: (stage: NarrativeState) => void;
  onSfx: (name: SfxName) => void;
  onAudioCrossfadeToCabin: () => void;
  onAudioDuck: (ratio: number, fadeMs: number) => void;
  onComplete: () => void;
  onSkip: () => void;
}

type CutsceneBeat = 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'exiting';

/**
 * Reusable GSAP comic-panel cutscene engine for Entering Santa's Cabin:
 *   Panel 01 (narrow vertical) → hand reaches, door creaks ajar, golden light escapes
 *   Panel 02 (tilted close-up) → player peeks around doorframe, blinks, scarf sways
 *   Panel 03 (wide horizontal) → over-the-shoulder reveal of glowing cabin & Santa reading
 *   Panel 04 (eye strip pop-in) → eyes widen, warm reflections, whisper "Is that...?"
 *   Panel 05 (fullscreen Santa) → pauses, lifts head, smiles, invites via DialogueBox
 *   Panel 06 (wide two-shot)    → Santa gestures inside, player steps forward into pixel cabin
 */
export const CabinEntranceCutscene: React.FC<CabinEntranceCutsceneProps> = ({
  reducedMotion,
  textSpeed,
  onStageChange,
  onSfx,
  onAudioCrossfadeToCabin,
  onAudioDuck,
  onComplete,
  onSkip,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const p1Ref = useRef<HTMLDivElement | null>(null);
  const p2Ref = useRef<HTMLDivElement | null>(null);
  const p3Ref = useRef<HTMLDivElement | null>(null);
  const p4Ref = useRef<HTMLDivElement | null>(null);
  const p5Ref = useRef<HTMLDivElement | null>(null);
  const p6Ref = useRef<HTMLDivElement | null>(null);
  const thoughtRef = useRef<HTMLDivElement | null>(null);
  const mainTlRef = useRef<gsap.core.Timeline | null>(null);
  const ambientTlRef = useRef<gsap.core.Timeline | null>(null);
  const finishedRef = useRef(false);

  const [beat, setBeat] = useState<CutsceneBeat>('p1');
  const [lineIdx, setLineIdx] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [p5Speaking, setP5Speaking] = useState(false);

  // Subtle 2.5D pointer parallax
  useEffect(() => {
    if (reducedMotion) return undefined;
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  // Helper to query SVG layer nodes inside a panel ref
  const layer = (ref: React.RefObject<HTMLDivElement>, name: string) =>
    ref.current?.querySelector(`[data-layer="${name}"]`) ?? null;

  // Main choreographed GSAP storyboard (~14s auto-flow before interactive dialogue)
  useEffect(() => {
    const dur = reducedMotion ? 0.52 : 1.0;

    // Gentle continuous ambient life on flames & swaying snow/scarf
    const ambient = gsap.timeline({ repeat: -1, yoyo: true });
    const flames3 = layer(p3Ref, 'fireFlames');
    const flames5 = layer(p5Ref, 'fireFlames');
    const scarf2 = layer(p2Ref, 'scarf');
    const snow1 = layer(p1Ref, 'snow');
    if (flames3) ambient.to(flames3, { scaleY: 1.08, scaleX: 0.96, duration: 0.55, ease: 'sine.inOut' }, 0);
    if (flames5) ambient.to(flames5, { scaleY: 1.1, scaleX: 0.95, duration: 0.48, ease: 'sine.inOut' }, 0);
    if (scarf2 && !reducedMotion) ambient.to(scarf2, { rotation: 2.2, x: 3, duration: 1.8, ease: 'sine.inOut' }, 0);
    if (snow1 && !reducedMotion) ambient.to(snow1, { y: 18, x: -6, duration: 2.2, ease: 'none' }, 0);
    ambientTlRef.current = ambient;

    const tl = gsap.timeline();

    // --- PANEL 01: The Door (DOOR_OPENING) ---
    tl.call(() => {
      setBeat('p1');
      onStageChange('DOOR_OPENING');
    })
      .fromTo(
        p1Ref.current,
        { x: -120, y: 40, opacity: 0, rotation: -4 },
        { x: 0, y: 0, opacity: 1, rotation: -1.8, duration: 0.72 * dur, ease: 'power3.out' },
      )
      .fromTo(
        layer(p1Ref, 'arm'),
        { x: -46, y: 24 },
        { x: 12, y: -4, duration: 1.15 * dur, ease: 'power2.out' },
        '-=0.2',
      )
      .call(() => onSfx('door_open'))
      .to(layer(p1Ref, 'doorLeaf'), { scaleX: 0.78, duration: 1.1 * dur, ease: 'power2.inOut' }, 'p1Open')
      .to(layer(p1Ref, 'warmLight'), { opacity: 0.85, duration: 1.1 * dur, ease: 'power2.out' }, 'p1Open')
      .to({}, { duration: 0.45 * dur });

    // --- PANEL 02: Peeking Inside (PEEKING_INSIDE) ---
    tl.call(() => {
      setBeat('p2');
      onStageChange('PEEKING_INSIDE');
    })
      .to(p1Ref.current, { x: -40, opacity: 0.45, scale: 0.94, duration: 0.6 * dur, ease: 'power2.inOut' }, 'p2In')
      .fromTo(
        p2Ref.current,
        { x: 140, y: 30, opacity: 0, rotation: 3.5 },
        { x: 0, y: 0, opacity: 1, rotation: 1.4, duration: 0.72 * dur, ease: 'power3.out' },
        'p2In',
      )
      .fromTo(
        layer(p2Ref, 'head'),
        { x: -18, rotation: -5 },
        { x: 12, rotation: 2.5, duration: 1.15 * dur, ease: 'power2.out' },
        'p2In+=0.2',
      )
      .to(layer(p2Ref, 'pupils'), { x: 4, y: -1, duration: 0.65 * dur, ease: 'sine.inOut' })
      // Quick natural blink
      .to(layer(p2Ref, 'eyelids'), { opacity: 1, duration: 0.08 })
      .to(layer(p2Ref, 'eyelids'), { opacity: 0, duration: 0.1 })
      .to(layer(p2Ref, 'pupils'), { x: -2, y: 1, duration: 0.55 * dur, ease: 'sine.inOut' })
      .to(layer(p2Ref, 'warmLight'), { opacity: 0.78, duration: 1.1 * dur, ease: 'power2.out' }, 'p2In+=0.35')
      .to({}, { duration: 0.55 * dur });

    // --- PANEL 03: The Player's Perspective (SANTA_REVEAL) ---
    tl.call(() => {
      setBeat('p3');
      onStageChange('SANTA_REVEAL');
      onAudioCrossfadeToCabin();
      onSfx('paper_rustle');
    })
      .to([p1Ref.current, p2Ref.current], { opacity: 0, scale: 0.9, duration: 0.55 * dur, ease: 'power2.in' }, 'p3In')
      .fromTo(
        p3Ref.current,
        { scale: 0.88, opacity: 0, y: 24 },
        { scale: 1, opacity: 1, y: 0, duration: 0.85 * dur, ease: 'power3.out' },
        'p3In+=0.1',
      )
      .fromTo(
        layer(p3Ref, 'doorframeFg'),
        { x: -16 },
        { x: 6, duration: 2.4 * dur, ease: 'power1.inOut' },
        'p3In+=0.1',
      )
      .to({}, { duration: 1.2 * dur });

    // --- PANEL 04: The Realization (eye strip pops over lower-right of Panel 03) ---
    tl.call(() => {
      setBeat('p4');
      onAudioDuck(0.28, 350);
      onSfx('magic_chime');
    })
      .fromTo(
        p4Ref.current,
        { y: 64, opacity: 0, scale: 0.92, rotation: -3 },
        { y: 0, opacity: 1, scale: 1, rotation: -1.6, duration: 0.55 * dur, ease: 'back.out(1.4)' },
      )
      .to(layer(p4Ref, 'eyebrows'), { y: -8, duration: 0.48 * dur, ease: 'power2.out' }, 'realize')
      .to(layer(p4Ref, 'eyelids'), { opacity: 0.12, y: -6, duration: 0.48 * dur, ease: 'power2.out' }, 'realize')
      .fromTo(
        layer(p4Ref, 'eyeReflections'),
        { scale: 0.8 },
        { scale: 1.22, duration: 0.65 * dur, ease: 'power2.out' },
        'realize',
      )
      .fromTo(thoughtRef.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6 * dur, ease: 'power2.out' }, 'realize+=0.2')
      .to({}, { duration: 1.65 * dur });

    // --- PANEL 05: Santa Notices (SANTA_NOTICES_PLAYER — interactive dialogue) ---
    tl.call(() => {
      setBeat('p5');
      setLineIdx(0);
      onStageChange('SANTA_NOTICES_PLAYER');
      onAudioDuck(1, 700);
    })
      .to([p3Ref.current, p4Ref.current, thoughtRef.current], { opacity: 0, duration: 0.55 * dur, ease: 'power2.in' }, 'p5In')
      .fromTo(
        p5Ref.current,
        { opacity: 0, scale: 1.05 },
        { opacity: 1, scale: 1, duration: 0.85 * dur, ease: 'power3.out' },
        'p5In+=0.08',
      )
      .fromTo(
        layer(p5Ref, 'head'),
        { y: 12, rotation: 5 },
        { y: 0, rotation: 0, duration: 0.9 * dur, ease: 'power2.out' },
        'p5In+=0.35',
      )
      .fromTo(
        layer(p5Ref, 'listScroll'),
        { y: -14 },
        { y: 18, duration: 0.75 * dur, ease: 'power2.inOut' },
        'p5In+=0.4',
      )
      .fromTo(
        layer(p5Ref, 'arm'),
        { rotation: 18 },
        { rotation: 0, duration: 0.85 * dur, ease: 'power2.out' },
        'p5In+=0.6',
      );

    mainTlRef.current = tl;

    return () => {
      tl.kill();
      ambient.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  const handleExitIntoCabin = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setBeat('exiting');
    onSfx('floor_creak');

    const dur = reducedMotion ? 0.4 : 1.05;
    const exitTl = gsap.timeline({
      onComplete: () => onComplete(),
    });
    exitTl
      .to(layer(p6Ref, 'playerGroup'), { x: 118, y: 12, duration: dur, ease: 'power2.inOut' }, 0)
      .to(rootRef.current, { opacity: 0, duration: 0.65 * dur, ease: 'power2.inOut' }, dur * 0.55);
  }, [onComplete, onSfx, reducedMotion]);

  const handleAdvanceDialogue = useCallback(() => {
    if (beat === 'p5') {
      if (lineIdx < CUTSCENE_SANTA_NOTICES_LINES.length - 1) {
        setLineIdx((i) => i + 1);
      } else {
        // Transition seamlessly to Panel 06 wide two-shot invitation
        setBeat('p6');
        setLineIdx(0);
        onStageChange('PLAYER_INVITED_INSIDE');
        const dur = reducedMotion ? 0.35 : 0.72;
        gsap.to(p5Ref.current, { opacity: 0, duration: 0.45 * dur, ease: 'power2.in' });
        gsap.fromTo(
          p6Ref.current,
          { opacity: 0, scale: 1.03 },
          { opacity: 1, scale: 1, duration: dur, ease: 'power3.out' },
        );
        gsap.fromTo(
          layer(p6Ref, 'santaArm'),
          { rotation: 14 },
          { rotation: 0, duration: 0.75 * dur, ease: 'power2.out', delay: 0.2 },
        );
      }
      return;
    }

    if (beat === 'p6') {
      if (lineIdx < CUTSCENE_INVITATION_LINES.length - 1) {
        setLineIdx((i) => i + 1);
      } else {
        handleExitIntoCabin();
      }
    }
  }, [beat, lineIdx, onStageChange, reducedMotion, handleExitIntoCabin]);

  const handleSkipClick = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    mainTlRef.current?.kill();
    ambientTlRef.current?.kill();
    onSkip();
  };

  const activeLine =
    beat === 'p5'
      ? CUTSCENE_SANTA_NOTICES_LINES[lineIdx]
      : beat === 'p6'
        ? CUTSCENE_INVITATION_LINES[lineIdx]
        : null;

  const pTilt = (mult: number) => ({
    transform: `translate(${parallax.x * mult}px, ${parallax.y * mult * 0.65}px)`,
  });

  return (
    <div ref={rootRef} className="comic-cutscene-root" role="region" aria-label="Entering Santa's Cabin Cutscene">
      {/* Dramatic cold-to-warm atmospheric backdrop */}
      <div className={`comic-backdrop ${beat === 'p3' || beat === 'p4' || beat === 'p5' || beat === 'p6' ? 'warm' : ''}`} />

      {/* Panel 01 — Narrow vertical hand reaching for wooden door */}
      <div ref={p1Ref} className="comic-panel panel-01" style={pTilt(-5)}>
        <Panel01DoorHand />
      </div>

      {/* Panel 02 — Medium close-up player peeking around doorframe */}
      <div ref={p2Ref} className="comic-panel panel-02" style={pTilt(6)}>
        <Panel02PeekingFace />
      </div>

      {/* Panel 03 — Wide horizontal over-the-shoulder reveal inside cabin */}
      <div ref={p3Ref} className="comic-panel panel-03" style={pTilt(-3)}>
        <Panel03CabinPerspective />
      </div>

      {/* Panel 04 — Intimate eye close-up strip popping over lower-right of Panel 03 */}
      <div ref={p4Ref} className="comic-panel panel-04" style={pTilt(10)}>
        <Panel04EyesRealization />
      </div>
      <div ref={thoughtRef} className="comic-thought" aria-hidden="true">
        &ldquo;Is that...?&rdquo;
      </div>

      {/* Panel 05 — Fullscreen living illustration: Santa notices the visitor */}
      <div ref={p5Ref} className="comic-panel-full panel-05" style={pTilt(-2)}>
        <Panel05SantaNotices
          expression={beat === 'p5' ? activeLine?.expression ?? 'surprised' : 'checking_list'}
          isSpeaking={beat === 'p5' && p5Speaking}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Panel 06 — Wider two-shot: Santa invites the traveler inside */}
      <div ref={p6Ref} className="comic-panel-full panel-06" style={pTilt(-2)}>
        <Panel06TheInvitation />
      </div>

      {/* Floating pitch-black Until Then speech bubble for Panels 05 & 06 */}
      {activeLine && (beat === 'p5' || beat === 'p6') && (
        <DialogueBox
          line={activeLine}
          textSpeed={textSpeed}
          placement={beat === 'p6' ? 'cutscene-right' : 'cutscene'}
          onBlip={() => onSfx('dialogue_blip')}
          onTypingChange={setP5Speaking}
          onAdvance={handleAdvanceDialogue}
        />
      )}

      <button type="button" className="skip-cue comic-skip" onClick={handleSkipClick}>
        Skip cutscene →
      </button>
    </div>
  );
};
