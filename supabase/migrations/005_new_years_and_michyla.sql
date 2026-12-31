-- ============================================================================
-- WrapUp Migration 005 — New Year's Recipient Addition (Michyla)
--
-- Registers Michyla (Michyla, Mio, Mich, Wiennie) with editable holiday /
-- New Year's Santa dialogue. ZERO gifts or personal messages are hardcoded —
-- prepare her gift, letter, or 3D blind box inside Santa's Workshop (/admin).
-- ============================================================================

insert into public.profiles (id, username, display_name)
values ('11111111-1111-4111-8111-111111111105', 'michyla', 'Michyla')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.profile_aliases (profile_id, alias, normalized_alias)
values
  ('11111111-1111-4111-8111-111111111105', 'Michyla', 'michyla'),
  ('11111111-1111-4111-8111-111111111105', 'Mio', 'mio'),
  ('11111111-1111-4111-8111-111111111105', 'Mich', 'mich'),
  ('11111111-1111-4111-8111-111111111105', 'Wiennie', 'wiennie')
on conflict (profile_id, normalized_alias) do nothing;

insert into public.personalized_dialogue (id, recipient_id, dialogue_text, sequence_order, expression) values
  ('44444444-4444-4444-8444-444444441501', '11111111-1111-4111-8111-111111111105', 'Ah, [Name]! Welcome in from the midnight snow — just in time to ring in the New Year!', 1, 'delighted'),
  ('44444444-4444-4444-8444-444444441502', '11111111-1111-4111-8111-111111111105', 'Let me check my brass-bound ledger... yes, your name is right here beside the firelight.', 2, 'checking_list'),
  ('44444444-4444-4444-8444-444444441503', '11111111-1111-4111-8111-111111111105', 'Someone wanted to make sure you started the year with something special waiting beside the midnight clock.', 3, 'warm')
on conflict (id) do update set
  dialogue_text = excluded.dialogue_text,
  expression = excluded.expression,
  sequence_order = excluded.sequence_order;
