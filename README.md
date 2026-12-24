# WrapUp — An Interactive Christmas Experience

*Something special is waiting for you.*

**WrapUp** is a handcrafted, atmospheric 2D Christmas narrative web game where visitors walk through a snowy moonlit landscape, knock on Santa's cabin door, sit beside the fireplace for a storybook conversation, and unwrap personalized gifts and letters prepared just for them.

---

## Quick Start (Local Development)

```bash
npm install
npm run generate:audio   # Generates all 16 original WAV music/ambience/SFX files
npm run dev
```

Visit:
- **Player experience:** `http://localhost:5173/`
- **Santa's Workshop (Admin):** `http://localhost:5173/admin`

### Demo Recipients (Local Dev Mode Only)

Without Supabase credentials configured, the Vite dev server runs an isolated local backend (`server/localApiPlugin.ts` backed by `.wrapup-local-data.json`, git-ignored). These demo records are **never** bundled into client JavaScript:

| Name / Alias | Access | Gift Types Showcased |
| --- | --- | --- |
| `Clara`, `Clara Winter`, `Clare`, `Little Star` | Name only or `/?invite=clara-winter-2026` | Letter, Music Playlist, Photo Album |
| `Leo`, `Leo Carter`, `Lee` | Name + PIN **`1225`** or `/?invite=leo-midnight-2026` | Mystery Gift, Digital Gift Code |
| `Maya`, `Maya Lin`, `May` | Name only or `/?invite=maya-hearth-2026` | Physical Gift Announcement, External Link |

- **Default local `/admin` passcode:** `northpole` (override via `WRAPUP_LOCAL_ADMIN_PASSWORD` in `.env.local`).
- **Unknown visitors:** Santa gently responds that he couldn't find their name, lets them retry, and eventually offers a warm generic Christmas keepsake.

---

## Architecture & Project Structure

```text
src/
  admin/        Santa's Workshop (/admin) — lazy-loaded & isolated from player bundle
  animations/   Hand-painted PixiJS offscreen gouache textures & GSAP transitions
  components/   Storybook UI overlays (MainMenu, DialogueBox, NameInput, GiftReveal, Letter, Ending, Options, Credits)
  hooks/        usePreferences, useAudio, useTypewriter
  scenes/       OutdoorScene, CabinInteriorScene, SceneManager
  services/     supabaseClient, recipientApi
  styles/       tokens.css, storybook.css, admin.css
  systems/      narrativeMachine, audioManager, particleSystem, preferences
  types/        narrative.ts, recipient.ts

api/            Vercel serverless functions (/api/verify-recipient, /api/mark-opened, /api/leave-message)
server/         Vite local dev API middleware (never bundled into dist/)
supabase/       schema.sql (tables, strict RLS policies, gift-media storage bucket)
scripts/        generate-audio.mjs (original PCM WAV synthesizer)
public/assets/  Audio files + ASSET_MANIFEST.md for replacing artwork/audio
```

---

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for setting up Supabase (`supabase/schema.sql`), Row Level Security, storage buckets, and Vercel environment variables.

---

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server with local API middleware |
| `npm run build` | Type-check (`tsc --noEmit`) and build production bundle to `dist/` |
| `npm run typecheck` | Run strict TypeScript check |
| `npm run generate:audio` | Regenerate all 16 original WAV audio files |
| `npm run preview` | Preview built `dist/` bundle locally |

---

*Wrapped with love.*
