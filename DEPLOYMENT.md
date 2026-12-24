# Deploying WrapUp (Social Gifting Edition) to Supabase & Vercel

## 1. Run Ordered Database Migrations

In your Supabase project's **SQL Editor**, run in order:
1. [`supabase/migrations/001_wrapup_social_schema.sql`](./supabase/migrations/001_wrapup_social_schema.sql) — creates `profiles`, `profile_aliases`, `gifts`, `gift_assets`, `gift_invitations`, `user_preferences`, `personalized_dialogue`, `lookup_attempts`, `recipient_messages`, strict RLS policies, and the **private** `gift-media` storage bucket.
2. [`supabase/migrations/002_seed_initial_recipients.sql`](./supabase/migrations/002_seed_initial_recipients.sql) — idempotently seeds **Chelsea**, **Raeka**, **Paul**, and **Ram** with their exact aliases (and zero hardcoded gifts).

## 2. Configure Supabase Auth

1. Enable **Email** (Magic Link / One-Time Password) in **Authentication → Providers**.
2. Optionally enable **Google** OAuth and add your Vercel domain as an authorized redirect URL.
3. Create your owner user account and set `is_admin = true` on its matching `public.profiles` row so you can sign in to `/admin`.

## 3. Configure Vercel Environment Variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser (safe) | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Browser (safe) | Supabase anon key (RLS blocks anon reads on all private tables) |
| `SUPABASE_URL` | Server only | Same Supabase project URL for `api/*.ts` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server secret** | Used exclusively by Vercel API routes (`api/*.ts`) |
| `WRAPUP_SESSION_SECRET` | **Server secret** | Long random secret for HMAC tokens & salted PIN hashing |

> Never prefix `SUPABASE_SERVICE_ROLE_KEY` or `WRAPUP_SESSION_SECRET` with `VITE_`.

## 4. Private Media Storage

`gift-media` is private (`public = false`). Assets are uploaded via `/api/upload-asset` (MIME & size validated) and delivered via short-lived signed URLs from `/api/gifts` and `/api/verify-recipient`.
