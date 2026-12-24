# Deploying WrapUp to Supabase & Vercel

## 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com/) and create a new project.
2. Open the **SQL Editor** and run the contents of [`supabase/schema.sql`](./supabase/schema.sql). This creates:
   - `public.recipients` (with strict RLS — anonymous visitors cannot `SELECT`).
   - `public.recipient_messages` (notes left at the end of the experience).
   - `public.lookup_attempts` (sliding-window rate limiting).
   - `gift-media` public storage bucket for uploaded images, videos, and audio.
3. Under **Authentication → Users**, create your owner account (email + password) to sign in at `/admin`.

## 2. Configure Vercel Environment Variables

Import this repository into [Vercel](https://vercel.com/) (framework preset: **Vite**). `vercel.json` is preconfigured for SPA routing and `/api/*` serverless functions.

Add these environment variables in Vercel Project Settings:

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser (safe) | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Browser (safe) | Your Supabase anon key (RLS blocks anon reads on private tables) |
| `SUPABASE_URL` | Server only | Same Supabase project URL (used by `api/*.ts`) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server secret** | Used exclusively by Vercel API routes (`api/*.ts`) to verify recipients, check PIN hashes, record gift opens, and save notes |
| `WRAPUP_SESSION_SECRET` | **Server secret** | Long random string for HMAC session tokens and salted PIN hashing |

> Never prefix `SUPABASE_SERVICE_ROLE_KEY` or `WRAPUP_SESSION_SECRET` with `VITE_`.

## 3. Setting Optional PINs in Production (Supabase)

In Supabase mode, PIN verification checks `recipients.pin_hash` on the server via `api/_lib/normalize.ts` (`sha256("${WRAPUP_SESSION_SECRET}:${pin}")`). Never store plaintext PINs in the database.

## 4. Customizing Art & Audio

See [`public/assets/ASSET_MANIFEST.md`](./public/assets/ASSET_MANIFEST.md) for replacing any procedural hand-painted PixiJS layer or synthesized WAV audio file in place.

## 5. Pre-Launch Checklist

- [ ] Run `npm run build` locally with zero TypeScript or bundler errors.
- [ ] Verify `/admin` requires authentication in production.
- [ ] Confirm `anon` key cannot query `recipients` directly in Supabase.
- [ ] Test a recognized recipient, a PIN-protected recipient, a private `?invite=` link, and an unrecognized visitor name.
- [ ] Test mobile portrait layout and reduced-motion preference.
