import type { VercelRequest, VercelResponse } from '@vercel/node';
import { hydrateSocialGift, resolveAuthenticatedCaller } from './_lib/auth.js';
import { hashInviteToken, normalizeName, signRecipientToken, verifyPinHash } from './_lib/normalize.js';
import { getClientIpKey, getSupabaseAdmin } from './_lib/supabaseAdmin.js';

const RATE_LIMIT_MAX = 24;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({ found: false, message: 'Recipient ledger is not configured yet.' });
  }

  // Sliding-window rate limit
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
      message: 'Santa needs a quiet moment before checking the ledger again.',
    });
  }
  await supabase.from('lookup_attempts').insert({ client_key: clientKey });

  const body = (req.body ?? {}) as {
    mode?: 'self' | 'name' | 'invite';
    name?: string;
    pin?: string;
    inviteToken?: string;
  };

  const caller = await resolveAuthenticatedCaller(req, supabase);
  let targetProfile: Record<string, unknown> | null = null;
  let inviteTokenForClaim: string | undefined;
  let authorizedByInvite = false;

  // --- Path A: Signed-in user visiting their own shelf ---
  if (body.mode === 'self' && caller) {
    targetProfile = caller.profile;
  }

  // --- Path B: Secure private invitation link ---
  else if (body.inviteToken && typeof body.inviteToken === 'string') {
    const tokenHash = hashInviteToken(body.inviteToken);
    const { data: invite } = await supabase
      .from('gift_invitations')
      .select('*')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (!invite) return res.status(200).json({ found: false });
    if (invite.expires_at && new Date(String(invite.expires_at)).getTime() < Date.now()) {
      return res.status(200).json({ found: false, message: 'This invitation link has expired.' });
    }

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', String(invite.recipient_id))
      .maybeSingle();
    if (!prof) return res.status(200).json({ found: false });

    targetProfile = prof as Record<string, unknown>;
    authorizedByInvite = true;
    inviteTokenForClaim = body.inviteToken;
  }

  // --- Path C: Name / alias recognition (NEVER leaks private gifts on name guess alone!) ---
  else if (body.name && typeof body.name === 'string') {
    const norm = normalizeName(body.name);
    if (!norm) return res.status(200).json({ found: false });

    const { data: aliasRows } = await supabase
      .from('profile_aliases')
      .select('profile_id')
      .eq('normalized_alias', norm);

    const uniqueIds = Array.from(new Set((aliasRows ?? []).map((a) => String(a.profile_id))));
    if (uniqueIds.length === 0) {
      return res.status(200).json({ found: false });
    }
    if (uniqueIds.length > 1) {
      return res.status(200).json({
        found: true,
        ambiguous: true,
        message: 'Multiple people share that name. Please sign in or use your private invitation link.',
      });
    }

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uniqueIds[0])
      .maybeSingle();
    if (!prof) return res.status(200).json({ found: false });

    const isOwnerOfProfile = Boolean(caller && String(caller.profile.id) === String(prof.id));
    if (!isOwnerOfProfile) {
      // Name matches — check if user provided a gift PIN to unlock PIN-protected gifts only?
      // Security rule: never grant access to another person's gifts solely by entering a name!
      const { data: pinGift } = await supabase
        .from('gifts')
        .select('id, pin_hash')
        .eq('recipient_id', String(prof.id))
        .not('pin_hash', 'is', null)
        .limit(1)
        .maybeSingle();

      if (body.pin && pinGift?.pin_hash && verifyPinHash(body.pin, String(pinGift.pin_hash)) && !prof.auth_user_id) {
        targetProfile = prof as Record<string, unknown>;
      } else {
        return res.status(200).json({
          found: true,
          requiresVerification: true,
          displayName: String(prof.display_name ?? ''),
          isClaimed: Boolean(prof.auth_user_id),
          hasPin: Boolean(pinGift),
          pinError: Boolean(body.pin),
        });
      }
    } else {
      targetProfile = prof as Record<string, unknown>;
    }
  }

  if (!targetProfile) {
    return res.status(200).json({ found: false });
  }

  const profileId = String(targetProfile.id);
  const [{ data: giftRows }, { data: diagRows }] = await Promise.all([
    supabase
      .from('gifts')
      .select('*')
      .eq('recipient_id', profileId)
      .order('created_at', { ascending: false }),
    supabase
      .from('personalized_dialogue')
      .select('*')
      .eq('recipient_id', profileId)
      .order('sequence_order', { ascending: true }),
  ]);

  const gifts = [];
  for (const row of (giftRows ?? []) as Array<Record<string, unknown>>) {
    gifts.push(await hydrateSocialGift(supabase, row, { viewerRole: 'recipient' }));
  }

  const displayName = String(targetProfile.display_name ?? '');
  return res.status(200).json({
    found: true,
    requiresVerification: false,
    recipient: {
      id: profileId,
      displayName,
      fullName: displayName,
      isClaimed: Boolean(targetProfile.auth_user_id),
      canClaimProfile: authorizedByInvite && !targetProfile.auth_user_id,
      accessToken: signRecipientToken(profileId, authorizedByInvite ? 'invite' : 'auth'),
      inviteToken: inviteTokenForClaim,
      santaDialogue: (diagRows ?? []).map((d) => ({
        text: String(d.dialogue_text ?? ''),
        expression: String(d.expression ?? 'warm'),
      })),
      gifts,
      letter: {
        dateLabel: 'Christmas & New Year',
        greeting: `Dear ${displayName},`,
        paragraphs:
          gifts.length > 0
            ? gifts.filter((g) => g.message).map((g) => g.message)
            : ['Thank you for visiting Santa’s cabin tonight.'],
        signature: 'Wrapped with love.',
      },
    },
  });
}
