import { useCallback, useEffect, useState } from 'react';
import type { UserPreferences } from '../types/narrative';
import { loadPreferences, savePreferences } from '../systems/preferences';

export function usePreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());

  useEffect(() => {
    savePreferences(preferences);
    document.documentElement.dataset.reducedMotion = preferences.reducedMotion ? 'true' : 'false';
  }, [preferences]);

  const updatePreference = useCallback(
    <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
      setPreferences((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  return { preferences, updatePreference };
}
