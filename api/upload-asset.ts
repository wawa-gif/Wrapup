import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { classifyUploadedAsset } from './_lib/normalize.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Storage not configured' });

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller) return res.status(401).json({ error: 'Please sign in to upload files.' });

  const body = (req.body ?? {}) as {
    mode?: 'sign' | 'base64';
    fileName?: string;
    mimeType?: string;
    sizeBytes?: number;
    dataUrl?: string;
  };

  // Mode 1: Issue a short-lived signed upload URL so large videos/files upload directly to Supabase Storage.
  if (body.mode === 'sign') {
    const originalName = String(body.fileName ?? 'file').trim() || 'file';
    const mimeType = String(body.mimeType ?? 'application/octet-stream').trim() || 'application/octet-stream';
    const sizeBytes = Number(body.sizeBytes ?? 0);

    const rule = classifyUploadedAsset(originalName, mimeType);
    if (!rule.allowed) return res.status(400).json({ error: rule.error });
    if (Number.isFinite(sizeBytes) && sizeBytes > rule.maxBytes) {
      const mb = Math.round(rule.maxBytes / (1024 * 1024));
      return res.status(413).json({ error: `File exceeds the ${mb} MB limit for ${rule.assetType} uploads.` });
    }

    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${String(caller.profile.id)}/${Date.now()}_${safeName}`;

    const { data: uploadData, error: signErr } = await supabase.storage
      .from('gift-media')
      .createSignedUploadUrl(storagePath);
    if (signErr || !uploadData?.signedUrl) {
      return res.status(500).json({ error: signErr?.message ?? 'Could not prepare upload URL.' });
    }

    const { data: signed } = await supabase.storage.from('gift-media').createSignedUrl(storagePath, 60 * 60);

    return res.status(200).json({
      storagePath,
      signedUrl: signed?.signedUrl ?? null,
      uploadUrl: uploadData.signedUrl,
      token: uploadData.token,
      assetType: rule.assetType,
      fileName: originalName,
      mimeType,
      sizeBytes: Number.isFinite(sizeBytes) && sizeBytes > 0 ? sizeBytes : undefined,
    });
  }

  // Mode 2: Backward-compatible small base64 dataUrl upload.
  const match = String(body.dataUrl ?? '').match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return res.status(400).json({ error: 'Invalid upload data.' });

  const originalName = String(body.fileName ?? 'asset').trim() || 'asset';
  const mime = match[1].toLowerCase();
  const rule = classifyUploadedAsset(originalName, mime);
  if (!rule.allowed) return res.status(400).json({ error: rule.error });

  const buf = Buffer.from(match[2], 'base64');
  if (buf.byteLength > rule.maxBytes) {
    const mb = Math.round(rule.maxBytes / (1024 * 1024));
    return res.status(413).json({ error: `File exceeds the ${mb} MB limit for ${rule.assetType} uploads.` });
  }

  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${String(caller.profile.id)}/${Date.now()}_${safeName}`;

  const { error } = await supabase.storage
    .from('gift-media')
    .upload(storagePath, buf, { contentType: mime, upsert: false });
  if (error) return res.status(500).json({ error: error.message });

  const { data: signed } = await supabase.storage.from('gift-media').createSignedUrl(storagePath, 60 * 60);

  return res.status(200).json({
    storagePath,
    signedUrl: signed?.signedUrl ?? null,
    assetType: rule.assetType,
    fileName: originalName,
    mimeType: mime,
    sizeBytes: buf.byteLength,
  });
}
