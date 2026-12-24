import { isSupabaseConfigured, supabaseClient } from './supabaseClient';
import type { Profile } from '../types/recipient';
import type { UserPreferences } from '../types/narrative';

const LOCAL_AUTH_TOKEN_KEY = 'wrapup_local_user_token';
const LOCAL_AUTH_EMAIL_KEY = 'wrapup_local_user_email';

export async function getAuthBearerToken(): Promise<string | null> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data } = await supabaseClient.auth.getSession();
    return data.session?.access_token ?? null;
  }
  return window.sessionStorage.getItem(LOCAL_AUTH_TOKEN_KEY) || window.localStorage.getItem(LOCAL_AUTH_TOKEN_KEY);
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAuthBearerToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function fetchAuthProfile(): Promise<{
  authenticated: boolean;
  email: string | null;
  profile: Profile | null;
  preferences: UserPreferences | null;
}> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) {
    return { authenticated: false, email: null, profile: null, preferences: null };
  }
  try {
    const res = await fetch('/api/auth-profile', { headers });
    if (!res.ok) return { authenticated: false, email: null, profile: null, preferences: null };
    const data = (await res.json()) as {
      email: string | null;
      profile: Profile;
      preferences: UserPreferences | null;
    };
    return { authenticated: true, email: data.email, profile: data.profile, preferences: data.preferences };
  } catch {
    return { authenticated: false, email: null, profile: null, preferences: null };
  }
}

export async function updateSyncedProfile(updates: {
  displayName?: string;
  username?: string;
  preferences?: UserPreferences;
}): Promise<boolean> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) return false;
  try {
    const res = await fetch('/api/auth-profile', {
      method: 'PATCH',
      headers,
      body: JSON.stringify(updates),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendEmailSignIn(email: string, displayName?: string): Promise<{
  ok: boolean;
  otpSent?: boolean;
  signedInDirectly?: boolean;
  error?: string;
}> {
  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
        data: displayName ? { full_name: displayName } : undefined,
      },
    });
    if (error) {
      if (/rate limit/i.test(error.message)) {
        return {
          ok: false,
          error: 'Email link limit reached for this hour — please use Email & Password sign-in instead (instant, no email needed).',
        };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, otpSent: true };
  }

  // Local dev mode instant email session
  const res = await fetch('/api/local-auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, displayName }),
  });
  const data = (await res.json()) as { ok?: boolean; token?: string; email?: string; error?: string };
  if (!res.ok || !data.token) return { ok: false, error: data.error ?? 'Could not sign in.' };
  window.localStorage.setItem(LOCAL_AUTH_TOKEN_KEY, data.token);
  window.localStorage.setItem(LOCAL_AUTH_EMAIL_KEY, data.email ?? email);
  return { ok: true, signedInDirectly: true };
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabaseClient) {
    const res = await sendEmailSignIn(email);
    return { ok: res.ok, error: res.error };
  }
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signUpWithPassword(
  email: string,
  password: string,
  displayName?: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabaseClient) {
    const res = await sendEmailSignIn(email, displayName);
    return { ok: res.ok, error: res.error };
  }
  const res = await fetch('/api/auth-profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'register', email, password, displayName }),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok) return { ok: false, error: data.error ?? 'Could not create account.' };

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function verifyEmailOtp(email: string, code: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabaseClient) return { ok: true };
  const { error } = await supabaseClient.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabaseClient) {
    return { ok: false, error: 'Google sign-in requires Supabase Auth configuration.' };
  }
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.href },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutAccount(): Promise<void> {
  if (isSupabaseConfigured && supabaseClient) {
    await supabaseClient.auth.signOut();
    return;
  }
  const headers = await getAuthHeaders();
  await fetch('/api/local-auth/sign-out', { method: 'POST', headers }).catch(() => undefined);
  window.localStorage.removeItem(LOCAL_AUTH_TOKEN_KEY);
  window.localStorage.removeItem(LOCAL_AUTH_EMAIL_KEY);
  window.sessionStorage.removeItem(LOCAL_AUTH_TOKEN_KEY);
}
