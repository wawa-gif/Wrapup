/**
 * Local Vite dev server middleware implementing the full WrapUp social gifting API.
 * Runs exclusively in Node during `npm run dev` — NEVER bundled into client JS.
 *
 * Initial seed contains ONLY the 4 required initial recipient profiles and aliases:
 *   • Chelsea: Chelsea, Che, Chloe, Chels
 *   • Raeka:   Raeka, vyrae, Rika
 *   • Paul:    Paul, Pao, Siopao
 *   • Ram:     Ram, Miguel, Liwanag
 *   • Michyla: Michyla, Mio, Mich, Wiennie
 * Zero gifts or personal messages are hardcoded — configure them in /admin or via Send a Gift!
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import {
  classifyUploadedAsset,
  generateInviteToken,
  hashInviteToken,
  hashPin,
  normalizeName,
  sanitizeUsername,
  signRecipientToken,
  verifyPinHash,
  verifyRecipientToken,
} from '../api/_lib/normalize';

interface LocalProfile {
  id: string;
  authUserId: string | null;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

interface LocalAlias {
  id: string;
  profileId: string;
  alias: string;
  normalizedAlias: string;
}

interface LocalAsset {
  id: string;
  giftId: string;
  assetType: 'image' | 'video' | 'audio' | 'document' | 'file';
  storagePath: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  caption?: string;
  displayOrder: number;
}

interface LocalGift {
  id: string;
  senderId: string | null;
  recipientId: string;
  title: string;
  description: string;
  message: string;
  giftType: string;
  payload: Record<string, unknown>;
  wrappingStyle: string;
  paperColor: string;
  ribbonColor: string;
  isAnonymous: boolean;
  pinHash: string | null;
  status: 'draft' | 'wrapped' | 'delivered' | 'opened';
  deliveryDate: string | null;
  createdAt: string;
  openedAt: string | null;
  updatedAt: string;
}

interface LocalInvitation {
  id: string;
  giftId: string | null;
  recipientId: string;
  invitationType: 'gift' | 'profile_claim';
  tokenHash: string;
  rawTokenHint?: string; // stored only in local dev file so senders can copy links in My Gifts
  expiresAt: string | null;
  claimedAt: string | null;
  createdAt: string;
}

interface LocalDialogue {
  id: string;
  recipientId: string;
  giftId: string | null;
  dialogueText: string;
  sequenceOrder: number;
  expression: string;
}

interface LocalPreferences {
  profileId: string;
  masterVolume: number;
  musicVolume: number;
  soundVolume: number;
  dialogueSpeed: string;
  reducedMotion: boolean;
  skipCinematics: boolean;
  updatedAt: string;
}

interface LocalMessage {
  id: string;
  recipientId: string | null;
  senderName: string;
  message: string;
  createdAt: string;
}

interface LocalAuthUser {
  id: string;
  email: string;
}

interface LocalStore {
  profiles: LocalProfile[];
  aliases: LocalAlias[];
  gifts: LocalGift[];
  assets: LocalAsset[];
  invitations: LocalInvitation[];
  dialogue: LocalDialogue[];
  preferences: LocalPreferences[];
  messages: LocalMessage[];
  authUsers: LocalAuthUser[];
}

const DATA_FILE = path.resolve(process.cwd(), '.wrapup-local-data.json');
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const ADMIN_PASSWORD = process.env.WRAPUP_LOCAL_ADMIN_PASSWORD || 'northpole';
const ADMIN_TOKENS = new Set<string>();
const USER_TOKENS = new Map<string, LocalAuthUser>();
const RATE_BUCKETS = new Map<string, number[]>();

function makeInitialSeed(): LocalStore {
  const now = new Date().toISOString();
  const initialDefs = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      username: 'chelsea',
      displayName: 'Chelsea',
      aliases: ['Chelsea', 'Che', 'Chloe', 'Chels'],
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      username: 'raeka',
      displayName: 'Raeka',
      aliases: ['Raeka', 'vyrae', 'Rika'],
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      username: 'paul',
      displayName: 'Paul',
      aliases: ['Paul', 'Pao', 'Siopao'],
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      username: 'ram',
      displayName: 'Ram',
      aliases: ['Ram', 'Miguel', 'Liwanag'],
    },
    {
      id: '11111111-1111-4111-8111-111111111105',
      username: 'michyla',
      displayName: 'Michyla',
      aliases: ['Michyla', 'Mio', 'Mich', 'Wiennie'],
    },
  ];

  const profiles: LocalProfile[] = [];
  const aliases: LocalAlias[] = [];
  for (const def of initialDefs) {
    profiles.push({
      id: def.id,
      authUserId: null,
      username: def.username,
      displayName: def.displayName,
      avatarUrl: null,
      isAdmin: false,
      createdAt: now,
      updatedAt: now,
    });
    for (const a of def.aliases) {
      aliases.push({
        id: crypto.randomUUID(),
        profileId: def.id,
        alias: a,
        normalizedAlias: normalizeName(a),
      });
    }
  }

  return {
    profiles,
    aliases,
    gifts: [], // Zero hardcoded gifts!
    assets: [],
    invitations: [],
    dialogue: [],
    preferences: [],
    messages: [],
    authUsers: [],
  };
}

function loadStore(): LocalStore {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const seed = makeInitialSeed();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<LocalStore>;
    // Upgrade legacy v1 local file seamlessly
    if (!Array.isArray(parsed.profiles)) {
      const seed = makeInitialSeed();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    return {
      profiles: parsed.profiles,
      aliases: parsed.aliases ?? [],
      gifts: parsed.gifts ?? [],
      assets: parsed.assets ?? [],
      invitations: parsed.invitations ?? [],
      dialogue: parsed.dialogue ?? [],
      preferences: parsed.preferences ?? [],
      messages: parsed.messages ?? [],
      authUsers: parsed.authUsers ?? [],
    };
  } catch {
    return makeInitialSeed();
  }
}

function saveStore(store: LocalStore): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 48 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function readRawBody(req: IncomingMessage, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('File exceeds allowed size limit.'));
        req.destroy();
        return;
      }
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function checkRateLimit(req: IncomingMessage): boolean {
  const ip = req.socket.remoteAddress || 'local';
  const now = Date.now();
  const recent = (RATE_BUCKETS.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 120) return false;
  recent.push(now);
  RATE_BUCKETS.set(ip, recent);
  return true;
}

function getCallerUser(req: IncomingMessage): LocalAuthUser | null {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  const tok = h.slice(7).trim();
  return USER_TOKENS.get(tok) ?? null;
}

function ensureProfileForAuthUser(store: LocalStore, user: LocalAuthUser, displayNameHint?: string): LocalProfile {
  let prof = store.profiles.find((p) => p.authUserId === user.id);
  if (!prof) {
    const now = new Date().toISOString();
    prof = {
      id: crypto.randomUUID(),
      authUserId: user.id,
      username: sanitizeUsername(user.email.split('@')[0]) || null,
      displayName: (displayNameHint || user.email.split('@')[0] || 'Traveler').slice(0, 64),
      avatarUrl: null,
      isAdmin: false,
      createdAt: now,
      updatedAt: now,
    };
    store.profiles.push(prof);
    store.aliases.push({
      id: crypto.randomUUID(),
      profileId: prof.id,
      alias: prof.displayName,
      normalizedAlias: normalizeName(prof.displayName),
    });
    saveStore(store);
  }
  return prof;
}

function hydrateGift(store: LocalStore, g: LocalGift, viewerRole: 'recipient' | 'sender' | 'admin') {
  const senderProf = g.senderId ? store.profiles.find((p) => p.id === g.senderId) : null;
  const recProf = store.profiles.find((p) => p.id === g.recipientId);
  const assets = store.assets
    .filter((a) => a.giftId === g.id)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((a) => ({
      id: a.id,
      assetType: a.assetType,
      storagePath: a.storagePath,
      signedUrl: a.storagePath,
      fileName: a.fileName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      caption: a.caption,
      displayOrder: a.displayOrder,
    }));

  const isLockedByDate =
    viewerRole === 'recipient' &&
    Boolean(g.deliveryDate) &&
    new Date(`${g.deliveryDate}T00:00:00Z`).getTime() > Date.now();

  const inv = viewerRole !== 'recipient'
    ? store.invitations.find((i) => i.giftId === g.id && i.rawTokenHint)
    : undefined;

  return {
    id: g.id,
    senderId: viewerRole === 'recipient' && g.isAnonymous ? null : g.senderId,
    senderName:
      viewerRole === 'recipient' && g.isAnonymous
        ? 'A Secret Friend'
        : senderProf?.displayName ?? "Santa's Workshop",
    recipientId: g.recipientId,
    recipientDisplayName: viewerRole !== 'recipient' ? recProf?.displayName : undefined,
    title: g.title,
    description: isLockedByDate ? 'Sealed until delivery day.' : g.description,
    message: isLockedByDate ? '' : g.message,
    giftType: g.giftType,
    payload: isLockedByDate ? {} : g.payload,
    assets: isLockedByDate ? [] : assets,
    wrapping: {
      paperColor: g.paperColor,
      ribbonColor: g.ribbonColor,
      tagColor: '#F0EBDF',
      pattern: g.wrappingStyle,
    },
    isAnonymous: g.isAnonymous,
    hasPin: Boolean(g.pinHash),
    status: g.status,
    deliveryDate: g.deliveryDate,
    isLockedByDate,
    createdAt: g.createdAt,
    openedAt: g.openedAt,
    inviteToken: inv?.rawTokenHint,
  };
}

function isAuthedAdmin(req: IncomingMessage): boolean {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return false;
  return ADMIN_TOKENS.has(h.slice(7).trim());
}

export function localApiPlugin(): Plugin {
  return {
    name: 'wrapup-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();

        try {
          const store = loadStore();

          // --- LOCAL AUTH (email sign-in mock for dev cross-device testing) ---
          if (url.pathname === '/api/local-auth/sign-in' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const email = String(body.email ?? '').trim().toLowerCase();
            if (!email || !email.includes('@')) {
              return sendJson(res, 400, { error: 'Please enter a valid email address.' });
            }
            let user = store.authUsers.find((u) => u.email === email);
            if (!user) {
              user = { id: `local-user-${crypto.randomUUID()}`, email };
              store.authUsers.push(user);
              saveStore(store);
            }
            ensureProfileForAuthUser(store, user, typeof body.displayName === 'string' ? body.displayName : undefined);
            const token = crypto.randomBytes(24).toString('hex');
            USER_TOKENS.set(token, user);
            return sendJson(res, 200, { ok: true, token, email: user.email });
          }

          if (url.pathname === '/api/local-auth/sign-out' && req.method === 'POST') {
            const h = req.headers.authorization || '';
            if (h.startsWith('Bearer ')) USER_TOKENS.delete(h.slice(7).trim());
            return sendJson(res, 200, { ok: true });
          }

          // --- AUTH PROFILE & SYNCED PREFERENCES ---
          if (url.pathname === '/api/auth-profile') {
            const user = getCallerUser(req);
            if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
            const prof = ensureProfileForAuthUser(store, user);

            if (req.method === 'GET') {
              const aliases = store.aliases.filter((a) => a.profileId === prof.id).map((a) => a.alias);
              const prefs = store.preferences.find((p) => p.profileId === prof.id);
              return sendJson(res, 200, {
                email: user.email,
                profile: { ...prof, aliases },
                preferences: prefs
                  ? {
                      masterVolume: prefs.masterVolume,
                      musicVolume: prefs.musicVolume,
                      sfxVolume: prefs.soundVolume,
                      textSpeed: prefs.dialogueSpeed,
                      reducedMotion: prefs.reducedMotion,
                      skipCinematics: prefs.skipCinematics,
                    }
                  : null,
              });
            }

            if (req.method === 'PATCH') {
              const body = await readJsonBody(req);
              if (typeof body.displayName === 'string' && body.displayName.trim()) {
                prof.displayName = body.displayName.trim().slice(0, 64);
                prof.updatedAt = new Date().toISOString();
              }
              if (typeof body.username === 'string') {
                const clean = sanitizeUsername(body.username);
                if (clean) {
                  const taken = store.profiles.some((p) => p.id !== prof.id && p.username?.toLowerCase() === clean);
                  if (taken) return sendJson(res, 409, { error: 'Username already taken.' });
                  prof.username = clean;
                }
              }
              if (body.preferences && typeof body.preferences === 'object') {
                const p = body.preferences as Record<string, unknown>;
                let existing = store.preferences.find((x) => x.profileId === prof.id);
                if (!existing) {
                  existing = {
                    profileId: prof.id,
                    masterVolume: 0.78,
                    musicVolume: 0.55,
                    soundVolume: 0.85,
                    dialogueSpeed: 'normal',
                    reducedMotion: false,
                    skipCinematics: false,
                    updatedAt: new Date().toISOString(),
                  };
                  store.preferences.push(existing);
                }
                if (typeof p.masterVolume === 'number') existing.masterVolume = p.masterVolume;
                if (typeof p.musicVolume === 'number') existing.musicVolume = p.musicVolume;
                if (typeof p.sfxVolume === 'number') existing.soundVolume = p.sfxVolume;
                if (typeof p.textSpeed === 'string') existing.dialogueSpeed = p.textSpeed;
                if (typeof p.reducedMotion === 'boolean') existing.reducedMotion = p.reducedMotion;
                if (typeof p.skipCinematics === 'boolean') existing.skipCinematics = p.skipCinematics;
                existing.updatedAt = new Date().toISOString();
              }
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }
          }

          // --- RECIPIENT VERIFICATION (strict privacy: no name-guess leaks!) ---
          if (url.pathname === '/api/verify-recipient' && req.method === 'POST') {
            if (!checkRateLimit(req)) {
              return sendJson(res, 429, { found: false, rateLimited: true, message: 'Please wait a moment.' });
            }
            const body = await readJsonBody(req);
            const caller = getCallerUser(req);
            const callerProf = caller ? ensureProfileForAuthUser(store, caller) : null;

            let target: LocalProfile | undefined;
            let authorizedByInvite = false;
            let inviteTokenForClaim: string | undefined;

            if (body.mode === 'self' && callerProf) {
              target = callerProf;
            } else if (typeof body.inviteToken === 'string' && body.inviteToken.trim()) {
              const hash = hashInviteToken(body.inviteToken);
              const inv = store.invitations.find((i) => i.tokenHash === hash);
              if (!inv) return sendJson(res, 200, { found: false });
              if (inv.expiresAt && new Date(inv.expiresAt).getTime() < Date.now()) {
                return sendJson(res, 200, { found: false, message: 'This invitation link has expired.' });
              }
              target = store.profiles.find((p) => p.id === inv.recipientId);
              if (!target) return sendJson(res, 200, { found: false });
              authorizedByInvite = true;
              inviteTokenForClaim = body.inviteToken.trim();
            } else if (typeof body.name === 'string' && body.name.trim()) {
              const norm = normalizeName(body.name);
              const matches = Array.from(
                new Set(store.aliases.filter((a) => a.normalizedAlias === norm).map((a) => a.profileId)),
              );
              if (matches.length === 0) return sendJson(res, 200, { found: false });
              if (matches.length > 1) {
                return sendJson(res, 200, {
                  found: true,
                  ambiguous: true,
                  message: 'Multiple people share that name. Please sign in or use your private invitation link.',
                });
              }
              const prof = store.profiles.find((p) => p.id === matches[0]);
              if (!prof) return sendJson(res, 200, { found: false });

              const isOwner = Boolean(callerProf && callerProf.id === prof.id);
              if (!isOwner) {
                const pinGift = store.gifts.find((g) => g.recipientId === prof.id && g.pinHash);
                const pin = typeof body.pin === 'string' ? body.pin : '';
                if (pin && pinGift?.pinHash && verifyPinHash(pin, pinGift.pinHash) && !prof.authUserId) {
                  target = prof;
                } else {
                  return sendJson(res, 200, {
                    found: true,
                    requiresVerification: true,
                    displayName: prof.displayName,
                    isClaimed: Boolean(prof.authUserId),
                    hasPin: Boolean(pinGift),
                    pinError: Boolean(pin),
                  });
                }
              } else {
                target = prof;
              }
            }

            if (!target) return sendJson(res, 200, { found: false });

            const gifts = store.gifts
              .filter((g) => g.recipientId === target!.id)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((g) => hydrateGift(store, g, 'recipient'));

            const diag = store.dialogue
              .filter((d) => d.recipientId === target!.id)
              .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
              .map((d) => ({ text: d.dialogueText, expression: d.expression }));

            return sendJson(res, 200, {
              found: true,
              requiresVerification: false,
              recipient: {
                id: target.id,
                displayName: target.displayName,
                fullName: target.displayName,
                isClaimed: Boolean(target.authUserId),
                canClaimProfile: authorizedByInvite && !target.authUserId,
                accessToken: signRecipientToken(target.id, authorizedByInvite ? 'invite' : 'auth'),
                inviteToken: inviteTokenForClaim,
                santaDialogue: diag,
                gifts,
                letter: {
                  dateLabel: 'Christmas & New Year',
                  greeting: `Dear ${target.displayName},`,
                  paragraphs:
                    gifts.length > 0
                      ? gifts.filter((g) => g.message).map((g) => g.message)
                      : ["Thank you for stopping by Santa's cabin tonight."],
                  signature: 'Wrapped with love.',
                },
              },
            });
          }

          // --- CLAIM PROFILE ---
          if (url.pathname === '/api/claim-profile' && req.method === 'POST') {
            const caller = getCallerUser(req);
            if (!caller) return sendJson(res, 401, { error: 'Please sign in first.' });
            const body = await readJsonBody(req);
            const rawToken = String(body.inviteToken ?? '').trim();
            if (!rawToken) return sendJson(res, 400, { error: 'Missing inviteToken.' });

            const inv = store.invitations.find((i) => i.tokenHash === hashInviteToken(rawToken));
            if (!inv) return sendJson(res, 404, { error: 'Invitation not found.' });
            const target = store.profiles.find((p) => p.id === inv.recipientId);
            if (!target) return sendJson(res, 404, { error: 'Profile not found.' });
            if (target.authUserId && target.authUserId !== caller.id) {
              return sendJson(res, 409, { error: 'This profile has already been claimed by another account.' });
            }

            // Release any temporary profile previously attached to this auth user
            for (const p of store.profiles) {
              if (p.authUserId === caller.id && p.id !== target.id) p.authUserId = null;
            }
            target.authUserId = caller.id;
            target.updatedAt = new Date().toISOString();
            inv.claimedAt = new Date().toISOString();
            saveStore(store);

            return sendJson(res, 200, { ok: true, profileId: target.id, displayName: target.displayName });
          }

          // --- SAFE RECIPIENT LOOKUP (exact @username or invite code only) ---
          if (url.pathname === '/api/recipient-lookup' && req.method === 'POST') {
            const caller = getCallerUser(req);
            if (!caller) return sendJson(res, 401, { error: 'Please sign in first.' });
            const body = await readJsonBody(req);
            if (typeof body.username === 'string' && body.username.trim()) {
              const clean = sanitizeUsername(body.username);
              const prof = store.profiles.find((p) => p.username?.toLowerCase() === clean);
              if (!prof) return sendJson(res, 200, { found: false });
              return sendJson(res, 200, {
                found: true,
                recipient: { id: prof.id, displayName: prof.displayName, username: prof.username },
              });
            }
            if (typeof body.inviteCode === 'string' && body.inviteCode.trim()) {
              const inv = store.invitations.find((i) => i.tokenHash === hashInviteToken(String(body.inviteCode)));
              if (!inv) return sendJson(res, 200, { found: false });
              const prof = store.profiles.find((p) => p.id === inv.recipientId);
              if (!prof) return sendJson(res, 200, { found: false });
              return sendJson(res, 200, {
                found: true,
                recipient: { id: prof.id, displayName: prof.displayName, username: prof.username },
              });
            }
            return sendJson(res, 200, { found: false });
          }

          // --- SOCIAL GIFTS CRUD (My Gifts + Send a Gift) ---
          if (url.pathname === '/api/gifts') {
            const caller = getCallerUser(req);
            if (!caller) return sendJson(res, 401, { error: 'Unauthorized' });
            const callerProf = ensureProfileForAuthUser(store, caller);

            if (req.method === 'GET') {
              const received = store.gifts
                .filter((g) => g.recipientId === callerProf.id)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((g) => hydrateGift(store, g, 'recipient'));
              const sent = store.gifts
                .filter((g) => g.senderId === callerProf.id)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((g) => hydrateGift(store, g, 'sender'));
              return sendJson(res, 200, { received, sent });
            }

            if (req.method === 'POST') {
              const body = await readJsonBody(req);
              const title = String(body.title ?? '').trim().slice(0, 120);
              if (!title) return sendJson(res, 400, { error: 'Gift title is required.' });

              let recipientId = typeof body.recipientProfileId === 'string' ? body.recipientProfileId : '';
              if (body.recipientMode === 'new' || !recipientId) {
                const displayName = String(body.recipientDisplayName ?? '').trim().slice(0, 64);
                if (!displayName) return sendJson(res, 400, { error: 'Recipient name is required.' });
                const now = new Date().toISOString();
                const newProf: LocalProfile = {
                  id: crypto.randomUUID(),
                  authUserId: null,
                  username: null,
                  displayName,
                  avatarUrl: null,
                  isAdmin: false,
                  createdAt: now,
                  updatedAt: now,
                };
                store.profiles.push(newProf);
                recipientId = newProf.id;
                const aliasList = new Set([
                  displayName,
                  ...(Array.isArray(body.recipientAliases) ? body.recipientAliases.map(String) : []),
                ]);
                for (const alias of aliasList) {
                  const norm = normalizeName(alias);
                  if (!norm) continue;
                  store.aliases.push({
                    id: crypto.randomUUID(),
                    profileId: recipientId,
                    alias: alias.trim(),
                    normalizedAlias: norm,
                  });
                }
              }

              const wrap = (body.wrapping ?? {}) as Record<string, string>;
              const now = new Date().toISOString();
              const gift: LocalGift = {
                id: crypto.randomUUID(),
                senderId: callerProf.id,
                recipientId,
                title,
                description: String(body.description ?? '').trim().slice(0, 280),
                message: String(body.message ?? '').trim().slice(0, 5000),
                giftType: String(body.giftType ?? 'letter'),
                payload: (body.payload as Record<string, unknown>) ?? {},
                wrappingStyle: wrap.pattern || 'stars',
                paperColor: wrap.paperColor || '#7F312C',
                ribbonColor: wrap.ribbonColor || '#E8BA7C',
                isAnonymous: Boolean(body.isAnonymous),
                pinHash: typeof body.pin === 'string' && body.pin.trim() ? hashPin(body.pin) : null,
                status: 'wrapped',
                deliveryDate: body.deliveryDate ? String(body.deliveryDate).slice(0, 10) : null,
                createdAt: now,
                openedAt: null,
                updatedAt: now,
              };
              store.gifts.push(gift);

              if (Array.isArray(body.assets)) {
                body.assets.forEach((a, i) => {
                  const asset = a as Record<string, unknown>;
                  store.assets.push({
                    id: crypto.randomUUID(),
                    giftId: gift.id,
                    assetType: (asset.assetType as LocalAsset['assetType']) || 'file',
                    storagePath: String(asset.storagePath ?? ''),
                    fileName: asset.fileName ? String(asset.fileName) : undefined,
                    mimeType: asset.mimeType ? String(asset.mimeType) : undefined,
                    sizeBytes: typeof asset.sizeBytes === 'number' ? asset.sizeBytes : undefined,
                    caption: asset.caption ? String(asset.caption) : undefined,
                    displayOrder: i,
                  });
                });
              }

              const rawToken = generateInviteToken();
              store.invitations.push({
                id: crypto.randomUUID(),
                giftId: gift.id,
                recipientId,
                invitationType: 'gift',
                tokenHash: hashInviteToken(rawToken),
                rawTokenHint: rawToken,
                expiresAt: null,
                claimedAt: null,
                createdAt: now,
              });

              saveStore(store);
              return sendJson(res, 201, {
                gift: hydrateGift(store, gift, 'sender'),
                inviteToken: rawToken,
              });
            }

            if (req.method === 'PATCH') {
              const body = await readJsonBody(req);
              const gift = store.gifts.find((g) => g.id === body.id);
              if (!gift) return sendJson(res, 404, { error: 'Gift not found.' });
              if (gift.senderId !== callerProf.id) return sendJson(res, 403, { error: 'Forbidden' });
              if (gift.openedAt) return sendJson(res, 409, { error: 'Already opened; cannot edit.' });
              if (typeof body.title === 'string') gift.title = body.title.trim().slice(0, 120);
              if (typeof body.description === 'string') gift.description = body.description.trim().slice(0, 280);
              if (typeof body.message === 'string') gift.message = body.message.trim().slice(0, 5000);
              if (typeof body.giftType === 'string') gift.giftType = body.giftType;
              if (body.payload && typeof body.payload === 'object') {
                gift.payload = body.payload as Record<string, unknown>;
              }
              if (typeof body.isAnonymous === 'boolean') gift.isAnonymous = body.isAnonymous;
              if (body.wrapping && typeof body.wrapping === 'object') {
                const w = body.wrapping as Record<string, string>;
                if (w.paperColor) gift.paperColor = w.paperColor;
                if (w.ribbonColor) gift.ribbonColor = w.ribbonColor;
                if (w.pattern) gift.wrappingStyle = w.pattern;
              }
              if (Array.isArray(body.assets)) {
                store.assets = store.assets.filter((a) => a.giftId !== gift.id);
                body.assets.forEach((a, i) => {
                  const asset = a as Record<string, unknown>;
                  store.assets.push({
                    id: crypto.randomUUID(),
                    giftId: gift.id,
                    assetType: (asset.assetType as LocalAsset['assetType']) || 'file',
                    storagePath: String(asset.storagePath ?? ''),
                    fileName: asset.fileName ? String(asset.fileName) : undefined,
                    mimeType: asset.mimeType ? String(asset.mimeType) : undefined,
                    sizeBytes: typeof asset.sizeBytes === 'number' ? asset.sizeBytes : undefined,
                    caption: asset.caption ? String(asset.caption) : undefined,
                    displayOrder: i,
                  });
                });
              }
              gift.updatedAt = new Date().toISOString();
              saveStore(store);
              return sendJson(res, 200, { gift: hydrateGift(store, gift, 'sender') });
            }

            if (req.method === 'DELETE') {
              const id = url.searchParams.get('id') || '';
              const gift = store.gifts.find((g) => g.id === id);
              if (!gift) return sendJson(res, 404, { error: 'Not found' });
              if (gift.senderId !== callerProf.id) return sendJson(res, 403, { error: 'Forbidden' });
              if (gift.openedAt) return sendJson(res, 409, { error: 'Already opened; cannot delete.' });
              store.gifts = store.gifts.filter((g) => g.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }
          }

          // --- MARK GIFT OPENED ---
          if (url.pathname === '/api/mark-opened' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const giftId = String(body.giftId ?? '');
            const caller = getCallerUser(req);
            const callerProf = caller ? ensureProfileForAuthUser(store, caller) : null;
            let authProfileId = verifyRecipientToken(
              typeof body.accessToken === 'string' ? body.accessToken : undefined,
              typeof body.recipientId === 'string' ? body.recipientId : null,
            );
            if (!authProfileId && callerProf) authProfileId = callerProf.id;
            if (!authProfileId) return sendJson(res, 403, { error: 'Invalid session' });

            const gift = store.gifts.find((g) => g.id === giftId);
            if (!gift || gift.recipientId !== authProfileId) {
              return sendJson(res, 403, { error: 'Forbidden' });
            }
            let changed = false;
            if (!gift.openedAt) {
              gift.status = 'opened';
              gift.openedAt = new Date().toISOString();
              changed = true;
            }
            if (
              typeof body.unboxedFigureId === 'string' &&
              body.unboxedFigureId.trim() &&
              !gift.payload.unboxedFigureId
            ) {
              gift.payload = {
                ...gift.payload,
                unboxedFigureId: body.unboxedFigureId.trim().slice(0, 64),
              };
              changed = true;
            }
            if (changed) saveStore(store);
            return sendJson(res, 200, { ok: true, openedAt: gift.openedAt });
          }

          // --- LEAVE CHRISTMAS MESSAGE ---
          if (url.pathname === '/api/leave-message' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const message = String(body.message ?? '').trim().slice(0, 1000);
            const senderName = String(body.senderName ?? 'Traveler').trim().slice(0, 80);
            if (!message) return sendJson(res, 400, { ok: false });
            store.messages.unshift({
              id: crypto.randomUUID(),
              recipientId: body.recipientId ? String(body.recipientId) : null,
              senderName,
              message,
              createdAt: new Date().toISOString(),
            });
            saveStore(store);
            return sendJson(res, 200, { ok: true });
          }

          // --- MEDIA & FILE UPLOAD (local uploads/, supports raw binary & JSON base64) ---
          if (url.pathname === '/api/upload-asset' && req.method === 'POST') {
            const caller = getCallerUser(req);
            if (!caller && !isAuthedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });

            const contentTypeHeader = String(req.headers['content-type'] ?? '').toLowerCase();
            let originalName = 'file';
            let mime = 'application/octet-stream';
            let buf: Buffer;

            if (!contentTypeHeader.startsWith('application/json')) {
              const rawHeaderName = String(req.headers['x-file-name'] ?? 'file');
              try {
                originalName = decodeURIComponent(rawHeaderName).trim() || 'file';
              } catch {
                originalName = rawHeaderName.trim() || 'file';
              }
              mime = contentTypeHeader.split(';')[0].trim() || 'application/octet-stream';
              try {
                buf = await readRawBody(req, 105 * 1024 * 1024);
              } catch (e) {
                return sendJson(res, 413, { error: e instanceof Error ? e.message : 'File too large.' });
              }
            } else {
              const body = await readJsonBody(req);
              const match = String(body.dataUrl ?? '').match(/^data:([^;]+);base64,(.+)$/);
              if (!match) return sendJson(res, 400, { error: 'Invalid upload data' });
              originalName = String(body.fileName ?? 'asset').trim() || 'asset';
              mime = match[1].toLowerCase();
              buf = Buffer.from(match[2], 'base64');
            }

            const rule = classifyUploadedAsset(originalName, mime);
            if (!rule.allowed) return sendJson(res, 400, { error: rule.error });
            if (buf.byteLength > rule.maxBytes) {
              const mb = Math.round(rule.maxBytes / (1024 * 1024));
              return sendJson(res, 413, { error: `File exceeds the ${mb} MB limit for ${rule.assetType} uploads.` });
            }

            fs.mkdirSync(UPLOAD_DIR, { recursive: true });
            const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
            const finalName = `${Date.now()}_${safeName}`;
            fs.writeFileSync(path.join(UPLOAD_DIR, finalName), buf);
            const publicPath = `/uploads/${finalName}`;
            return sendJson(res, 200, {
              storagePath: publicPath,
              signedUrl: publicPath,
              assetType: rule.assetType,
              fileName: originalName,
              mimeType: mime,
              sizeBytes: buf.byteLength,
            });
          }

          // --- ADMIN AUTH ---
          if (url.pathname === '/api/admin/auth' && req.method === 'POST') {
            const body = await readJsonBody(req);
            if (String(body.password ?? '') !== ADMIN_PASSWORD) {
              return sendJson(res, 401, { ok: false, error: 'Incorrect workshop passcode.' });
            }
            const tok = crypto.randomBytes(24).toString('hex');
            ADMIN_TOKENS.add(tok);
            return sendJson(res, 200, { ok: true, token: tok });
          }

          if (url.pathname === '/api/admin/session' && req.method === 'GET') {
            return sendJson(res, 200, { mode: 'local', authenticated: isAuthedAdmin(req) });
          }

          // --- ADMIN ACTIONS (profiles, aliases, gifts, dialogue, claim links, messages) ---
          if (url.pathname === '/api/admin-actions') {
            if (!isAuthedAdmin(req)) return sendJson(res, 403, { error: 'Admin access required.' });
            const action = url.searchParams.get('action') || '';

            if (req.method === 'GET' && action === 'overview') {
              const profiles = store.profiles.map((p) => {
                const pGifts = store.gifts
                  .filter((g) => g.recipientId === p.id)
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((g) => hydrateGift(store, g, 'admin'));
                const claimInv = store.invitations.find(
                  (i) => i.recipientId === p.id && i.invitationType === 'profile_claim' && i.rawTokenHint,
                );
                return {
                  ...p,
                  aliases: store.aliases.filter((a) => a.profileId === p.id).map((a) => a.alias),
                  giftCount: pGifts.length,
                  openedCount: pGifts.filter((g) => Boolean(g.openedAt)).length,
                  personalizedDialogue: store.dialogue
                    .filter((d) => d.recipientId === p.id)
                    .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
                    .map((d) => ({ text: d.dialogueText, expression: d.expression })),
                  gifts: pGifts,
                  claimLinkToken: claimInv?.rawTokenHint ?? null,
                };
              });
              return sendJson(res, 200, { profiles, messages: store.messages });
            }

            const body: Record<string, unknown> =
              req.method === 'POST' || req.method === 'DELETE'
                ? await readJsonBody(req).catch(() => ({} as Record<string, unknown>))
                : {};
            const postAction = action || String(body.action ?? '');

            if (postAction === 'save-profile') {
              const displayName = String(body.displayName ?? '').trim();
              if (!displayName) return sendJson(res, 400, { error: 'Display name required.' });
              let prof = body.id ? store.profiles.find((p) => p.id === body.id) : undefined;
              const now = new Date().toISOString();
              if (!prof) {
                prof = {
                  id: crypto.randomUUID(),
                  authUserId: null,
                  username: body.username ? sanitizeUsername(String(body.username)) : null,
                  displayName,
                  avatarUrl: null,
                  isAdmin: false,
                  createdAt: now,
                  updatedAt: now,
                };
                store.profiles.push(prof);
              } else {
                prof.displayName = displayName;
                if (typeof body.username === 'string') {
                  prof.username = sanitizeUsername(body.username) || null;
                }
                prof.updatedAt = now;
              }

              if (Array.isArray(body.aliases)) {
                store.aliases = store.aliases.filter((a) => a.profileId !== prof!.id);
                const uniq: string[] = Array.from(
                  new Set((body.aliases as unknown[]).map((a) => String(a).trim()).filter(Boolean)),
                );
                for (const alias of uniq) {
                  store.aliases.push({
                    id: crypto.randomUUID(),
                    profileId: prof.id,
                    alias,
                    normalizedAlias: normalizeName(alias),
                  });
                }
              }

              if (Array.isArray(body.personalizedDialogue)) {
                store.dialogue = store.dialogue.filter((d) => d.recipientId !== prof!.id);
                (body.personalizedDialogue as Array<Record<string, string>>).forEach((dl, idx) => {
                  if (dl.text?.trim()) {
                    store.dialogue.push({
                      id: crypto.randomUUID(),
                      recipientId: prof!.id,
                      giftId: null,
                      dialogueText: dl.text.trim(),
                      sequenceOrder: idx,
                      expression: dl.expression || 'warm',
                    });
                  }
                });
              }
              saveStore(store);
              return sendJson(res, 200, { ok: true, id: prof.id });
            }

            if (postAction === 'save-gift') {
              const recipientId = String(body.recipientId ?? '');
              if (!recipientId) return sendJson(res, 400, { error: 'Missing recipientId' });
              const wrap = (body.wrapping ?? {}) as Record<string, string>;
              const now = new Date().toISOString();
              let gift = body.id ? store.gifts.find((g) => g.id === body.id) : undefined;
              if (!gift) {
                gift = {
                  id: crypto.randomUUID(),
                  senderId: null,
                  recipientId,
                  title: String(body.title ?? 'A Special Gift').trim(),
                  description: String(body.description ?? '').trim(),
                  message: String(body.message ?? '').trim(),
                  giftType: String(body.giftType ?? 'letter'),
                  payload: (body.payload as Record<string, unknown>) ?? {},
                  wrappingStyle: wrap.pattern || 'stars',
                  paperColor: wrap.paperColor || '#7F312C',
                  ribbonColor: wrap.ribbonColor || '#E8BA7C',
                  isAnonymous: Boolean(body.isAnonymous),
                  pinHash: typeof body.pin === 'string' && body.pin.trim() ? hashPin(body.pin) : null,
                  status: 'wrapped',
                  deliveryDate: body.deliveryDate ? String(body.deliveryDate).slice(0, 10) : null,
                  createdAt: now,
                  openedAt: null,
                  updatedAt: now,
                };
                store.gifts.push(gift);
              } else {
                gift.title = String(body.title ?? gift.title).trim();
                gift.description = String(body.description ?? gift.description).trim();
                gift.message = String(body.message ?? gift.message).trim();
                gift.giftType = String(body.giftType ?? gift.giftType);
                gift.payload = (body.payload as Record<string, unknown>) ?? gift.payload;
                gift.wrappingStyle = wrap.pattern || gift.wrappingStyle;
                gift.paperColor = wrap.paperColor || gift.paperColor;
                gift.ribbonColor = wrap.ribbonColor || gift.ribbonColor;
                gift.isAnonymous = Boolean(body.isAnonymous);
                gift.deliveryDate = body.deliveryDate ? String(body.deliveryDate).slice(0, 10) : null;
                if (body.clearPin === true) gift.pinHash = null;
                else if (typeof body.pin === 'string' && body.pin.trim()) gift.pinHash = hashPin(body.pin);
                gift.updatedAt = now;
              }
              if (Array.isArray(body.assets)) {
                store.assets = store.assets.filter((a) => a.giftId !== gift!.id);
                body.assets.forEach((a, i) => {
                  const asset = a as Record<string, unknown>;
                  store.assets.push({
                    id: crypto.randomUUID(),
                    giftId: gift!.id,
                    assetType: (asset.assetType as LocalAsset['assetType']) || 'file',
                    storagePath: String(asset.storagePath ?? ''),
                    fileName: asset.fileName ? String(asset.fileName) : undefined,
                    mimeType: asset.mimeType ? String(asset.mimeType) : undefined,
                    sizeBytes: typeof asset.sizeBytes === 'number' ? asset.sizeBytes : undefined,
                    caption: asset.caption ? String(asset.caption) : undefined,
                    displayOrder: i,
                  });
                });
              }
              saveStore(store);
              return sendJson(res, 200, { ok: true, gift: hydrateGift(store, gift, 'admin') });
            }

            if (postAction === 'delete-gift') {
              const id = String(body.id ?? '');
              store.gifts = store.gifts.filter((g) => g.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }

            if (postAction === 'generate-claim-link') {
              const profileId = String(body.profileId ?? '');
              const rawToken = generateInviteToken();
              store.invitations.push({
                id: crypto.randomUUID(),
                giftId: null,
                recipientId: profileId,
                invitationType: 'profile_claim',
                tokenHash: hashInviteToken(rawToken),
                rawTokenHint: rawToken,
                expiresAt: null,
                claimedAt: null,
                createdAt: new Date().toISOString(),
              });
              saveStore(store);
              return sendJson(res, 200, { ok: true, inviteToken: rawToken });
            }

            if (postAction === 'delete-message') {
              const id = String(body.id ?? '');
              store.messages = store.messages.filter((m) => m.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }
          }

          return sendJson(res, 404, { error: 'API route not found' });
        } catch (err) {
          console.error('[wrapup-local-api]', err);
          return sendJson(res, 500, { error: 'Internal server error' });
        }
      });
    },
  };
}
