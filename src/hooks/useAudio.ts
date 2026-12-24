import { useEffect, useRef, useState } from 'react';
import { AudioManager } from '../systems/audioManager';
import type { UserPreferences } from '../types/narrative';

export function useAudio(preferences: UserPreferences) {
  const managerRef = useRef<AudioManager | null>(null);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  if (!managerRef.current) {
    managerRef.current = new AudioManager(preferences);
  }

  useEffect(() => {
    managerRef.current?.updatePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const unlock = () => {
      if (managerRef.current && !managerRef.current.isUnlocked()) {
        managerRef.current.unlock();
        setAudioUnlocked(true);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    return () => {
      managerRef.current?.dispose();
    };
  }, []);

  return { audio: managerRef.current, audioUnlocked };
}
