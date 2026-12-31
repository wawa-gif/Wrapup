-- ============================================================================
-- WrapUp Migration 006 — Nyota: Where Moments Meet 3D Blind Box for Michyla
--
-- Adds a sealed interactive 3D blind box gift from the Nyota "Where Moments Meet"
-- series to Michyla's profile and updates her third Santa dialogue line.
-- ============================================================================

insert into public.gifts (
  id, recipient_id, title, description, message, gift_type, gift_payload,
  wrapping_style, paper_color, ribbon_color, is_anonymous, status
) values (
  '33333333-3333-4333-8333-333333331502',
  '11111111-1111-4111-8111-111111111105',
  'Nyota: Where Moments Meet (3D Blind Box)',
  'Shake, tear open the foil, and meet Nyota & Lumi.',
  'Happy New Year! Shake the box first — then tear open the foil to see which Nyota moment you pulled.',
  'blind_box',
  '{"blindBoxSeries":"nyota_where_moments_meet"}'::jsonb,
  'stars',
  '#6A8376',
  '#F0C76B',
  false,
  'wrapped'
)
on conflict (id) do nothing;

update public.personalized_dialogue
set dialogue_text = 'Someone tucked a Nyota: Where Moments Meet blind box right beside the midnight clock for you!'
where id = '44444444-4444-4444-8444-444444441503';
