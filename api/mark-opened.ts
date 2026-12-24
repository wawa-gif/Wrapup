import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyRecipientToken } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(200).json({ ok: false });
  }

  const { recipientId, accessToken } = (req.body ?? {}) as {
    recipientId?: string;
    accessToken?: string;
  };

  const verifiedId = verifyRecipientToken(accessToken, recipientId ?? null);
  if (!verifiedId) {
    return res.status(403).json({ error: 'Invalid session token' });
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from('recipients')
    .update({ gift_opened: true, opened_at: now })
    .eq('id', verifiedId)
    .is('opened_at', null);

  if (error) {
    return res.status(500).json({ error: 'Could not record gift opening' });
  }

  return res.status(200).json({ ok: true, openedAt: now });
}
