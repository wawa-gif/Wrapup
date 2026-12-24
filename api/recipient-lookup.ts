import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { hashInviteToken, sanitizeUsername } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

/**
 * Privacy-safe recipient discovery for senders.
 * ONLY matches exact @username or private invitation code — never searches all real names/aliases.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Database not configured' });

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller) return res.status(401).json({ error: 'Please sign in first.' });

  const { username, inviteCode } = (req.body ?? {}) as { username?: string; inviteCode?: string };

  if (username && typeof username === 'string') {
    const clean = sanitizeUsername(username);
    if (!clean) return res.status(200).json({ found: false });
    const { data: prof } = await supabase
      .from('profiles')
      .select('id, display_name, username')
      .ilike('username', clean)
      .maybeSingle();
    if (!prof) return res.status(200).json({ found: false });
    return res.status(200).json({
      found: true,
      recipient: {
        id: String(prof.id),
        displayName: String(prof.display_name),
        username: String(prof.username),
      },
    });
  }

  if (inviteCode && typeof inviteCode === 'string') {
    const { data: invite } = await supabase
      .from('gift_invitations')
      .select('recipient_id')
      .eq('token_hash', hashInviteToken(inviteCode))
      .maybeSingle();
    if (!invite) return res.status(200).json({ found: false });
    const { data: prof } = await supabase
      .from('profiles')
      .select('id, display_name, username')
      .eq('id', String(invite.recipient_id))
      .maybeSingle();
    if (!prof) return res.status(200).json({ found: false });
    return res.status(200).json({
      found: true,
      recipient: {
        id: String(prof.id),
        displayName: String(prof.display_name),
        username: prof.username ? String(prof.username) : null,
      },
    });
  }

  return res.status(200).json({ found: false });
}
