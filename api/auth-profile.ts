import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { sanitizeUsername } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Database not configured' });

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
