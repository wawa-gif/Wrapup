import type {
  AdminProfileSummary,
  GiftAsset,
  GiftType,
  PersonalizedDialogueLine,
  RecipientMessage,
  SendGiftDraft,
  SocialGift,
  VerifyRecipientResponse,
} from '../types/recipient';
import { getAuthHeaders } from './authService';
import { isSupabaseConfigured } from './supabaseClient';

const LOCAL_ADMIN_TOKEN_KEY = 'wrapup_local_admin_token';

/** Secure server-side recipient verification (never leaks private gifts on name match alone). */
export async function verifyRecipient(params: {
  mode?: 'self' | 'name' | 'invite';
  name?: string;
  pin?: string;
  inviteToken?: string;
}): Promise<VerifyRecipientResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/verify-recipient', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  if (res.status === 429) return (await res.json()) as VerifyRecipientResponse;
  if (!res.ok) return { found: false };
  return (await res.json()) as VerifyRecipientResponse;
}

export async function claimProfileWithInvite(inviteToken: string): Promise<{ ok: boolean; displayName?: string; error?: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/claim-profile', {
    method: 'POST',
    headers,
    body: JSON.stringify({ inviteToken }),
  });
  const data = (await res.json()) as { ok?: boolean; displayName?: string; error?: string };
  if (!res.ok) return { ok: false, error: data.error ?? 'Could not claim profile.' };
  return { ok: true, displayName: data.displayName };
}

export async function lookupRecipientSafe(params: {
  username?: string;
  inviteCode?: string;
}): Promise<{ found: boolean; recipient?: { id: string; displayName: string; username: string | null } }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/recipient-lookup', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  if (!res.ok) return { found: false };
  return (await res.json()) as { found: boolean; recipient?: { id: string; displayName: string; username: string | null } };
}

export async function fetchMyGifts(): Promise<{ received: SocialGift[]; sent: SocialGift[] }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/gifts', { headers });
  if (!res.ok) throw new Error('Please sign in to open My Gifts.');
  return (await res.json()) as { received: SocialGift[]; sent: SocialGift[] };
}

export async function createSocialGift(draft: SendGiftDraft): Promise<{ gift: SocialGift; inviteToken: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/gifts', {
    method: 'POST',
    headers,
    body: JSON.stringify(draft),
  });
  const data = (await res.json()) as { gift?: SocialGift; inviteToken?: string; error?: string };
  if (!res.ok || !data.gift || !data.inviteToken) {
    throw new Error(data.error ?? 'Could not leave gift with Santa.');
  }
  return { gift: data.gift, inviteToken: data.inviteToken };
}

export async function updateUnopenedGift(
  id: string,
  updates: Partial<{
    title: string;
    description: string;
    message: string;
    giftType: GiftType;
    payload: SocialGift['payload'];
    assets: GiftAsset[];
    isAnonymous: boolean;
    wrapping: SocialGift['wrapping'];
  }>,
): Promise<SocialGift> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/gifts', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ id, ...updates }),
  });
  const data = (await res.json()) as { gift?: SocialGift; error?: string };
  if (!res.ok || !data.gift) throw new Error(data.error ?? 'Could not update gift.');
  return data.gift;
}

export async function markGiftOpened(
  giftId: string,
  recipientId: string,
  accessToken?: string,
  unboxedFigureId?: string,
): Promise<void> {
  try {
    const headers = await getAuthHeaders();
    await fetch('/api/mark-opened', {
      method: 'POST',
      headers,
      body: JSON.stringify({ giftId, recipientId, accessToken, unboxedFigureId }),
    });
  } catch {
    // Non-blocking
  }
}

