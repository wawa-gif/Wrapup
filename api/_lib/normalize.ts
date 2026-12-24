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
