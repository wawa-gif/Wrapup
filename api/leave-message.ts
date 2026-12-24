import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyRecipientToken } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({ error: 'Message service not configured' });
  }

  const { recipientId, senderName, message, accessToken } = (req.body ?? {}) as {
    recipientId?: string | null;
    senderName?: string;
    message?: string;
    accessToken?: string;
  };

  const cleanedMessage = String(message ?? '').trim().slice(0, 1000);
  const cleanedName = String(senderName ?? 'A Traveler').trim().slice(0, 80);

  if (!cleanedMessage) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }

  // Only link to recipient_id if verified by HMAC token
  const verifiedRecipientId = recipientId ? verifyRecipientToken(accessToken, recipientId) : null;

  const { error } = await supabase.from('recipient_messages').insert({
    recipient_id: verifiedRecipientId,
    sender_name: cleanedName,
    message: cleanedMessage,
  });

  if (error) {
    return res.status(500).json({ error: 'Could not save message' });
  }

  return res.status(200).json({ ok: true });
}
