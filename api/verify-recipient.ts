import type { VercelRequest, VercelResponse } from '@vercel/node';
import { normalizeName, signRecipientToken, verifyPinHash } from './_lib/normalize.js';
import { getClientIpKey, getSupabaseAdmin } from './_lib/supabaseAdmin.js';

const RATE_LIMIT_MAX = 18;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function toPublicPayload(row: Record<string, unknown>) {
  const id = String(row.id);
  return {
    id,
    displayName: String(row.display_name ?? ''),
    fullName: String(row.full_name ?? ''),
    accessToken: signRecipientToken(id),
    santaDialogue: Array.isArray(row.santa_dialogue) ? row.santa_dialogue : [],
    farewellDialogue: Array.isArray(row.farewell_dialogue) ? row.farewell_dialogue : [],
    wrapping: row.wrapping ?? {
      paperColor: '#7E2E2B',
      ribbonColor: '#E8BA7C',
      tagColor: '#F0EBDF',
      pattern: 'stars',
    },
    gifts: Array.isArray(row.gifts) ? row.gifts : [],
    letter: row.letter ?? { greeting: '', paragraphs: [], signature: '' },
    giftOpened: Boolean(row.gift_opened),
    openedAt: row.opened_at ? String(row.opened_at) : null,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({ found: false, message: 'Recipient vault is not configured yet.' });
  }

  // Sliding-window rate limiting stored in Supabase
  const clientKey = getClientIpKey(req.headers);
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { count } = await supabase
    .from('lookup_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('client_key', clientKey)
    .gte('created_at', since);

  if ((count ?? 0) >= RATE_LIMIT_MAX) {
    return res.status(429).json({
      found: false,
      rateLimited: true,
      message: 'Santa needs a quiet moment before checking the list again.',
    });
  }

  await supabase.from('lookup_attempts').insert({ client_key: clientKey });

  const body = (req.body ?? {}) as {
    name?: string;
    pin?: string;
    inviteToken?: string;
  };

  let row: Record<string, unknown> | null = null;

  if (body.inviteToken && typeof body.inviteToken === 'string') {
    const { data } = await supabase
      .from('recipients')
      .select('*')
      .eq('invite_token', body.inviteToken.trim())
      .maybeSingle();
    row = data as Record<string, unknown> | null;
  } else if (body.name && typeof body.name === 'string') {
    const norm = normalizeName(body.name);
    if (!norm) {
      return res.status(200).json({ found: false });
    }
    const { data } = await supabase
      .from('recipients')
      .select('*')
      .contains('normalized_aliases', [norm])
      .limit(1)
      .maybeSingle();
    row = data as Record<string, unknown> | null;
  }

  if (!row) {
    return res.status(200).json({ found: false });
  }

  const pinHash = row.pin_hash ? String(row.pin_hash) : null;
  if (pinHash) {
    if (!body.pin) {
      return res.status(200).json({
        found: true,
        requiresPin: true,
        displayName: String(row.display_name ?? ''),
      });
    }
    if (!verifyPinHash(String(body.pin), pinHash)) {
      return res.status(200).json({
        found: true,
        requiresPin: true,
        displayName: String(row.display_name ?? ''),
        pinError: true,
      });
    }
  }

  return res.status(200).json({
    found: true,
    requiresPin: false,
    recipient: toPublicPayload(row),
  });
}
