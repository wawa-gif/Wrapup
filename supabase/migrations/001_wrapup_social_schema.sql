-- ============================================================================
-- WrapUp Migration 001 — Social Gifting Relational Schema & Strict RLS
-- Run in Supabase SQL Editor (or via supabase db push).
--
-- Security model:
--   • `anon` has ZERO direct read/write access to any table.
--   • Authenticated users may only access their own profile/preferences,
--     gifts they sent, and gifts assigned to their verified profile.
--   • All recipient discovery, invitation verification, profile claiming,
--     and signed private media URLs are mediated by server-side API routes.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Profiles (individual identities — recipients and/or senders)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  username text unique,
  display_name text not null,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_auth_user_id on public.profiles (auth_user_id);
create index if not exists idx_profiles_username_lower on public.profiles (lower(username));

-- 2. Profile Aliases (alternative names resolving to a profile)
create table if not exists public.profile_aliases (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  alias text not null,
  normalized_alias text not null,
  created_at timestamptz not null default now(),
  unique (profile_id, normalized_alias)
);

create index if not exists idx_profile_aliases_norm on public.profile_aliases (normalized_alias);

-- 3. Gifts (exchanged between any registered sender and recipient)
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references public.profiles(id) on delete set null,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  message text not null default '',
  gift_type text not null check (
    gift_type in (
      'letter',
      'photo',
      'photo_album',
      'video',
      'audio',
      'playlist',
      'digital_code',
      'external_link',
      'physical_gift',
      'mystery'
    )
  ),
  gift_payload jsonb not null default '{}'::jsonb,
  wrapping_style text not null default 'stars',
  paper_color text not null default '#7F312C',
  ribbon_color text not null default '#E8BA7C',
  is_anonymous boolean not null default false,
  pin_hash text,
  status text not null default 'wrapped' check (status in ('draft', 'wrapped', 'delivered', 'opened')),
  delivery_date date,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_gifts_recipient on public.gifts (recipient_id);
create index if not exists idx_gifts_sender on public.gifts (sender_id);

