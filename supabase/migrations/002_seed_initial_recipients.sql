-- ============================================================================
-- WrapUp Migration 002 — Seed Initial Registered Recipients & Aliases
--
-- IMPORTANT: Zero gifts or personal messages are hardcoded here.
-- The owner prepares each recipient's gifts, letters, custom dialogue, and
-- private claim links securely inside Santa's Workshop (/admin).
-- ============================================================================

-- 1. Chelsea (Chelsea, Che, Chloe, Chels)
insert into public.profiles (id, username, display_name)
values ('11111111-1111-4111-8111-111111111101', 'chelsea', 'Chelsea')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.profile_aliases (profile_id, alias, normalized_alias)
values
  ('11111111-1111-4111-8111-111111111101', 'Chelsea', 'chelsea'),
  ('11111111-1111-4111-8111-111111111101', 'Che', 'che'),
  ('11111111-1111-4111-8111-111111111101', 'Chloe', 'chloe'),
  ('11111111-1111-4111-8111-111111111101', 'Chels', 'chels')
on conflict (profile_id, normalized_alias) do nothing;

-- 2. Raeka (Raeka, vyrae, Rika)
insert into public.profiles (id, username, display_name)
values ('11111111-1111-4111-8111-111111111102', 'raeka', 'Raeka')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.profile_aliases (profile_id, alias, normalized_alias)
values
  ('11111111-1111-4111-8111-111111111102', 'Raeka', 'raeka'),
  ('11111111-1111-4111-8111-111111111102', 'vyrae', 'vyrae'),
  ('11111111-1111-4111-8111-111111111102', 'Rika', 'rika')
on conflict (profile_id, normalized_alias) do nothing;

-- 3. Paul (Paul, Pao, Siopao)
insert into public.profiles (id, username, display_name)
values ('11111111-1111-4111-8111-111111111103', 'paul', 'Paul')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.profile_aliases (profile_id, alias, normalized_alias)
values
  ('11111111-1111-4111-8111-111111111103', 'Paul', 'paul'),
  ('11111111-1111-4111-8111-111111111103', 'Pao', 'pao'),
  ('11111111-1111-4111-8111-111111111103', 'Siopao', 'siopao')
on conflict (profile_id, normalized_alias) do nothing;

-- 4. Ram (Ram, Miguel, Liwanag)
insert into public.profiles (id, username, display_name)
values ('11111111-1111-4111-8111-111111111104', 'ram', 'Ram')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.profile_aliases (profile_id, alias, normalized_alias)
values
  ('11111111-1111-4111-8111-111111111104', 'Ram', 'ram'),
  ('11111111-1111-4111-8111-111111111104', 'Miguel', 'miguel'),
  ('11111111-1111-4111-8111-111111111104', 'Liwanag', 'liwanag')
on conflict (profile_id, normalized_alias) do nothing;
