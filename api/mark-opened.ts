import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { verifyRecipientToken } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(200).json({ ok: false });

  const { giftId, recipientId, accessToken, unboxedFigureId } = (req.body ?? {}) as {
    giftId?: string;
    recipientId?: string;
    accessToken?: string;
    unboxedFigureId?: string;
  };

  if (!giftId) return res.status(400).json({ error: 'Missing giftId' });

  // Authorize either via signed recipient/invite token OR authenticated owner of the recipient profile
  let authorizedProfileId = verifyRecipientToken(accessToken, recipientId ?? null);
  if (!authorizedProfileId) {
    const caller = await resolveAuthenticatedCaller(req, supabase);
    if (caller) authorizedProfileId = String(caller.profile.id);
  }
  if (!authorizedProfileId) return res.status(403).json({ error: 'Invalid session token' });

  const { data: gift } = await supabase
    .from('gifts')
    .select('id, recipient_id, opened_at, gift_payload')
    .eq('id', giftId)
    .maybeSingle();
  if (!gift || String(gift.recipient_id) !== authorizedProfileId) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const now = gift.opened_at ? String(gift.opened_at) : new Date().toISOString();
  const currentPayload = (gift.gift_payload as Record<string, unknown> | null) ?? {};
  const updates: Record<string, unknown> = {};
  if (!gift.opened_at) {
    updates.status = 'opened';
    updates.opened_at = now;
  }
  if (typeof unboxedFigureId === 'string' && unboxedFigureId.trim() && !currentPayload.unboxedFigureId) {
    updates.gift_payload = { ...currentPayload, unboxedFigureId: unboxedFigureId.trim().slice(0, 64) };
  }
  if (Object.keys(updates).length > 0) {
    await supabase.from('gifts').update(updates).eq('id', giftId);
  }

  return res.status(200).json({ ok: true, openedAt: now });
}
