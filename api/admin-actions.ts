import type { VercelRequest, VercelResponse } from '@vercel/node';
import { hydrateSocialGift, resolveAuthenticatedCaller } from './_lib/auth.js';
import { generateInviteToken, hashInviteToken, normalizeName, sanitizeUsername } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Database not configured' });

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller || !Boolean(caller.profile.is_admin)) {
    return res.status(403).json({ error: 'Admin access required.' });
  }

  const action = String(req.query.action ?? req.body?.action ?? '');

  if (req.method === 'GET' && action === 'overview') {
    const [{ data: profiles }, { data: aliases }, { data: gifts }, { data: dialogue }, { data: messages }] =
      await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: true }),
        supabase.from('profile_aliases').select('*'),
        supabase.from('gifts').select('*').order('created_at', { ascending: false }),
        supabase.from('personalized_dialogue').select('*').order('sequence_order', { ascending: true }),
        supabase.from('recipient_messages').select('*').order('created_at', { ascending: false }),
      ]);

    const summaries = [];
    for (const p of (profiles ?? []) as Array<Record<string, unknown>>) {
      const pid = String(p.id);
      const pGiftsRaw = (gifts ?? []).filter((g) => String(g.recipient_id) === pid);
      const pGifts = [];
      for (const g of pGiftsRaw as Array<Record<string, unknown>>) {
        pGifts.push(await hydrateSocialGift(supabase, g, { viewerRole: 'admin' }));
      }
      summaries.push({
        id: pid,
        authUserId: p.auth_user_id ? String(p.auth_user_id) : null,
        username: p.username ? String(p.username) : null,
        displayName: String(p.display_name ?? ''),
        avatarUrl: p.avatar_url ? String(p.avatar_url) : null,
        isAdmin: Boolean(p.is_admin),
        aliases: (aliases ?? []).filter((a) => String(a.profile_id) === pid).map((a) => String(a.alias)),
        giftCount: pGifts.length,
        openedCount: pGifts.filter((g) => Boolean(g.openedAt)).length,
        personalizedDialogue: (dialogue ?? [])
          .filter((d) => String(d.recipient_id) === pid)
          .map((d) => ({ text: String(d.dialogue_text), expression: String(d.expression ?? 'warm') })),
        gifts: pGifts,
        createdAt: String(p.created_at ?? ''),
        updatedAt: String(p.updated_at ?? ''),
      });
    }

    return res.status(200).json({
      profiles: summaries,
      messages: (messages ?? []).map((m) => ({
        id: String(m.id),
        recipientId: m.recipient_id ? String(m.recipient_id) : null,
        senderName: String(m.sender_name ?? ''),
        message: String(m.message ?? ''),
        createdAt: String(m.created_at ?? ''),
      })),
    });
  }

  if (req.method === 'POST' && action === 'save-profile') {
    const body = req.body as {
      id?: string;
      displayName: string;
      username?: string;
      aliases?: string[];
      personalizedDialogue?: Array<{ text: string; expression?: string }>;
    };
    const displayName = String(body.displayName ?? '').trim();
    if (!displayName) return res.status(400).json({ error: 'Display name required.' });

    let profileId = body.id || '';
    if (profileId) {
      await supabase
        .from('profiles')
        .update({
          display_name: displayName,
          ...(body.username ? { username: sanitizeUsername(body.username) } : {}),
        })
        .eq('id', profileId);
    } else {
      const { data: created, error } = await supabase
        .from('profiles')
        .insert({
          display_name: displayName,
          username: body.username ? sanitizeUsername(body.username) : null,
        })
        .select('*')
        .single();
      if (error || !created) return res.status(500).json({ error: 'Could not create profile.' });
      profileId = String(created.id);
    }

    if (Array.isArray(body.aliases)) {
      await supabase.from('profile_aliases').delete().eq('profile_id', profileId);
      const unique = Array.from(new Set(body.aliases.map((a) => a.trim()).filter(Boolean)));
      for (const alias of unique) {
        await supabase.from('profile_aliases').insert({
          profile_id: profileId,
          alias,
          normalized_alias: normalizeName(alias),
        });
      }
    }

    if (Array.isArray(body.personalizedDialogue)) {
      await supabase.from('personalized_dialogue').delete().eq('recipient_id', profileId).is('gift_id', null);
      if (body.personalizedDialogue.length > 0) {
        await supabase.from('personalized_dialogue').insert(
          body.personalizedDialogue.map((d, i) => ({
            recipient_id: profileId,
            dialogue_text: d.text,
            expression: d.expression ?? 'warm',
            sequence_order: i,
          })),
        );
      }
    }

    return res.status(200).json({ ok: true, id: profileId });
  }

  if (req.method === 'POST' && action === 'generate-claim-link') {
    const profileId = String(req.body?.profileId ?? '');
    if (!profileId) return res.status(400).json({ error: 'Missing profileId' });
    const rawToken = generateInviteToken();
    await supabase.from('gift_invitations').insert({
      recipient_id: profileId,
      invitation_type: 'profile_claim',
      token_hash: hashInviteToken(rawToken),
    });
    return res.status(200).json({ ok: true, inviteToken: rawToken });
  }

  return res.status(400).json({ error: 'Unsupported action' });
}
