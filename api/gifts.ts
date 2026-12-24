import type { VercelRequest, VercelResponse } from '@vercel/node';
import { hydrateSocialGift, resolveAuthenticatedCaller } from './_lib/auth.js';
import { generateInviteToken, hashInviteToken, hashPin, normalizeName } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Database not configured' });

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller) return res.status(401).json({ error: 'Unauthorized' });

  const callerProfileId = String(caller.profile.id);

  // --- GET: My Gifts (Received + Sent) ---
  if (req.method === 'GET') {
    const [{ data: receivedRows }, { data: sentRows }] = await Promise.all([
      supabase.from('gifts').select('*').eq('recipient_id', callerProfileId).order('created_at', { ascending: false }),
      supabase.from('gifts').select('*').eq('sender_id', callerProfileId).order('created_at', { ascending: false }),
    ]);

    const received = [];
    for (const row of (receivedRows ?? []) as Array<Record<string, unknown>>) {
      received.push(await hydrateSocialGift(supabase, row, { viewerRole: 'recipient' }));
    }

    const sent = [];
    for (const row of (sentRows ?? []) as Array<Record<string, unknown>>) {
      sent.push(await hydrateSocialGift(supabase, row, { viewerRole: 'sender' }));
    }

    return res.status(200).json({ received, sent });
  }

  // --- POST: Send a Gift (existing recipient OR new unclaimed private invitation profile) ---
  if (req.method === 'POST') {
    const body = (req.body ?? {}) as {
      recipientMode?: 'existing' | 'new';
      recipientProfileId?: string;
      recipientDisplayName?: string;
      recipientAliases?: string[];
      giftType?: string;
      title?: string;
      description?: string;
      message?: string;
      payload?: Record<string, unknown>;
      assets?: Array<{
        assetType: string;
        storagePath: string;
        fileName?: string;
        mimeType?: string;
        sizeBytes?: number;
        caption?: string;
        displayOrder?: number;
      }>;
      wrapping?: { paperColor?: string; ribbonColor?: string; pattern?: string };
      isAnonymous?: boolean;
      deliveryDate?: string | null;
      pin?: string;
    };

    const title = String(body.title ?? '').trim().slice(0, 120);
    if (!title) return res.status(400).json({ error: 'Gift title is required.' });

    let recipientId = body.recipientProfileId ? String(body.recipientProfileId) : '';

    if (body.recipientMode === 'new' || !recipientId) {
      const displayName = String(body.recipientDisplayName ?? '').trim().slice(0, 64);
      if (!displayName) return res.status(400).json({ error: 'Recipient name is required.' });

      const { data: createdProf, error: pErr } = await supabase
        .from('profiles')
        .insert({ display_name: displayName })
        .select('*')
        .single();
      if (pErr || !createdProf) return res.status(500).json({ error: 'Could not create recipient profile.' });
      recipientId = String(createdProf.id);

      const aliasSet = new Set([displayName, ...(body.recipientAliases ?? []).map((a) => String(a).trim()).filter(Boolean)]);
      for (const alias of aliasSet) {
        const norm = normalizeName(alias);
        if (!norm) continue;
        await supabase.from('profile_aliases').insert({
          profile_id: recipientId,
          alias,
          normalized_alias: norm,
        });
      }
    }

    const { data: inserted, error: gErr } = await supabase
      .from('gifts')
      .insert({
        sender_id: callerProfileId,
        recipient_id: recipientId,
        title,
        description: String(body.description ?? '').trim().slice(0, 280),
        message: String(body.message ?? '').trim().slice(0, 5000),
        gift_type: String(body.giftType ?? 'letter'),
        gift_payload: body.payload ?? {},
        wrapping_style: body.wrapping?.pattern ?? 'stars',
        paper_color: body.wrapping?.paperColor ?? '#7F312C',
        ribbon_color: body.wrapping?.ribbonColor ?? '#E8BA7C',
        is_anonymous: Boolean(body.isAnonymous),
        pin_hash: body.pin && body.pin.trim() ? hashPin(body.pin) : null,
        delivery_date: body.deliveryDate ? String(body.deliveryDate).slice(0, 10) : null,
        status: 'wrapped',
      })
      .select('*')
      .single();

    if (gErr || !inserted) return res.status(500).json({ error: 'Could not save gift.' });
    const giftId = String(inserted.id);

    if (Array.isArray(body.assets) && body.assets.length > 0) {
      await supabase.from('gift_assets').insert(
        body.assets.map((a, idx) => ({
          gift_id: giftId,
          asset_type: a.assetType,
          storage_path: a.storagePath,
          file_name: a.fileName ?? null,
          mime_type: a.mimeType ?? null,
          size_bytes: a.sizeBytes ?? null,
          caption: a.caption ?? null,
          display_order: a.displayOrder ?? idx,
        })),
      );
    }

    // Generate secure unguessable private gift invitation link
    const rawToken = generateInviteToken();
    await supabase.from('gift_invitations').insert({
      gift_id: giftId,
      recipient_id: recipientId,
      invitation_type: 'gift',
      token_hash: hashInviteToken(rawToken),
    });

    const hydrated = await hydrateSocialGift(supabase, inserted as Record<string, unknown>, { viewerRole: 'sender' });
    return res.status(201).json({
      gift: hydrated,
      inviteToken: rawToken,
    });
  }

  // --- PATCH: Edit unopened sent gift ---
  if (req.method === 'PATCH') {
    const body = (req.body ?? {}) as {
      id?: string;
      title?: string;
      description?: string;
      message?: string;
      giftType?: string;
      payload?: Record<string, unknown>;
      assets?: Array<{
        assetType: string;
        storagePath: string;
        fileName?: string;
        mimeType?: string;
        sizeBytes?: number;
        caption?: string;
        displayOrder?: number;
      }>;
      wrapping?: { paperColor?: string; ribbonColor?: string; pattern?: string };
      isAnonymous?: boolean;
      deliveryDate?: string | null;
    };
    if (!body.id) return res.status(400).json({ error: 'Missing gift id.' });

    const { data: existing } = await supabase.from('gifts').select('*').eq('id', body.id).maybeSingle();
    if (!existing) return res.status(404).json({ error: 'Gift not found.' });
    if (String(existing.sender_id) !== callerProfileId && !Boolean(caller.profile.is_admin)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (existing.opened_at) {
      return res.status(409).json({ error: 'This gift has already been opened and can no longer be edited.' });
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.title === 'string') updates.title = body.title.trim().slice(0, 120);
    if (typeof body.description === 'string') updates.description = body.description.trim().slice(0, 280);
    if (typeof body.message === 'string') updates.message = body.message.trim().slice(0, 5000);
    if (typeof body.giftType === 'string') updates.gift_type = body.giftType;
    if (body.payload) updates.gift_payload = body.payload;
    if (body.wrapping) {
      if (body.wrapping.pattern) updates.wrapping_style = body.wrapping.pattern;
      if (body.wrapping.paperColor) updates.paper_color = body.wrapping.paperColor;
      if (body.wrapping.ribbonColor) updates.ribbon_color = body.wrapping.ribbonColor;
    }
    if (typeof body.isAnonymous === 'boolean') updates.is_anonymous = body.isAnonymous;
    if (body.deliveryDate !== undefined) updates.delivery_date = body.deliveryDate || null;

    const { data: updated, error } = await supabase.from('gifts').update(updates).eq('id', body.id).select('*').single();
    if (error || !updated) return res.status(500).json({ error: 'Could not update gift.' });

    if (Array.isArray(body.assets)) {
      await supabase.from('gift_assets').delete().eq('gift_id', body.id);
      if (body.assets.length > 0) {
        await supabase.from('gift_assets').insert(
          body.assets.map((a, idx) => ({
            gift_id: body.id,
            asset_type: a.assetType,
            storage_path: a.storagePath,
            file_name: a.fileName ?? null,
            mime_type: a.mimeType ?? null,
            size_bytes: a.sizeBytes ?? null,
            caption: a.caption ?? null,
            display_order: a.displayOrder ?? idx,
          })),
        );
      }
    }

    return res.status(200).json({
      gift: await hydrateSocialGift(supabase, updated as Record<string, unknown>, { viewerRole: 'sender' }),
    });
  }

  // --- DELETE: Remove unopened sent gift ---
  if (req.method === 'DELETE') {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    if (!id) return res.status(400).json({ error: 'Missing gift id.' });
    const { data: existing } = await supabase.from('gifts').select('*').eq('id', id).maybeSingle();
    if (!existing) return res.status(404).json({ error: 'Gift not found.' });
    if (String(existing.sender_id) !== callerProfileId && !Boolean(caller.profile.is_admin)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (existing.opened_at) return res.status(409).json({ error: 'Cannot delete an already opened gift.' });
    await supabase.from('gifts').delete().eq('id', id);
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
