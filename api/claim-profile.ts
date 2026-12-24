import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { hashInviteToken } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Database not configured' });

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller) return res.status(401).json({ error: 'Please sign in to claim this profile.' });

  const { inviteToken } = (req.body ?? {}) as { inviteToken?: string };
  if (!inviteToken || typeof inviteToken !== 'string') {
    return res.status(400).json({ error: 'Missing invitation token.' });
  }

  const tokenHash = hashInviteToken(inviteToken);
  const { data: invite } = await supabase
    .from('gift_invitations')
    .select('*')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (!invite) return res.status(404).json({ error: 'Invitation not found.' });
  if (invite.expires_at && new Date(String(invite.expires_at)).getTime() < Date.now()) {
    return res.status(410).json({ error: 'Invitation has expired.' });
  }

  const targetId = String(invite.recipient_id);
  const { data: targetProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', targetId)
    .maybeSingle();

  if (!targetProfile) return res.status(404).json({ error: 'Profile not found.' });
  if (targetProfile.auth_user_id && String(targetProfile.auth_user_id) !== caller.authUserId) {
    return res.status(409).json({ error: 'This profile has already been claimed by another account.' });
  }

  // Detach any temporary auto-created empty profile for this auth user before claiming
  const currentId = String(caller.profile.id);
  if (currentId !== targetId) {
    await supabase.from('profiles').update({ auth_user_id: null }).eq('id', currentId);
  }

  const { error: claimErr } = await supabase
    .from('profiles')
    .update({ auth_user_id: caller.authUserId })
    .eq('id', targetId);

  if (claimErr) {
    return res.status(409).json({ error: 'Could not claim profile.' });
  }

  await supabase
    .from('gift_invitations')
    .update({ claimed_at: new Date().toISOString() })
    .eq('id', String(invite.id));

  return res.status(200).json({
    ok: true,
    profileId: targetId,
    displayName: String(targetProfile.display_name ?? ''),
  });
}
