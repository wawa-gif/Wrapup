import React, { useCallback, useEffect } from 'react';
import { useTypewriter } from '../hooks/useTypewriter';
import type { DialogueLine, TextSpeed } from '../types/narrative';

interface DialogueBoxProps {
  line: DialogueLine;
  textSpeed: TextSpeed;
  placement?: 'cutscene' | 'cutscene-right' | 'outdoor-door';
  onBlip?: () => void;
  onTypingChange?: (isTyping: boolean) => void;
  onAdvance: () => void;
  interactive?: boolean;
  showContinueHint?: boolean;
}

/**
 * Until Then-style floating pitch-black speech bubble with crisp pure-white
 * uppercase condensed dialogue text and bottom-right white triangle cue.
 */
export const DialogueBox: React.FC<DialogueBoxProps> = ({
  line,
  textSpeed,
  placement = 'cutscene',
  onBlip,
  onTypingChange,
  onAdvance,
  interactive = true,
  showContinueHint = true,
}) => {
  const { displayed, isDone, completeImmediately } = useTypewriter(line.text, textSpeed, onBlip);

  useEffect(() => {
    onTypingChange?.(!isDone);
    return () => onTypingChange?.(false);
  }, [isDone, onTypingChange]);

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

  const isMuffled = line.variant === 'muffled';

  return (
    <>
      {interactive && (
        <div
          className="dialogue-tap-catch"
          aria-hidden="true"
          onClick={handleAction}
        />
      )}
      <div className={`speech-bubble-anchor ${placement}`}>
        <div
          className={`speech-bubble ${isMuffled ? 'muffled' : ''} ${placement}`}
          role={interactive ? 'button' : 'status'}
          tabIndex={interactive ? 0 : undefined}
          aria-live="polite"
          onClick={handleAction}
        >
          {(isMuffled || line.speaker !== 'Santa') && (
            <div className="speech-bubble-speaker">{line.speaker}</div>
          )}
          <p className={`speech-bubble-text ${isMuffled ? 'muffled' : ''}`}>{displayed}</p>
          {interactive && showContinueHint && isDone && (
            <span className="speech-bubble-next" aria-hidden="true" />
          )}
        </div>
        {interactive && showContinueHint && isDone && (
          <span className="speech-bubble-tap-hint" aria-hidden="true">
            Tap anywhere
          </span>
        )}
      </div>
    </>
  );
};
