import { useCallback, useEffect, useState } from 'react';
import { fetchAuthProfile, signOutAccount } from '../services/authService';
import { isSupabaseConfigured, supabaseClient } from '../services/supabaseClient';
import type { UserPreferences } from '../types/narrative';
import type { AuthSessionState } from '../types/recipient';

export function useAuth(onPreferencesLoaded?: (prefs: UserPreferences) => void) {
  const [auth, setAuth] = useState<AuthSessionState>({
    loading: true,
    mode: isSupabaseConfigured ? 'supabase' : 'local',
    authenticated: false,
    email: null,
    profile: null,
  });

  const refreshAuth = useCallback(async () => {
    const res = await fetchAuthProfile();
    setAuth({
      loading: false,
      mode: isSupabaseConfigured ? 'supabase' : 'local',
      authenticated: res.authenticated,
      email: res.email,
      profile: res.profile,
    });
    if (res.preferences && onPreferencesLoaded) {
      onPreferencesLoaded(res.preferences);
    }
  }, [onPreferencesLoaded]);

  useEffect(() => {
    void refreshAuth();
    if (isSupabaseConfigured && supabaseClient) {
      const { data } = supabaseClient.auth.onAuthStateChange(() => {
        void refreshAuth();
      });
      return () => data.subscription.unsubscribe();
    }
    return undefined;
  }, [refreshAuth]);

  const signOut = useCallback(async () => {
    await signOutAccount();
    setAuth((prev) => ({ ...prev, authenticated: false, email: null, profile: null }));
  }, []);

  return { auth, refreshAuth, signOut };
}
