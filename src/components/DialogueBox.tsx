import React, { useCallback, useEffect } from 'react';
import { useTypewriter } from '../hooks/useTypewriter';
import type { DialogueLine, TextSpeed } from '../types/narrative';

interface DialogueBoxProps {
  line: DialogueLine;
  textSpeed: TextSpeed;
  onBlip?: () => void;
  onAdvance: () => void;
  interactive?: boolean;
  showContinueHint?: boolean;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  line,
  textSpeed,
  onBlip,
  onAdvance,
  interactive = true,
  showContinueHint = true,
}) => {
  const { displayed, isDone, completeImmediately } = useTypewriter(line.text, textSpeed, onBlip);

  const handleAction = useCallback(() => {
    if (!interactive) return;
    if (!isDone) {
      completeImmediately();
    } else {
      onAdvance();
    }
  }, [interactive, isDone, completeImmediately, onAdvance]);

  useEffect(() => {
    if (!interactive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [interactive, handleAction]);

  return (
    <div className="dialogue-anchor">
      <div
        className={`parchment-surface dialogue-box ${line.variant === 'muffled' ? 'muffled' : ''}`}
        role={interactive ? 'button' : 'status'}
        tabIndex={interactive ? 0 : undefined}
        aria-live="polite"
        onClick={handleAction}
      >
        <div className="dialogue-speaker">{line.speaker}</div>
        <p className={`dialogue-text ${line.variant === 'muffled' ? 'muffled' : ''}`}>{displayed}</p>
        {interactive && showContinueHint && isDone && (
          <span className="dialogue-continue-hint" aria-hidden="true">
            continue ✦
          </span>
        )}
      </div>
    </div>
  );
};
