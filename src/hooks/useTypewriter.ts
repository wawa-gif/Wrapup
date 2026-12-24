import { useCallback, useEffect, useRef, useState } from 'react';
import { TEXT_SPEED_MS, type TextSpeed } from '../types/narrative';

export function useTypewriter(
  fullText: string,
  textSpeed: TextSpeed,
  onTick?: () => void,
) {
  const [displayed, setDisplayed] = useState('');
  const [isDone, setIsDone] = useState(false);
  const timerRef = useRef<number | null>(null);
  const indexRef = useRef(0);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const delay = TEXT_SPEED_MS[textSpeed];
    if (delay === 0 || fullText.length === 0) {
      setDisplayed(fullText);
      setIsDone(true);
      indexRef.current = fullText.length;
      return;
    }

    setDisplayed('');
    setIsDone(false);
    indexRef.current = 0;

    timerRef.current = window.setInterval(() => {
      indexRef.current += 1;
      const next = fullText.slice(0, indexRef.current);
      setDisplayed(next);
      // Softly play dialogue blip every few visible non-space characters
      const ch = fullText[indexRef.current - 1];
      if (ch && ch !== ' ' && indexRef.current % 3 === 1) {
        onTickRef.current?.();
      }
      if (indexRef.current >= fullText.length) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsDone(true);
      }
    }, delay);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [fullText, textSpeed]);

  const completeImmediately = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setDisplayed(fullText);
    setIsDone(true);
    indexRef.current = fullText.length;
  }, [fullText]);

  return { displayed, isDone, completeImmediately };
}