export async function leaveChristmasMessage(params: {
  recipientId: string | null;
  senderName: string;
  message: string;
  accessToken?: string;
}): Promise<boolean> {
  try {
    const res = await fetch('/api/leave-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function xhrUpload(
  method: 'POST' | 'PUT',
  url: string,
  body: File,
  headers: Record<string, string>,
  onProgress?: (pct: number) => void,
): Promise<{ status: number; responseText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    xhr.onload = () => resolve({ status: xhr.status, responseText: xhr.responseText });
    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.send(body);
  });
}

export async function uploadGiftMedia(
  file: File,
  adminOverride = false,
  onProgress?: (pct: number) => void,
): Promise<GiftAsset> {
  const mimeType = file.type || 'application/octet-stream';
  const baseHeaders = adminOverride ? getAdminHeaders() : await getAuthHeaders();

  if (isSupabaseConfigured) {
    const signRes = await fetch('/api/upload-asset', {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({
        mode: 'sign',
        fileName: file.name,
        mimeType,
        sizeBytes: file.size,
      }),
    });
    const signData = (await signRes.json()) as {
      storagePath?: string;
      signedUrl?: string;
      uploadUrl?: string;
      assetType?: GiftAsset['assetType'];
      fileName?: string;
      mimeType?: string;
      sizeBytes?: number;
      error?: string;
    };
    if (!signRes.ok || !signData.uploadUrl || !signData.storagePath) {
      throw new Error(signData.error ?? 'Could not prepare upload.');
    }

    const putRes = await xhrUpload(
      'PUT',
      signData.uploadUrl,
      file,
      { 'Content-Type': mimeType, 'x-upsert': 'false' },
      onProgress,
    );
    if (putRes.status < 200 || putRes.status >= 300) {
      throw new Error('Upload to private storage failed.');
    }

    return {
      assetType: signData.assetType ?? 'file',
      storagePath: signData.storagePath,
      signedUrl: signData.signedUrl,
      fileName: signData.fileName ?? file.name,
      mimeType: signData.mimeType ?? mimeType,
      sizeBytes: signData.sizeBytes ?? file.size,
      displayOrder: 0,
    };
  }

  // Local dev mode: stream raw binary file directly to /api/upload-asset with live progress.
  const uploadHeaders: Record<string, string> = {
    'Content-Type': mimeType,
    'X-File-Name': encodeURIComponent(file.name),
  };
  if (baseHeaders.Authorization) uploadHeaders.Authorization = baseHeaders.Authorization;

  const res = await xhrUpload('POST', '/api/upload-asset', file, uploadHeaders, onProgress);
  let data: {
    storagePath?: string;
    signedUrl?: string;
    assetType?: GiftAsset['assetType'];
    fileName?: string;
    mimeType?: string;
    sizeBytes?: number;
    error?: string;
  } = {};
  try {
    data = JSON.parse(res.responseText) as typeof data;
  } catch {
    data = {};
  }
  if (res.status < 200 || res.status >= 300 || !data.storagePath) {
    throw new Error(data.error ?? 'Upload failed');
  }
  return {
    assetType: data.assetType ?? 'file',
    storagePath: data.storagePath,
    signedUrl: data.signedUrl,
    fileName: data.fileName ?? file.name,
    mimeType: data.mimeType ?? mimeType,
    sizeBytes: data.sizeBytes ?? file.size,
    displayOrder: 0,
  };
}

// ============================================================================
// ADMIN WORKSHOP API
// ============================================================================

function getAdminHeaders(): Record<string, string> {
  const token = window.sessionStorage.getItem(LOCAL_ADMIN_TOKEN_KEY) || '';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function adminCheckSession(): Promise<{ authenticated: boolean; mode: 'supabase' | 'local' }> {
  if (isSupabaseConfigured) {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/admin-actions?action=overview', { headers }).catch(() => null);
    return { authenticated: Boolean(res?.ok), mode: 'supabase' };
  }
  const res = await fetch('/api/admin/session', { headers: getAdminHeaders() }).catch(() => null);
  if (!res?.ok) return { authenticated: false, mode: 'local' };
  const data = (await res.json()) as { authenticated: boolean };
  return { authenticated: Boolean(data.authenticated), mode: 'local' };
}

export async function adminSignIn(params: { email?: string; password: string }): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseConfigured) {
    const { supabaseClient } = await import('./supabaseClient');
    if (!supabaseClient || !params.email) return { ok: false, error: 'Please enter your admin email.' };
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: params.email,
      password: params.password,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  const res = await fetch('/api/admin/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: params.password }),
  });
  const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
  if (!res.ok || !data.token) return { ok: false, error: data.error ?? 'Incorrect passcode.' };
  window.sessionStorage.setItem(LOCAL_ADMIN_TOKEN_KEY, data.token);
  return { ok: true };
}

