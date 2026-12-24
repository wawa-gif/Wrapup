/**
 * Local Vite dev server middleware for WrapUp.
 * Runs exclusively in Node during `npm run dev` — NEVER bundled into client JS.
 * Provides full /api/* endpoints backed by `.wrapup-local-data.json` so visitors
 * and /admin work end-to-end immediately before Supabase is connected.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { buildNormalizedAliases, hashPin, normalizeName, signRecipientToken, verifyPinHash, verifyRecipientToken } from '../api/_lib/normalize';

interface LocalRecipient {
  id: string;
  fullName: string;
  displayName: string;
  nicknames: string[];
  normalizedAliases: string[];
  santaDialogue: Array<{ text: string; expression?: string }>;
  farewellDialogue?: Array<{ text: string; expression?: string }>;
  giftTitle: string;
  giftDescription: string;
  wrapping: {
    paperColor: string;
    ribbonColor: string;
    tagColor: string;
    pattern: string;
  };
  gifts: Array<Record<string, unknown>>;
  letter: {
    greeting: string;
    paragraphs: string[];
    photos?: Array<{ url: string; caption?: string }>;
    signature: string;
    dateLabel?: string;
  };
  pinHash: string | null;
  inviteToken: string;
  giftOpened: boolean;
  openedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LocalMessage {
  id: string;
  recipientId: string | null;
  senderName: string;
  message: string;
  createdAt: string;
}

interface LocalStore {
  recipients: LocalRecipient[];
  messages: LocalMessage[];
}

const DATA_FILE = path.resolve(process.cwd(), '.wrapup-local-data.json');
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const ADMIN_PASSWORD = process.env.WRAPUP_LOCAL_ADMIN_PASSWORD || 'northpole';
const ADMIN_SESSION_TOKENS = new Set<string>();
const RATE_BUCKETS = new Map<string, number[]>();

function makeSeedStore(): LocalStore {
  const now = new Date().toISOString();
  return {
    recipients: [
      {
        id: 'clara-01',
        fullName: 'Clara Winter',
        displayName: 'Clara',
        nicknames: ['Clare', 'Little Star'],
        normalizedAliases: buildNormalizedAliases('Clara Winter', 'Clara', ['Clare', 'Little Star']),
        santaDialogue: [
          { text: 'Ah, Clara!', expression: 'delighted' },
          { text: 'Of course! Your name has been sparkling near the top of my parchment.', expression: 'checking_list' },
          { text: 'Give me just a moment by the tree...', expression: 'searching' },
          { text: 'Someone who cares for you very much asked me to keep these warm until tonight.', expression: 'fond' },
          { text: 'I believe this belongs to you.', expression: 'warm' },
        ],
        giftTitle: 'Winter Memories & Songs',
        giftDescription: 'A little keepsake box filled with music, quiet words, and warm memories.',
        wrapping: {
          paperColor: '#7F312C',
          ribbonColor: '#E8BA7C',
          tagColor: '#F0EBDF',
          pattern: 'stars',
        },
        gifts: [
          {
            id: 'clara-g1',
            type: 'letter',
            title: 'A Promise for the New Year',
            description: 'Tucked carefully inside the ribbon.',
            body: 'Whenever the days feel rushed or loud, remember the quiet snowy path you walked tonight. Here is to slow mornings, warm tea, and a dozen adventures waiting just beyond winter.',
          },
          {
            id: 'clara-g2',
            type: 'playlist',
            title: 'Songs for Snowfall',
            description: 'A gentle late-night winter playlist put together with you in mind.',
            tracks: [
              { title: 'River', artist: 'Joni Mitchell', note: 'For quiet frosted windows.' },
              { title: 'Have Yourself a Merry Little Christmas', artist: 'Frank Sinatra', note: 'For warm kitchen lights.' },
              { title: 'Winter Song', artist: 'Sara Bareilles & Ingrid Michaelson', note: 'For late-December walks.' },
            ],
          },
          {
            id: 'clara-g3',
            type: 'photo_album',
            title: 'Postcards from the Year',
            description: 'Upload real memories inside /admin to fill these Polaroids.',
            photos: [],
          },
        ],
        letter: {
          dateLabel: 'Christmas Eve, 2026',
          greeting: 'Dearest Clara,',
          paragraphs: [
            'I wanted to make something quiet and lasting for you this year — not just another message buried in a busy screen, but a little world you could step into for a few peaceful minutes.',
            'Thank you for the warmth, laughter, and steadiness you brought into this year. You make ordinary days feel softly lit.',
            'I hope this Christmas brings you rest, good company, and everything your heart has been quietly hoping for.',
          ],
          signature: 'Always yours, N.',
        },
        pinHash: null,
        inviteToken: 'clara-winter-2026',
        giftOpened: false,
        openedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'leo-02',
        fullName: 'Leo Carter',
        displayName: 'Leo',
        nicknames: ['Lee'],
        normalizedAliases: buildNormalizedAliases('Leo Carter', 'Leo', ['Lee']),
        santaDialogue: [
          { text: 'Ho, ho, ho — Leo!', expression: 'delighted' },
          { text: 'You finally made it in from the frost.', expression: 'warm' },
          { text: 'Now let me reach behind the crimson ribbon pile...', expression: 'searching' },
          { text: 'There is a special sealed parcel here with your name written in gold ink.', expression: 'fond' },
        ],
        giftTitle: 'The Midnight Parcel',
        giftDescription: 'Protected by a tiny wax-sealed passcode (demo PIN: 1225).',
        wrapping: {
          paperColor: '#253B5B',
          ribbonColor: '#D98C55',
          tagColor: '#F0EBDF',
          pattern: 'snowflake',
        },
        gifts: [
          {
            id: 'leo-g1',
            type: 'mystery',
            title: 'A Secret Waiting in January',
            description: 'Tap below to uncover the clue.',
            mysteryClue: 'Pack a warm scarf and keep the third Saturday of January open. Two train tickets are already tucked away...',
            body: 'We are taking the coastal morning train for coffee by the harbor, a slow walk through the bookshops, and dinner overlooking the water. Consider this your official boarding pass!',
          },
          {
            id: 'leo-g2',
            type: 'digital_code',
            title: 'Cozy Evening Voucher',
            description: 'Redeemable for your favorite bookshop or indie game night.',
            code: 'WRAPUP-XMAS-2026',
            codeInstructions: 'Replace this demo code in Santa’s Workshop (/admin) with your real voucher code.',
          },
        ],
        letter: {
          dateLabel: 'Christmas Eve, 2026',
          greeting: 'Dear Leo,',
          paragraphs: [
            'Here is to another year of late-night conversations, shared playlists, and ridiculous detours that turned into our best stories.',
            'I tucked a little secret inside this parcel — keep your scarf handy.',
            'Wishing you the brightest, calmest Christmas yet.',
          ],
          signature: 'With gratitude, N.',
        },
        pinHash: hashPin('1225'),
        inviteToken: 'leo-midnight-2026',
        giftOpened: false,
        openedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'maya-03',
        fullName: 'Maya Lin',
        displayName: 'Maya',
        nicknames: ['May'],
        normalizedAliases: buildNormalizedAliases('Maya Lin', 'Maya', ['May']),
        santaDialogue: [
          { text: 'Ah, Maya! Welcome in.', expression: 'delighted' },
          { text: 'I set your parcel right beside the hearth so the ribbon stays crisp.', expression: 'warm' },
          { text: 'Someone left a very thoughtful surprise for you.', expression: 'fond' },
        ],
        giftTitle: 'Wrapped Under the Tree',
        giftDescription: 'A hint of something physical waiting for you, plus a link to explore.',
        wrapping: {
          paperColor: '#2B4C3D',
          ribbonColor: '#E8BA7C',
          tagColor: '#F0EBDF',
          pattern: 'twine',
        },
        gifts: [
          {
            id: 'maya-g1',
            type: 'physical_gift',
            title: 'Check the Hallway Shelf',
            description: 'A real-world parcel wrapped in brown kraft paper and pine twine.',
            body: 'There is a small handmade ceramic mug waiting for you in the hall closet — perfect for winter matcha and rainy afternoons.',
            deliveryNote: 'Unwrap it with a cup of something warm beside you.',
          },
          {
            id: 'maya-g2',
            type: 'external_link',
            title: 'Your Curated Winter Reading List',
            description: 'A doorway to the essays and stories I saved for you this season.',
            externalUrl: 'https://www.gutenberg.org/',
            externalLabel: 'Step into the library →',
          },
        ],
        letter: {
          dateLabel: 'Christmas Eve, 2026',
          greeting: 'Dear Maya,',
          paragraphs: [
            'Thank you for every thoughtful check-in and every book recommendation that brightened my evenings this year.',
            'I wanted your gift to feel as cozy as your living room when the rain starts tapping on the glass.',
            'Have the happiest, most restful Christmas.',
          ],
          signature: 'Warmly, N.',
        },
        pinHash: null,
        inviteToken: 'maya-hearth-2026',
        giftOpened: false,
        openedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    messages: [],
  };
}

function loadStore(): LocalStore {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const seed = makeSeedStore();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as LocalStore;
  } catch {
    return makeSeedStore();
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
      if (raw.length > 15 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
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
  if (recent.length >= 40) return false;
  recent.push(now);
  RATE_BUCKETS.set(ip, recent);
  return true;
}

function toPublicPayload(r: LocalRecipient) {
  return {
    id: r.id,
    displayName: r.displayName,
    fullName: r.fullName,
    accessToken: signRecipientToken(r.id),
    santaDialogue: r.santaDialogue,
    farewellDialogue: r.farewellDialogue ?? [],
    wrapping: r.wrapping,
    gifts: r.gifts,
    letter: r.letter,
    giftOpened: r.giftOpened,
    openedAt: r.openedAt,
  };
}

function toAdminPayload(r: LocalRecipient) {
  return {
    id: r.id,
    fullName: r.fullName,
    displayName: r.displayName,
    nicknames: r.nicknames,
    santaDialogue: r.santaDialogue,
    farewellDialogue: r.farewellDialogue ?? [],
    giftTitle: r.giftTitle,
    giftDescription: r.giftDescription,
    wrapping: r.wrapping,
    gifts: r.gifts,
    letter: r.letter,
    hasPin: Boolean(r.pinHash),
    inviteToken: r.inviteToken,
    giftOpened: r.giftOpened,
    openedAt: r.openedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function isAuthedAdmin(req: IncomingMessage): boolean {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return false;
  const token = header.slice(7).trim();
  return ADMIN_SESSION_TOKENS.has(token);
}

export function localApiPlugin(): Plugin {
  return {
    name: 'wrapup-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();

        try {
          // --- VISITOR: Verify Recipient ---
          if (url.pathname === '/api/verify-recipient' && req.method === 'POST') {
            if (!checkRateLimit(req)) {
              return sendJson(res, 429, {
                found: false,
                rateLimited: true,
                message: 'Santa needs a quiet moment before checking the list again.',
              });
            }
            const body = await readJsonBody(req);
            const store = loadStore();

            let match: LocalRecipient | undefined;
            if (typeof body.previewId === 'string' && body.previewId.trim()) {
              match = store.recipients.find((r) => r.id === body.previewId);
              if (match) {
                return sendJson(res, 200, { found: true, requiresPin: false, recipient: toPublicPayload(match) });
              }
            } else if (typeof body.inviteToken === 'string' && body.inviteToken.trim()) {
              match = store.recipients.find((r) => r.inviteToken === body.inviteToken?.toString().trim());
            } else if (typeof body.name === 'string' && body.name.trim()) {
              const norm = normalizeName(body.name);
              match = store.recipients.find((r) => r.normalizedAliases.includes(norm));
            }

            if (!match) {
              return sendJson(res, 200, { found: false });
            }

            if (match.pinHash) {
              const pin = typeof body.pin === 'string' ? body.pin : '';
              if (!pin) {
                return sendJson(res, 200, { found: true, requiresPin: true, displayName: match.displayName });
              }
              if (!verifyPinHash(pin, match.pinHash)) {
                return sendJson(res, 200, {
                  found: true,
                  requiresPin: true,
                  displayName: match.displayName,
                  pinError: true,
                });
              }
            }

            return sendJson(res, 200, { found: true, requiresPin: false, recipient: toPublicPayload(match) });
          }

          // --- VISITOR: Mark Gift Opened ---
          if (url.pathname === '/api/mark-opened' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const verifiedId = verifyRecipientToken(
              typeof body.accessToken === 'string' ? body.accessToken : undefined,
              typeof body.recipientId === 'string' ? body.recipientId : null,
            );
            if (!verifiedId) return sendJson(res, 403, { ok: false, error: 'Invalid session' });

            const store = loadStore();
            const r = store.recipients.find((x) => x.id === verifiedId);
            if (r && !r.giftOpened) {
              r.giftOpened = true;
              r.openedAt = new Date().toISOString();
              saveStore(store);
            }
            return sendJson(res, 200, { ok: true, openedAt: r?.openedAt ?? null });
          }

          // --- VISITOR: Leave Christmas Message ---
          if (url.pathname === '/api/leave-message' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const message = String(body.message ?? '').trim().slice(0, 1000);
            const senderName = String(body.senderName ?? 'Traveler').trim().slice(0, 80);
            if (!message) return sendJson(res, 400, { ok: false, error: 'Empty message' });

            const verifiedId = body.recipientId
              ? verifyRecipientToken(
                  typeof body.accessToken === 'string' ? body.accessToken : undefined,
                  String(body.recipientId),
                )
              : null;

            const store = loadStore();
            store.messages.unshift({
              id: crypto.randomUUID(),
              recipientId: verifiedId,
              senderName,
              message,
              createdAt: new Date().toISOString(),
            });
            saveStore(store);
            return sendJson(res, 200, { ok: true });
          }

          // --- ADMIN: Auth ---
          if (url.pathname === '/api/admin/auth' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const pw = String(body.password ?? '');
            if (pw !== ADMIN_PASSWORD) {
              return sendJson(res, 401, { ok: false, error: 'Incorrect workshop passcode.' });
            }
            const token = crypto.randomBytes(24).toString('hex');
            ADMIN_SESSION_TOKENS.add(token);
            return sendJson(res, 200, { ok: true, token });
          }

          if (url.pathname === '/api/admin/session' && req.method === 'GET') {
            return sendJson(res, 200, { mode: 'local', authenticated: isAuthedAdmin(req) });
          }

          // Protect all other /api/admin/* endpoints
          if (url.pathname.startsWith('/api/admin/')) {
            if (!isAuthedAdmin(req)) {
              return sendJson(res, 401, { error: 'Unauthorized' });
            }

            // Recipients list
            if (url.pathname === '/api/admin/recipients' && req.method === 'GET') {
              const store = loadStore();
              return sendJson(res, 200, { recipients: store.recipients.map(toAdminPayload) });
            }

            // Create/Update recipient
            if (url.pathname === '/api/admin/recipients' && req.method === 'POST') {
              const body = await readJsonBody(req);
              const store = loadStore();
              const now = new Date().toISOString();
              const id = typeof body.id === 'string' && body.id ? body.id : crypto.randomUUID();
              const existingIdx = store.recipients.findIndex((x) => x.id === id);
              const prev = existingIdx >= 0 ? store.recipients[existingIdx] : null;

              const fullName = String(body.fullName ?? prev?.fullName ?? '').trim();
              const displayName = String(body.displayName ?? fullName.split(' ')[0] ?? '').trim();
              const nicknames = Array.isArray(body.nicknames)
                ? body.nicknames.map((n) => String(n).trim()).filter(Boolean)
                : prev?.nicknames ?? [];

              let pinHash = prev?.pinHash ?? null;
              if (body.clearPin === true) pinHash = null;
              else if (typeof body.pin === 'string' && body.pin.trim()) pinHash = hashPin(body.pin);

              const record: LocalRecipient = {
                id,
                fullName,
                displayName,
                nicknames,
                normalizedAliases: buildNormalizedAliases(fullName, displayName, nicknames),
                santaDialogue: Array.isArray(body.santaDialogue)
                  ? (body.santaDialogue as LocalRecipient['santaDialogue'])
                  : prev?.santaDialogue ?? [],
                farewellDialogue: Array.isArray(body.farewellDialogue)
                  ? (body.farewellDialogue as LocalRecipient['farewellDialogue'])
                  : prev?.farewellDialogue ?? [],
                giftTitle: String(body.giftTitle ?? prev?.giftTitle ?? ''),
                giftDescription: String(body.giftDescription ?? prev?.giftDescription ?? ''),
                wrapping: (body.wrapping as LocalRecipient['wrapping']) ?? prev?.wrapping ?? {
                  paperColor: '#7F312C',
                  ribbonColor: '#E8BA7C',
                  tagColor: '#F0EBDF',
                  pattern: 'stars',
                },
                gifts: Array.isArray(body.gifts) ? (body.gifts as LocalRecipient['gifts']) : prev?.gifts ?? [],
                letter: (body.letter as LocalRecipient['letter']) ?? prev?.letter ?? {
                  greeting: `Dear ${displayName},`,
                  paragraphs: [],
                  signature: '',
                },
                pinHash,
                inviteToken:
                  typeof body.inviteToken === 'string' && body.inviteToken.trim()
                    ? body.inviteToken.trim()
                    : prev?.inviteToken ?? crypto.randomBytes(10).toString('hex'),
                giftOpened: typeof body.giftOpened === 'boolean' ? body.giftOpened : prev?.giftOpened ?? false,
                openedAt: body.giftOpened === false ? null : prev?.openedAt ?? null,
                createdAt: prev?.createdAt ?? now,
                updatedAt: now,
              };

              if (existingIdx >= 0) store.recipients[existingIdx] = record;
              else store.recipients.push(record);
              saveStore(store);
              return sendJson(res, 200, { recipient: toAdminPayload(record) });
            }

            // Delete recipient
            if (url.pathname.startsWith('/api/admin/recipients/') && req.method === 'DELETE') {
              const id = url.pathname.split('/').pop();
              const store = loadStore();
              store.recipients = store.recipients.filter((x) => x.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }

            // Messages inbox
            if (url.pathname === '/api/admin/messages' && req.method === 'GET') {
              const store = loadStore();
              return sendJson(res, 200, { messages: store.messages });
            }

            if (url.pathname.startsWith('/api/admin/messages/') && req.method === 'DELETE') {
              const id = url.pathname.split('/').pop();
              const store = loadStore();
              store.messages = store.messages.filter((m) => m.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }

            // Local media upload (base64 JSON) -> saved into public/uploads/
            if (url.pathname === '/api/admin/upload' && req.method === 'POST') {
              const body = await readJsonBody(req);
              const fileNameRaw = String(body.fileName ?? 'upload.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
              const dataUrl = String(body.dataUrl ?? '');
              const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
              if (!match) return sendJson(res, 400, { error: 'Invalid upload data' });

              fs.mkdirSync(UPLOAD_DIR, { recursive: true });
              const finalName = `${Date.now()}_${fileNameRaw}`;
              const dest = path.join(UPLOAD_DIR, finalName);
              fs.writeFileSync(dest, Buffer.from(match[2], 'base64'));
              return sendJson(res, 200, { url: `/uploads/${finalName}` });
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
