-- ============================================================================
-- WrapUp — Supabase Schema & Strict Row-Level Security (RLS)
-- Run this in your Supabase project's SQL Editor.
--
-- Security model:
--   • Anonymous visitors NEVER have SELECT access to `recipients` or
--     `recipient_messages`. All visitor lookups, PIN checks, gift-open tracking,
--     and leaving notes go through server-side Vercel API routes using the
--     SUPABASE_SERVICE_ROLE_KEY.
--   • Authenticated admin users (configured in Supabase Auth) have full access
--     to manage recipients, gifts, and read messages via /admin.
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.recipients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  display_name text not null,
  nicknames text[] not null default '{}',
  normalized_aliases text[] not null default '{}',
  santa_dialogue jsonb not null default '[]'::jsonb,
  farewell_dialogue jsonb not null default '[]'::jsonb,
  gift_title text not null default '',
  gift_description text not null default '',
  wrapping jsonb not null default '{
    "paperColor": "#7E2E2B",
    "ribbonColor": "#E8BA7C",
    "tagColor": "#F0EBDF",
    "pattern": "stars"
  }'::jsonb,
  gifts jsonb not null default '[]'::jsonb,
  letter jsonb not null default '{
    "greeting": "",
    "paragraphs": [],
    "signature": ""
  }'::jsonb,
  pin_hash text,
  invite_token text unique not null default encode(gen_random_bytes(16), 'hex'),
  gift_opened boolean not null default false,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_recipients_aliases on public.recipients using gin (normalized_aliases);
create index if not exists idx_recipients_invite_token on public.recipients (invite_token);

create table if not exists public.recipient_messages (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.recipients(id) on delete set null,
  sender_name text not null,
  message text not null check (char_length(message) <= 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.lookup_attempts (
  id bigserial primary key,
  client_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lookup_attempts_key_time on public.lookup_attempts (client_key, created_at desc);

-- Updated-at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_recipients_updated_at on public.recipients;
create trigger trg_recipients_updated_at
  before update on public.recipients
  for each row execute function public.set_updated_at();

-- Enable RLS strictly on every table
alter table public.recipients enable row level security;
alter table public.recipient_messages enable row level security;
alter table public.lookup_attempts enable row level security;

-- Authenticated owner/admin policies (NO anon policies anywhere!)
drop policy if exists "Admins full access recipients" on public.recipients;
create policy "Admins full access recipients"
  on public.recipients
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admins read/delete messages" on public.recipient_messages;
create policy "Admins read/delete messages"
  on public.recipient_messages
  for select
  to authenticated
  using (true);

drop policy if exists "Admins delete messages" on public.recipient_messages;
create policy "Admins delete messages"
  on public.recipient_messages
  for delete
  to authenticated
  using (true);

-- Note: lookup_attempts has NO policies for anon/authenticated; only service_role writes/reads it.

-- Storage bucket for uploaded images, videos, and audio gifts
insert into storage.buckets (id, name, public)
values ('gift-media', 'gift-media', true)
on conflict (id) do nothing;

drop policy if exists "Authenticated upload gift media" on storage.objects;
create policy "Authenticated upload gift media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'gift-media');

drop policy if exists "Authenticated update gift media" on storage.objects;
create policy "Authenticated update gift media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'gift-media');

drop policy if exists "Authenticated delete gift media" on storage.objects;
create policy "Authenticated delete gift media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'gift-media');

drop policy if exists "Public read gift media" on storage.objects;
create policy "Public read gift media"
  on storage.objects
  for select
  to public
  using (bucket_id = 'gift-media');