export async function adminSignOut(): Promise<void> {
  if (isSupabaseConfigured) {
    const { supabaseClient } = await import('./supabaseClient');
    await supabaseClient?.auth.signOut();
  } else {
    window.sessionStorage.removeItem(LOCAL_ADMIN_TOKEN_KEY);
  }
}

export async function adminFetchOverview(): Promise<{
  profiles: AdminProfileSummary[];
  messages: RecipientMessage[];
}> {
  const headers = isSupabaseConfigured ? await getAuthHeaders() : getAdminHeaders();
  const res = await fetch('/api/admin-actions?action=overview', { headers });
  if (!res.ok) throw new Error('Could not load Santa’s Workshop.');
  return (await res.json()) as { profiles: AdminProfileSummary[]; messages: RecipientMessage[] };
}

export async function adminSaveProfile(payload: {
  id?: string;
  displayName: string;
  username?: string;
  aliases: string[];
  personalizedDialogue: PersonalizedDialogueLine[];
}): Promise<string> {
  const headers = isSupabaseConfigured ? await getAuthHeaders() : getAdminHeaders();
  const res = await fetch('/api/admin-actions?action=save-profile', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'save-profile', ...payload }),
  });
  const data = (await res.json()) as { id?: string; error?: string };
  if (!res.ok || !data.id) throw new Error(data.error ?? 'Could not save profile.');
  return data.id;
}

export async function adminSaveGift(payload: {
  id?: string;
  recipientId: string;
  title: string;
  description: string;
  message: string;
  giftType: SocialGift['giftType'];
  payload: SocialGift['payload'];
  assets?: GiftAsset[];
  wrapping: SocialGift['wrapping'];
  isAnonymous: boolean;
  deliveryDate?: string | null;
  pin?: string;
  clearPin?: boolean;
}): Promise<SocialGift> {
  const headers = isSupabaseConfigured ? await getAuthHeaders() : getAdminHeaders();
  const res = await fetch('/api/admin-actions?action=save-gift', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'save-gift', ...payload }),
  });
  const data = (await res.json()) as { gift?: SocialGift; error?: string };
  if (!res.ok || !data.gift) throw new Error(data.error ?? 'Could not save gift.');
  return data.gift;
}

export async function adminDeleteGift(id: string): Promise<void> {
  const headers = isSupabaseConfigured ? await getAuthHeaders() : getAdminHeaders();
  await fetch('/api/admin-actions?action=delete-gift', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'delete-gift', id }),
  });
}

export async function adminGenerateClaimLink(profileId: string): Promise<string> {
  const headers = isSupabaseConfigured ? await getAuthHeaders() : getAdminHeaders();
  const res = await fetch('/api/admin-actions?action=generate-claim-link', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'generate-claim-link', profileId }),
  });
  const data = (await res.json()) as { inviteToken?: string; error?: string };
  if (!res.ok || !data.inviteToken) throw new Error(data.error ?? 'Could not generate claim link.');
  return data.inviteToken;
}

export async function adminDeleteMessage(id: string): Promise<void> {
  const headers = isSupabaseConfigured ? await getAuthHeaders() : getAdminHeaders();
  await fetch('/api/admin-actions?action=delete-message', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'delete-message', id }),
  });
}
