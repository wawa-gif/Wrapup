import type { RecipientMessage, RecipientRecord, VerifyRecipientResponse } from '../types/recipient';
import { isSupabaseConfigured, supabaseClient } from './supabaseClient';

const LOCAL_TOKEN_KEY = 'wrapup_local_admin_token';

/** Visitor-safe server lookup (never leaks recipient lists or PIN hashes). */
export async function verifyRecipient(params: {
  name?: string;
  pin?: string;
  inviteToken?: string;
  previewId?: string;
}): Promise<VerifyRecipientResponse> {
  const res = await fetch('/api/verify-recipient', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (res.status === 429) {
    return (await res.json()) as VerifyRecipientResponse;
  }
  if (!res.ok) {
    return { found: false };
  }
  return (await res.json()) as VerifyRecipientResponse;
}

export async function markGiftOpened(recipientId: string, accessToken?: string): Promise<void> {
  try {
    await fetch('/api/mark-opened', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipientId, accessToken }),
    });
  } catch {
    // Non-blocking tracking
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

// ============================================================================
// ADMIN API — Supabase Auth/DB in production, Vite local middleware in dev
// ============================================================================

function getLocalHeaders(): HeadersInit {
  const token = window.sessionStorage.getItem(LOCAL_TOKEN_KEY) || '';
  return {
    'Content-Type': 'application/json',
    Authorization: token ? `Bearer ${token}` : '',
  };
}

export async function adminCheckSession(): Promise<{ authenticated: boolean; mode: 'supabase' | 'local' }> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data } = await supabaseClient.auth.getSession();
    return { authenticated: Boolean(data.session), mode: 'supabase' };
  }
  try {
    const res = await fetch('/api/admin/session', { headers: getLocalHeaders() });
    if (!res.ok) return { authenticated: false, mode: 'local' };
    const data = (await res.json()) as { authenticated: boolean };
    return { authenticated: Boolean(data.authenticated), mode: 'local' };
  } catch {
    return { authenticated: false, mode: 'local' };
  }
}

export async function adminSignIn(params: { email?: string; password: string }): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseConfigured && supabaseClient) {
    if (!params.email) return { ok: false, error: 'Please enter your admin email.' };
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
  if (!res.ok || !data.token) {
    return { ok: false, error: data.error || 'Incorrect passcode.' };
  }
  window.sessionStorage.setItem(LOCAL_TOKEN_KEY, data.token);
  return { ok: true };
}

export async function adminSignOut(): Promise<void> {
  if (isSupabaseConfigured && supabaseClient) {
    await supabaseClient.auth.signOut();
  } else {
    window.sessionStorage.removeItem(LOCAL_TOKEN_KEY);
  }
}

function mapSupabaseRow(row: Record<string, unknown>): RecipientRecord {
  return {
    id: String(row.id),
    fullName: String(row.full_name ?? ''),
    displayName: String(row.display_name ?? ''),
    nicknames: Array.isArray(row.nicknames) ? (row.nicknames as string[]) : [],
    santaDialogue: Array.isArray(row.santa_dialogue) ? (row.santa_dialogue as RecipientRecord['santaDialogue']) : [],
    farewellDialogue: Array.isArray(row.farewell_dialogue)
      ? (row.farewell_dialogue as RecipientRecord['farewellDialogue'])
      : [],
    giftTitle: String(row.gift_title ?? ''),
    giftDescription: String(row.gift_description ?? ''),
    wrapping: (row.wrapping as RecipientRecord['wrapping']) ?? {
      paperColor: '#7F312C',
      ribbonColor: '#E8BA7C',
      tagColor: '#F0EBDF',
      pattern: 'stars',
    },
    gifts: Array.isArray(row.gifts) ? (row.gifts as RecipientRecord['gifts']) : [],
    letter: (row.letter as RecipientRecord['letter']) ?? { greeting: '', paragraphs: [], signature: '' },
    hasPin: Boolean(row.pin_hash),
    inviteToken: String(row.invite_token ?? ''),
    giftOpened: Boolean(row.gift_opened),
    openedAt: row.opened_at ? String(row.opened_at) : null,
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

export async function adminListRecipients(): Promise<RecipientRecord[]> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('recipients')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => mapSupabaseRow(r as Record<string, unknown>));
  }
  const res = await fetch('/api/admin/recipients', { headers: getLocalHeaders() });
  if (!res.ok) throw new Error('Failed to load recipients');
  const data = (await res.json()) as { recipients: RecipientRecord[] };
  return data.recipients;
}

