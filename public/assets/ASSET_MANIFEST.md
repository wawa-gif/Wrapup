# WrapUp Asset Manifest

This manifest documents every visual and audio asset used by **WrapUp**, along with instructions for replacing any procedural or synthesized asset with custom hand-painted artwork or studio recordings.

## 1. Visual Artwork (Procedural Hand-Painted Layers)

By default, WrapUp generates layered, textured 2D gouache-style artwork at runtime on offscreen HTML5 canvases in `src/animations/painterlyTextures.ts`. This ensures:
- Zero broken external links or mismatched stock art.
- Crisp alpha cutouts, organic brush textures, and exact coordinate alignment across resolutions.
- Strict adherence to the WrapUp palette (`#101522`, `#1E2D49`, `#48658B`, `#8DAACD`, `#DCE5F0`, `#E8BA7C`, `#D98C55`, `#F0EBDF`).

To replace any layer with custom hand-painted PNG/WebP artwork, save the files into the matching folder below and update the loader in `src/animations/painterlyTextures.ts`:

| Folder | Layer / Asset | Recommended Size | Notes |
| --- | --- | --- | --- |
| `public/assets/backgrounds/` | `sky_night.png`, `stars_layer.png` | 1920x1080 | Deep blue midnight sky, soft cloud wisps |
| `public/assets/environments/` | `mountains_far.png`, `trees_back.png`, `hills_mid.png`, `snow_foreground.png`, `footprint.png` | 1920x1080 (transparent PNG) | Layered parallax silhouettes |
| `public/assets/cabin/` | `cabin_body.png`, `cabin_door.png`, `cabin_light_spill.png`, `cabin_interior_bg.png`, `fireplace_frames.png`, `tree_decorated.png`, `desk_and_list.png` | Transparent PNG matching logical coordinates | Separate door allows hinged open animation |
| `public/assets/characters/` | `traveler_walk_0..3.png`, `traveler_knock.png`, `traveler_idle.png` | 240x320 transparent PNG | Winter coat, boots, animated scarf |
| `public/assets/santa/` | `santa_body.png`, `santa_expr_warm.png`, `santa_expr_surprised.png`, `santa_expr_thinking.png`, `santa_expr_checking_list.png`, `santa_expr_searching.png`, `santa_expr_delighted.png`, `santa_expr_fond.png` | 520x620 transparent PNG | Separate eyes/expression layers enable blinking |
| `public/assets/gifts/` | `gift_box_template.png`, `ribbon_overlay.png` | 480x480 transparent PNG | Optional — gift reveal also supports dynamic wrapping colors |
| `public/assets/particles/` | `snowflake.png`, `smoke_puff.png`, `star_sparkle.png`, `glow_soft.png` | 64x64 – 256x256 soft alpha PNG | Reusable particle textures |
| `public/assets/textures/` | `paper_grain.png`, `parchment_bg.png` | 512x512 seamless tile | Subtle watercolor paper tooth |
| `public/assets/fonts/` | `Caveat`, `CormorantGaramond` `.woff2` | Self-hosted fonts | Optional offline replacement for Google Fonts |

## 2. Audio Assets (Generated Original WAVs)

All audio files below are originally synthesized by `scripts/generate-audio.mjs` (`npm run generate:audio`). You may replace any file in place with a licensed recording of the same filename:

| Path | Purpose | Loop |
| --- | --- | --- |
| `public/assets/audio/music/outdoor_piano.wav` | Gentle felt-piano winter lullaby | Yes |
| `public/assets/audio/music/cabin_christmas.wav` | Warm hearthside piano & celesta loop | Yes |
| `public/assets/audio/ambience/winter_wind.wav` | Soft winter breeze & distant bells | Yes |
| `public/assets/audio/ambience/fireplace_crackle.wav` | Cozy crackling hearth ambience | Yes |
| `public/assets/audio/effects/menu_hover.wav` | Subtle star hover chime | No |
| `public/assets/audio/effects/menu_select.wav` | Warm selection bell | No |
| `public/assets/audio/effects/footstep_snow_1.wav` | Snow crunch variant 1 | No |
| `public/assets/audio/effects/footstep_snow_2.wav` | Snow crunch variant 2 | No |
| `public/assets/audio/effects/footstep_snow_3.wav` | Snow crunch variant 3 | No |
| `public/assets/audio/effects/door_knock.wav` | Three soft wooden knocks | No |
| `public/assets/audio/effects/door_open.wav` | Wooden latch & gentle creak | No |
| `public/assets/audio/effects/dialogue_blip.wav` | Gentle storybook typewriter tick | No |
| `public/assets/audio/effects/paper_rustle.wav` | Soft parchment rustle | No |
| `public/assets/audio/effects/gift_unwrap.wav` | Ribbon slide & wrapping paper rustle | No |
| `public/assets/audio/effects/magic_chime.wav` | Warm shimmering chord for gift reveal | No |
| `public/assets/audio/effects/floor_creak.wav` | Quiet wooden cabin creak | No |

## 3. Recipient Media Uploads

In local development, `/admin` uploads media to `public/uploads/` (git-ignored). In production, media uploads go to the Supabase Storage bucket `gift-media`.