-- 4. Gift Assets (private storage references for photos, video, audio)
create table if not exists public.gift_assets (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  asset_type text not null check (asset_type in ('image', 'video', 'audio')),
  storage_path text not null,
  caption text,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_gift_assets_gift on public.gift_assets (gift_id, display_order);

-- 5. Gift Invitations (unguessable hashed tokens for gift access or profile claiming)
create table if not exists public.gift_invitations (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid references public.gifts(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  invitation_type text not null default 'gift' check (invitation_type in ('gift', 'profile_claim')),
  token_hash text unique not null,
  expires_at timestamptz,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_gift_invitations_token_hash on public.gift_invitations (token_hash);
create index if not exists idx_gift_invitations_recipient on public.gift_invitations (recipient_id);

-- 6. User Preferences (synced across devices)
create table if not exists public.user_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  master_volume real not null default 0.78 check (master_volume >= 0 and master_volume <= 1),
  music_volume real not null default 0.55 check (music_volume >= 0 and music_volume <= 1),
  sound_volume real not null default 0.85 check (sound_volume >= 0 and sound_volume <= 1),
  dialogue_speed text not null default 'normal' check (dialogue_speed in ('slow', 'normal', 'fast', 'instant')),
  reduced_motion boolean not null default false,
  skip_cinematics boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 7. Personalized Santa Dialogue (per recipient and/or per gift)
create table if not exists public.personalized_dialogue (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  gift_id uuid references public.gifts(id) on delete cascade,
  dialogue_text text not null,
  sequence_order integer not null default 0,
  expression text not null default 'warm',
  created_at timestamptz not null default now()
);

create index if not exists idx_personalized_dialogue_rec on public.personalized_dialogue (recipient_id, sequence_order);

-- 8. Rate-limiting table (service_role only)
create table if not exists public.lookup_attempts (
  id bigserial primary key,
  client_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lookup_attempts_key_time on public.lookup_attempts (client_key, created_at desc);

-- 9. Optional notes left under the tree at the ending scene
create table if not exists public.recipient_messages (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  message text not null check (char_length(message) <= 1000),
  created_at timestamptz not null default now()
);

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_gifts_updated_at on public.gifts;
create trigger trg_gifts_updated_at before update on public.gifts for each row execute function public.set_updated_at();

drop trigger if exists trg_prefs_updated_at on public.user_preferences;
create trigger trg_prefs_updated_at before update on public.user_preferences for each row execute function public.set_updated_at();

-- Helper function to resolve current authenticated user's profile id
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
as $$
  select id from public.profiles where auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
as $$
  select coalesce((select is_admin from public.profiles where auth_user_id = auth.uid() limit 1), false);
$$;

-- Enable strict Row-Level Security on EVERY table
alter table public.profiles enable row level security;
alter table public.profile_aliases enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_assets enable row level security;
alter table public.gift_invitations enable row level security;
alter table public.user_preferences enable row level security;
alter table public.personalized_dialogue enable row level security;
alter table public.lookup_attempts enable row level security;
alter table public.recipient_messages enable row level security;

-- Profiles policies
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select to authenticated using (auth_user_id = auth.uid() or public.is_current_user_admin());
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (auth_user_id = auth.uid() or public.is_current_user_admin());
drop policy if exists "Admins insert profiles" on public.profiles;
create policy "Admins insert profiles" on public.profiles for insert to authenticated with check (public.is_current_user_admin() or auth_user_id = auth.uid());

-- Profile aliases policies
drop policy if exists "Users read own aliases" on public.profile_aliases;
create policy "Users read own aliases" on public.profile_aliases for select to authenticated using (profile_id = public.current_profile_id() or public.is_current_user_admin());
drop policy if exists "Admins manage aliases" on public.profile_aliases;
create policy "Admins manage aliases" on public.profile_aliases for all to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());

-- Gifts policies
drop policy if exists "Users read own sent or received gifts" on public.gifts;
create policy "Users read own sent or received gifts" on public.gifts for select to authenticated using (
  sender_id = public.current_profile_id()
  or recipient_id = public.current_profile_id()
  or public.is_current_user_admin()
);
drop policy if exists "Users insert sent gifts" on public.gifts;
create policy "Users insert sent gifts" on public.gifts for insert to authenticated with check (sender_id = public.current_profile_id() or public.is_current_user_admin());
drop policy if exists "Senders update unopened gifts" on public.gifts;
create policy "Senders update unopened gifts" on public.gifts for update to authenticated using (
  (sender_id = public.current_profile_id() and opened_at is null)
  or recipient_id = public.current_profile_id()
  or public.is_current_user_admin()
);
drop policy if exists "Senders delete unopened gifts" on public.gifts;
create policy "Senders delete unopened gifts" on public.gifts for delete to authenticated using (
  (sender_id = public.current_profile_id() and opened_at is null)
  or public.is_current_user_admin()
);

-- Gift assets policies
drop policy if exists "Users read assets for visible gifts" on public.gift_assets;
create policy "Users read assets for visible gifts" on public.gift_assets for select to authenticated using (
  exists (
    select 1 from public.gifts g
    where g.id = gift_id
      and (g.sender_id = public.current_profile_id() or g.recipient_id = public.current_profile_id() or public.is_current_user_admin())
  )
);

-- Gift invitations policies (admin & service_role; token lookup runs via server API)
drop policy if exists "Admins manage invitations" on public.gift_invitations;
create policy "Admins manage invitations" on public.gift_invitations for all to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());

-- User preferences policies
drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences" on public.user_preferences for all to authenticated using (profile_id = public.current_profile_id()) with check (profile_id = public.current_profile_id());

-- Personalized dialogue policies
drop policy if exists "Recipients and admins read dialogue" on public.personalized_dialogue;
create policy "Recipients and admins read dialogue" on public.personalized_dialogue for select to authenticated using (recipient_id = public.current_profile_id() or public.is_current_user_admin());
drop policy if exists "Admins manage dialogue" on public.personalized_dialogue;
create policy "Admins manage dialogue" on public.personalized_dialogue for all to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());

-- Recipient messages policies
drop policy if exists "Admins manage messages" on public.recipient_messages;
create policy "Admins manage messages" on public.recipient_messages for all to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());

-- Private media storage bucket (served ONLY through short-lived signed URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-media',
  'gift-media',
  false,
  41943040,
  array['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/wav','audio/mp4','audio/ogg','video/mp4','video/webm']
)
on conflict (id) do update set public = false;