export async function adminSaveRecipient(
  draft: Partial<RecipientRecord> & { clearPin?: boolean },
): Promise<RecipientRecord> {
  if (isSupabaseConfigured && supabaseClient) {
    const normalizeAlias = (v: string) =>
      v.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
    const aliases = Array.from(
      new Set(
        [draft.fullName ?? '', draft.displayName ?? '', ...(draft.nicknames ?? [])]
          .map(normalizeAlias)
          .filter(Boolean),
      ),
    );
    const payload: Record<string, unknown> = {
      full_name: draft.fullName ?? '',
      display_name: draft.displayName ?? '',
      nicknames: draft.nicknames ?? [],
      normalized_aliases: aliases,
      santa_dialogue: draft.santaDialogue ?? [],
      farewell_dialogue: draft.farewellDialogue ?? [],
      gift_title: draft.giftTitle ?? '',
      gift_description: draft.giftDescription ?? '',
      wrapping: draft.wrapping,
      gifts: draft.gifts ?? [],
      letter: draft.letter,
      invite_token: draft.inviteToken || undefined,
      gift_opened: draft.giftOpened ?? false,
    };
    if (draft.clearPin) payload.pin_hash = null;

    if (draft.id) {
      const { data, error } = await supabaseClient
        .from('recipients')
        .update(payload)
        .eq('id', draft.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return mapSupabaseRow(data as Record<string, unknown>);
    } else {
      const { data, error } = await supabaseClient.from('recipients').insert(payload).select('*').single();
      if (error) throw new Error(error.message);
      return mapSupabaseRow(data as Record<string, unknown>);
    }
  }

  const res = await fetch('/api/admin/recipients', {
    method: 'POST',
    headers: getLocalHeaders(),
    body: JSON.stringify(draft),
  });
  if (!res.ok) throw new Error('Failed to save recipient');
  const data = (await res.json()) as { recipient: RecipientRecord };
  return data.recipient;
}

export async function adminDeleteRecipient(id: string): Promise<void> {
  if (isSupabaseConfigured && supabaseClient) {
    const { error } = await supabaseClient.from('recipients').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const res = await fetch(`/api/admin/recipients/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getLocalHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete recipient');
}

export async function adminListMessages(): Promise<RecipientMessage[]> {
  if (isSupabaseConfigured && supabaseClient) {
    const { data, error } = await supabaseClient
      .from('recipient_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((m) => ({
      id: String(m.id),
      recipientId: m.recipient_id ? String(m.recipient_id) : null,
      senderName: String(m.sender_name ?? ''),
      message: String(m.message ?? ''),
      createdAt: String(m.created_at ?? ''),
    }));
  }
  const res = await fetch('/api/admin/messages', { headers: getLocalHeaders() });
  if (!res.ok) throw new Error('Failed to load messages');
  const data = (await res.json()) as { messages: RecipientMessage[] };
  return data.messages;
}

export async function adminDeleteMessage(id: string): Promise<void> {
  if (isSupabaseConfigured && supabaseClient) {
    await supabaseClient.from('recipient_messages').delete().eq('id', id);
    return;
  }
  await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getLocalHeaders(),
  });
}

export async function adminUploadMedia(file: File): Promise<string> {
  if (isSupabaseConfigured && supabaseClient) {
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabaseClient.storage.from('gift-media').upload(safeName, file, { upsert: false });
    if (error) throw new Error(error.message);
    const { data } = supabaseClient.storage.from('gift-media').getPublicUrl(safeName);
    return data.publicUrl;
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: getLocalHeaders(),
    body: JSON.stringify({ fileName: file.name, dataUrl }),
  });
  if (!res.ok) throw new Error('Media upload failed');
  const data = (await res.json()) as { url: string };
  return data.url;
}
