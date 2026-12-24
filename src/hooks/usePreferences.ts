import { useCallback, useEffect, useState } from 'react';
import { updateSyncedProfile } from '../services/authService';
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
      setPreferences((prev) => {
        const next = { ...prev, [key]: value };
        // Best-effort sync to backend when signed in
        void updateSyncedProfile({ preferences: next });
        return next;
      });
    },
    [],
  );

  const applySyncedPreferences = useCallback((remote: UserPreferences) => {
    setPreferences(remote);
  }, []);

  return { preferences, updatePreference, applySyncedPreferences };
}
