import type { VercelRequest } from '@vercel/node';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from './supabaseAdmin.js';

export interface ResolvedCaller {
  authUserId: string;
  email: string | null;
  profile: Record<string, unknown>;
}

/** Resolve and auto-provision an authenticated Supabase user's `profiles` row. */
export async function resolveAuthenticatedCaller(
  req: VercelRequest,
  supabaseArg?: SupabaseClient | null,
): Promise<ResolvedCaller | null> {
  const supabase = supabaseArg ?? getSupabaseAdmin();
  if (!supabase) return null;
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const jwt = header.slice(7).trim();
  if (!jwt) return null;

  const { data: userRes, error } = await supabase.auth.getUser(jwt);
  if (error || !userRes?.user) return null;

  const user = userRes.user;
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (existing) {
    return {
      authUserId: user.id,
      email: user.email ?? null,
      profile: existing as Record<string, unknown>,
    };
  }

  // Create a fresh profile for first-time signed-in users
  const fallbackName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    (user.email ? user.email.split('@')[0] : 'Traveler');

  const { data: created, error: insertErr } = await supabase
    .from('profiles')
    .insert({
      auth_user_id: user.id,
      display_name: fallbackName.slice(0, 64),
      avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    })
    .select('*')
    .single();

  if (insertErr || !created) return null;
  return {
    authUserId: user.id,
    email: user.email ?? null,
    profile: created as Record<string, unknown>,
  };
}

/** Map a Supabase `gifts` row + assets into a clean SocialGift payload with private signed URLs. */
export async function hydrateSocialGift(
  supabase: SupabaseClient,
  row: Record<string, unknown>,
  options: { viewerRole: 'recipient' | 'sender' | 'admin' },
) {
  const giftId = String(row.id);
  const { data: assetRows } = await supabase
    .from('gift_assets')
    .select('*')
    .eq('gift_id', giftId)
    .order('display_order', { ascending: true });

  const assets = [];
  for (const a of (assetRows ?? []) as Array<Record<string, unknown>>) {
    const storagePath = String(a.storage_path ?? '');
    let signedUrl: string | undefined;
    if (storagePath && !storagePath.startsWith('http') && !storagePath.startsWith('/')) {
      const { data: s } = await supabase.storage.from('gift-media').createSignedUrl(storagePath, 60 * 60);
      signedUrl = s?.signedUrl;
    } else if (storagePath) {
      signedUrl = storagePath;
    }
    assets.push({
      id: String(a.id),
      assetType: String(a.asset_type),
      storagePath,
      signedUrl,
      fileName: a.file_name ? String(a.file_name) : undefined,
      mimeType: a.mime_type ? String(a.mime_type) : undefined,
      sizeBytes: a.size_bytes != null ? Number(a.size_bytes) : undefined,
      caption: a.caption ? String(a.caption) : undefined,
      displayOrder: Number(a.display_order ?? 0),
    });
  }

  let senderName = 'Santa’s Workshop';
  if (row.sender_id) {
    if (options.viewerRole === 'recipient' && Boolean(row.is_anonymous)) {
      senderName = 'A Secret Friend';
    } else {
      const { data: sp } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', String(row.sender_id))
        .maybeSingle();
      if (sp?.display_name) senderName = String(sp.display_name);
    }
  } else if (options.viewerRole === 'recipient' && Boolean(row.is_anonymous)) {
    senderName = 'A Secret Friend';
  }

  let recipientDisplayName: string | undefined;
  if (options.viewerRole !== 'recipient') {
    const { data: rp } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', String(row.recipient_id))
      .maybeSingle();
    recipientDisplayName = rp?.display_name ? String(rp.display_name) : undefined;
  }

  const deliveryDate = row.delivery_date ? String(row.delivery_date) : null;
  const isLockedByDate =
    options.viewerRole === 'recipient' &&
    Boolean(deliveryDate) &&
    new Date(`${deliveryDate}T00:00:00Z`).getTime() > Date.now();

  return {
    id: giftId,
    senderId: options.viewerRole === 'recipient' && Boolean(row.is_anonymous) ? null : (row.sender_id ? String(row.sender_id) : null),
    senderName,
    recipientId: String(row.recipient_id),
    recipientDisplayName,
    title: String(row.title ?? ''),
    description: isLockedByDate ? 'Sealed until delivery day.' : String(row.description ?? ''),
    message: isLockedByDate ? '' : String(row.message ?? ''),
    giftType: String(row.gift_type ?? 'letter'),
    payload: isLockedByDate ? {} : (row.gift_payload ?? {}),
    assets: isLockedByDate ? [] : assets,
    wrapping: {
      paperColor: String(row.paper_color ?? '#7F312C'),
      ribbonColor: String(row.ribbon_color ?? '#E8BA7C'),
      tagColor: '#F0EBDF',
      pattern: String(row.wrapping_style ?? 'stars'),
    },
    isAnonymous: Boolean(row.is_anonymous),
    hasPin: Boolean(row.pin_hash),
    status: String(row.status ?? 'wrapped'),
    deliveryDate,
    isLockedByDate,
    createdAt: String(row.created_at ?? ''),
    openedAt: row.opened_at ? String(row.opened_at) : null,
  };
}
