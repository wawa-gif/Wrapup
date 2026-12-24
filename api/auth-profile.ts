import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { sanitizeUsername } from './_lib/normalize.js';
import { getClientIpKey, getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Database not configured' });

  // Zero-email account registration (bypasses Supabase free-tier 2 emails/hour SMTP limit)
  if (req.method === 'POST' && req.body?.action === 'register') {
    const clientKey = `signup:${getClientIpKey(req.headers)}`;
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from('lookup_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('client_key', clientKey)
      .gte('created_at', since);
    if ((count ?? 0) >= 10) {
      return res.status(429).json({ error: 'Too many sign-up attempts. Please wait a few minutes.' });
    }
    await supabase.from('lookup_attempts').insert({ client_key: clientKey });

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const displayName = String(req.body?.displayName ?? '').trim().slice(0, 64);

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    }

    const { error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: displayName ? { full_name: displayName } : undefined,
    });
    if (error) {
      if (/already|registered|exists/i.test(error.message)) {
        return res.status(409).json({
          error: 'An account with this email already exists. Try signing in instead.',
        });
      }
      return res.status(400).json({ error: error.message });
    }
    return res.status(201).json({ ok: true });
  }

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller) return res.status(401).json({ error: 'Unauthorized' });

  const profileId = String(caller.profile.id);

  if (req.method === 'GET') {
    const [{ data: aliases }, { data: prefs }] = await Promise.all([
      supabase.from('profile_aliases').select('alias').eq('profile_id', profileId),
      supabase.from('user_preferences').select('*').eq('profile_id', profileId).maybeSingle(),
    ]);

    return res.status(200).json({
      email: caller.email,
      profile: {
        id: profileId,
        authUserId: caller.authUserId,
        username: caller.profile.username ?? null,
        displayName: String(caller.profile.display_name ?? ''),
        avatarUrl: caller.profile.avatar_url ?? null,
        isAdmin: Boolean(caller.profile.is_admin),
        aliases: (aliases ?? []).map((a) => String(a.alias)),
        createdAt: String(caller.profile.created_at ?? ''),
        updatedAt: String(caller.profile.updated_at ?? ''),
      },
      preferences: prefs
        ? {
            masterVolume: Number(prefs.master_volume ?? 0.78),
            musicVolume: Number(prefs.music_volume ?? 0.55),
            sfxVolume: Number(prefs.sound_volume ?? 0.85),
            textSpeed: String(prefs.dialogue_speed ?? 'normal'),
            reducedMotion: Boolean(prefs.reduced_motion),
            skipCinematics: Boolean(prefs.skip_cinematics),
          }
        : null,
    });
  }

  if (req.method === 'PATCH') {
    const body = (req.body ?? {}) as {
      displayName?: string;
      username?: string;
      preferences?: {
        masterVolume?: number;
        musicVolume?: number;
        sfxVolume?: number;
        textSpeed?: string;
        reducedMotion?: boolean;
        skipCinematics?: boolean;
      };
    };

    if (body.displayName || body.username) {
      const updates: Record<string, unknown> = {};
      if (typeof body.displayName === 'string' && body.displayName.trim()) {
        updates.display_name = body.displayName.trim().slice(0, 64);
      }
      if (typeof body.username === 'string') {
        const cleaned = sanitizeUsername(body.username);
        if (cleaned) updates.username = cleaned;
      }
      if (Object.keys(updates).length > 0) {
        const { error } = await supabase.from('profiles').update(updates).eq('id', profileId);
        if (error) return res.status(409).json({ error: error.message });
      }
    }

    if (body.preferences) {
      const p = body.preferences;
      await supabase.from('user_preferences').upsert({
        profile_id: profileId,
        master_volume: typeof p.masterVolume === 'number' ? p.masterVolume : 0.78,
        music_volume: typeof p.musicVolume === 'number' ? p.musicVolume : 0.55,
        sound_volume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
        dialogue_speed: p.textSpeed ?? 'normal',
        reduced_motion: Boolean(p.reducedMotion),
        skip_cinematics: Boolean(p.skipCinematics),
      });
    }

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
