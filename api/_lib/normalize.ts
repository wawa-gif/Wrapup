import crypto from 'node:crypto';

/** Normalize visitor/recipient names or aliases: trim, collapse spaces, lowercase, strip diacritics. */
export function normalizeName(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function buildNormalizedAliases(fullName: string, displayName: string, nicknames: string[]): string[] {
  const set = new Set<string>();
  const add = (v?: string) => {
    if (!v) return;
    const n = normalizeName(v);
    if (n) set.add(n);
  };
  add(fullName);
  add(displayName);
  for (const nick of nicknames) add(nick);
  return Array.from(set);
}

/** Deterministic salted SHA-256 PIN hash for safe backend verification. */
export function hashPin(pin: string): string {
  const salt = process.env.WRAPUP_SESSION_SECRET || 'wrapup-pin-salt-v1';
  return crypto.createHash('sha256').update(`${salt}:${pin.trim()}`).digest('hex');
}

export function verifyPinHash(pin: string, expectedHash: string | null | undefined): boolean {
  if (!expectedHash) return true;
  const actual = Buffer.from(hashPin(pin), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/** Unguessable invitation token generator + SHA-256 storage hash. */
export function generateInviteToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function hashInviteToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

/** Sign a short-lived HMAC access token tying mark-opened/leave-message to a verified profile/invitation. */
export function signRecipientToken(recipientId: string, scope = 'recipient'): string {
  const secret = process.env.WRAPUP_SESSION_SECRET || 'wrapup-dev-hmac-secret';
  const payload = `${recipientId}.${scope}.${Date.now()}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyRecipientToken(token: string | undefined, expectedId?: string | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4 && parts.length !== 3) return null;
  const id = parts[0];
  const ts = parts.length === 4 ? parts[2] : parts[1];
  const sig = parts.length === 4 ? parts[3] : parts[2];
  if (expectedId && id !== expectedId) return null;
  const ageMs = Date.now() - Number(ts);
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > 1000 * 60 * 60 * 12) return null;
  const secret = process.env.WRAPUP_SESSION_SECRET || 'wrapup-dev-hmac-secret';
  const payload = parts.length === 4 ? `${id}.${parts[1]}.${ts}` : `${id}.${ts}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(sig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return id;
}

export function sanitizeUsername(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

export type UploadedAssetType = 'image' | 'video' | 'audio' | 'document' | 'file';

export type AssetClassification =
  | { allowed: true; assetType: UploadedAssetType; maxBytes: number }
  | { allowed: false; error: string };

const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.dll',
  '.sh', '.ps1', '.vbs', '.js', '.mjs', '.cjs',
  '.html', '.htm', '.xhtml', '.svg',
  '.jar', '.app', '.dmg',
]);

const BLOCKED_MIMES = new Set([
  'text/html',
  'application/javascript',
  'text/javascript',
  'image/svg+xml',
  'application/x-msdownload',
  'application/x-sh',
]);

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.avif', '.bmp']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.mkv', '.ogv']);
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.aac', '.flac']);
const DOC_EXTS = new Set(['.pdf', '.txt', '.md', '.rtf', '.doc', '.docx', '.odt', '.pages']);
const DOC_MIMES = new Set(['application/pdf', 'text/plain', 'text/markdown']);

/** Classify uploaded gift files and block dangerous executable / active-HTML types. */
export function classifyUploadedAsset(fileName: string, mimeType: string): AssetClassification {
  const cleanName = String(fileName ?? '').trim().toLowerCase();
  const dotIdx = cleanName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? cleanName.slice(dotIdx) : '';
  const mime = String(mimeType ?? '').split(';')[0].trim().toLowerCase();

  if (BLOCKED_EXTENSIONS.has(ext) || BLOCKED_MIMES.has(mime)) {
    return {
      allowed: false,
      error: `For safety, ${ext || mime} files cannot be uploaded. Try PDF, DOCX, TXT, image, video, audio, or ZIP instead.`,
    };
  }

  if (mime.startsWith('image/') || IMAGE_EXTS.has(ext)) {
    return { allowed: true, assetType: 'image', maxBytes: 25 * 1024 * 1024 };
  }
  if (mime.startsWith('video/') || VIDEO_EXTS.has(ext)) {
    return { allowed: true, assetType: 'video', maxBytes: 100 * 1024 * 1024 };
  }
  if (mime.startsWith('audio/') || AUDIO_EXTS.has(ext)) {
    return { allowed: true, assetType: 'audio', maxBytes: 40 * 1024 * 1024 };
  }
  if (DOC_MIMES.has(mime) || DOC_EXTS.has(ext)) {
    return { allowed: true, assetType: 'document', maxBytes: 25 * 1024 * 1024 };
  }
  return { allowed: true, assetType: 'file', maxBytes: 50 * 1024 * 1024 };
}
