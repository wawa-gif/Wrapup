# WrapUp — A Pixel-Art Christmas Narrative & Social Gifting Experience

*Something special is waiting for you.*

**WrapUp** is an atmospheric, *Until Then*-inspired 2D pixel-art Christmas narrative game and social gifting platform. Santa's cabin is the warm meeting point connecting everyone: visitors walk through the snow, knock on the door, receive personalized gifts from multiple people, claim their profile to sync across devices, or leave wrapped presents with Santa for someone they care about.

---

## Quick Start (Local Development)

```bash
npm install
npm run generate:audio   # Generates 16 original WAV music/ambience/SFX files
npm run dev
```

Visit:
- **Player experience:** `http://localhost:5173/` (`Start`, `Send a Gift`, `My Gifts`, `Options`, `Credits`)
- **Santa's Workshop (Admin):** `http://localhost:5173/admin` (default local passcode: `northpole`, override with `WRAPUP_LOCAL_ADMIN_PASSWORD` in `.env.local`)

## Initial Registered Recipient Profiles

Only identities and aliases are seeded — **zero gifts or personal messages are hardcoded**. Configure gifts, custom Santa dialogue, and private claim links inside `/admin` or via **Send a Gift**:

| Recipient | Accepted Names & Aliases (case-insensitive) |
| --- | --- |
| **Chelsea** | `Chelsea`, `Che`, `Chloe`, `Chels` |
| **Raeka** | `Raeka`, `vyrae`, `Rika` |
| **Paul** | `Paul`, `Pao`, `Siopao` |
| **Ram** | `Ram`, `Miguel`, `Liwanag` |

## Security & Cross-Device Identity

- **Normalized PostgreSQL schema** in [`supabase/migrations/001_wrapup_social_schema.sql`](./supabase/migrations/001_wrapup_social_schema.sql) and [`supabase/migrations/002_seed_initial_recipients.sql`](./supabase/migrations/002_seed_initial_recipients.sql).
- **Private storage** (`gift-media` bucket, `public = false`) served via short-lived signed URLs.
- **No name-guessing leaks:** entering a matching name or alias alone never exposes private gifts, sender names, or messages. Visitors verify via Supabase Auth (magic link/OTP/Google) or a secure private invitation link.
- **Profile claiming:** recipients arriving via a `profile_claim` or gift invite can claim an unclaimed profile once and keep all aliases & gifts synced across phone and laptop.
- **Anonymous senders:** gifts marked anonymous display as *"A Secret Friend"* on recipient views while remaining visible to the sender in **My Gifts**.

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Supabase migrations, Auth setup, and Vercel environment variables.

*Wrapped with love.*
