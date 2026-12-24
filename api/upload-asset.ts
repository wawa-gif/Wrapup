import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAuthenticatedCaller } from './_lib/auth.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

const ALLOWED_TYPES: Record<string, { assetType: 'image' | 'video' | 'audio'; maxBytes: number }> = {
  'image/jpeg': { assetType: 'image', maxBytes: 8 * 1024 * 1024 },
  'image/png': { assetType: 'image', maxBytes: 8 * 1024 * 1024 },
  'image/webp': { assetType: 'image', maxBytes: 8 * 1024 * 1024 },
  'image/gif': { assetType: 'image', maxBytes: 8 * 1024 * 1024 },
  'audio/mpeg': { assetType: 'audio', maxBytes: 15 * 1024 * 1024 },
  'audio/wav': { assetType: 'audio', maxBytes: 15 * 1024 * 1024 },
  'audio/mp4': { assetType: 'audio', maxBytes: 15 * 1024 * 1024 },
  'audio/ogg': { assetType: 'audio', maxBytes: 15 * 1024 * 1024 },
  'video/mp4': { assetType: 'video', maxBytes: 40 * 1024 * 1024 },
  'video/webm': { assetType: 'video', maxBytes: 40 * 1024 * 1024 },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseAdmin();
  if (!supabase) return res.status(503).json({ error: 'Storage not configured' });

  const caller = await resolveAuthenticatedCaller(req, supabase);
  if (!caller) return res.status(401).json({ error: 'Please sign in to upload media.' });

  const { fileName, dataUrl } = (req.body ?? {}) as { fileName?: string; dataUrl?: string };
  const match = String(dataUrl ?? '').match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return res.status(400).json({ error: 'Invalid upload data.' });

  const mime = match[1].toLowerCase();
  const rule = ALLOWED_TYPES[mime];
  if (!rule) return res.status(400).json({ error: `Unsupported media type: ${mime}` });

  const buf = Buffer.from(match[2], 'base64');
  if (buf.byteLength > rule.maxBytes) {
    return res.status(413).json({ error: 'File exceeds allowed size limit.' });
  }

  const safeName = String(fileName ?? 'asset').replace(/[^a-zA-Z0-9._-]/g, '_');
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
  });
}
