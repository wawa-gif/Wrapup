-- Expand WrapUp gifts to support interactive 3D blind boxes (`blind_box`)
-- and seed custom Santa dialogue + 1 blind box gift each for Chelsea, Raeka, Paul, and Ram
-- (zero pre-made letters so the owner can attach their own personal letters in /admin).

alter table public.gifts drop constraint if exists gifts_gift_type_check;
alter table public.gifts
  add constraint gifts_gift_type_check check (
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
      'mystery',
      'file',
      'blind_box'
    )
  );

-- ── Personalized Santa Dialogue ─────────────────────────────────────────────
insert into public.personalized_dialogue (id, recipient_id, dialogue_text, sequence_order, expression) values
  -- Chelsea (China)
  ('44444444-4444-4444-8444-444444441101', '11111111-1111-4111-8111-111111111101', 'Ah, [Name]! All the way from China, and you still made it to the cabin tonight!', 1, 'delighted'),
  ('44444444-4444-4444-8444-444444441102', '11111111-1111-4111-8111-111111111101', 'Different skyline, different winter air — yet the same stars shining over all of us.', 2, 'fond'),
  ('44444444-4444-4444-8444-444444441103', '11111111-1111-4111-8111-111111111101', 'Someone tucked a very special Hirono blind box under the pine for you.', 3, 'warm'),

  -- Raeka (Ilocos / province)
  ('44444444-4444-4444-8444-444444441201', '11111111-1111-4111-8111-111111111102', 'Oh, [Name]! Did you bring some of that calm Ilocos breeze with you?', 1, 'delighted'),
  ('44444444-4444-4444-8444-444444441202', '11111111-1111-4111-8111-111111111102', 'Hope province life is giving you slow mornings, good food, and quiet nights.', 2, 'fond'),
  ('44444444-4444-4444-8444-444444441203', '11111111-1111-4111-8111-111111111102', 'Someone left a cheeky little Fuggler Alley Cat blind box waiting for you by the tree!', 3, 'warm'),

  -- Paul (missing Raeka / playing)
  ('44444444-4444-4444-8444-444444441301', '11111111-1111-4111-8111-111111111103', 'Ho, ho, ho! Well, well — look who finally paused his game to knock!', 1, 'delighted'),
  ('44444444-4444-4444-8444-444444441302', '11111111-1111-4111-8111-111111111103', 'Let me guess... either mid-match, or quietly missing Raeka a little extra tonight?', 2, 'thinking'),
  ('44444444-4444-4444-8444-444444441303', '11111111-1111-4111-8111-111111111103', 'Hold the queue for a minute, Pao — your matching Fuggler blind box is right under the tree.', 3, 'warm'),

  -- Ram (playing Roblox / rest)
  ('44444444-4444-4444-8444-444444441401', '11111111-1111-4111-8111-111111111104', 'Whoa there, [Name]! Did you just sprint straight out of a Roblox server into my cabin?', 1, 'surprised'),
  ('44444444-4444-4444-8444-444444441402', '11111111-1111-4111-8111-111111111104', 'Promise old Santa you''ll drink some water and get real sleep tonight, alright?', 2, 'fond'),
  ('44444444-4444-4444-8444-444444441403', '11111111-1111-4111-8111-111111111104', 'Someone left a chaotic little Fuggler blind box here with your name all over it.', 3, 'delighted')
on conflict (id) do update set
  dialogue_text = excluded.dialogue_text,
  expression = excluded.expression,
  sequence_order = excluded.sequence_order;

-- ── 3D Blind Boxes (1 per friend; attach your own letters in /admin) ────────
insert into public.gifts (
  id, recipient_id, title, description, message, gift_type, gift_payload,
  wrapping_style, paper_color, ribbon_color, is_anonymous, status
) values
  -- Chelsea
  (
    '33333333-3333-4333-8333-333333331102',
    '11111111-1111-4111-8111-111111111101',
    'Hirono: In Between Places (3D Blind Box)',
    'Shake, tear, and unbox your own little traveler.',
    'Since I can''t hand you a real blind box right now, here is a tiny 3D one to shake and open tonight.',
    'blind_box',
    '{"blindBoxSeries":"hirono_in_between"}'::jsonb,
    'snowflake', '#2B3B4E', '#D9A86C', false, 'wrapped'
  ),

  -- Raeka
  (
    '33333333-3333-4333-8333-333333331202',
    '11111111-1111-4111-8111-111111111102',
    'Fuggler: Alley Cat (3D Blind Box)',
    'Fuzzy, crooked-toothed, and full of mischief.',
    'Shake the box first — then rip open the foil to meet your Alley Cat gremlin!',
    'blind_box',
    '{"blindBoxSeries":"fuggler_alley_cat"}'::jsonb,
    'twine', '#8B6B47', '#E07A3F', false, 'wrapped'
  ),

  -- Paul
  (
    '33333333-3333-4333-8333-333333331302',
    '11111111-1111-4111-8111-111111111103',
    'Fuggler: Alley Cat (3D Blind Box)',
    'Matching Alley Cat pull with Raeka!',
    'Shake, tear, and compare pulls with Raeka.',
    'blind_box',
    '{"blindBoxSeries":"fuggler_alley_cat"}'::jsonb,
    'twine', '#8B6B47', '#E07A3F', false, 'wrapped'
  ),

  -- Ram
  (
    '33333333-3333-4333-8333-333333331402',
    '11111111-1111-4111-8111-111111111104',
    'Fuggler: Classic Mischief (3D Blind Box)',
    'A goofy plush gremlin to guard your desk while you sleep.',
    'Shake, tear open the foil, and meet your chaotic little buddy.',
    'blind_box',
    '{"blindBoxSeries":"fuggler_classic"}'::jsonb,
    'twine', '#6D5440', '#78B06E', false, 'wrapped'
  )
on conflict (id) do nothing;
