# Recap Twin

Drop your YouTube Recap 2026 screenshot, meet your **Recap Twin**: the person whose year on YouTube overlaps yours the most. See how many other Top Fans of your creators are here, and send friends a "match with me" link.

- Screenshots are read **in the browser** (Tesseract.js from jsDelivr). Nothing is uploaded.
- No login. Matching is done on the creators and topics people confirm.
- Live usage counter, sponsor banner and Buy Me a Coffee are all set with env vars.

Stack: Next.js 16 (App Router, Cache Components), Tailwind v4, Supabase (Postgres via RPC), Vercel.

## Deploy on Vercel

1. **Database (once).** Copy `.env.example` to `.env.local` and fill in `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `DATABASE_URL` (with your database password). Then run:
   ```bash
   npm install
   npm run db:setup
   ```
   This applies everything in `supabase/migrations/`. If you see an IPv6/timeout error, use the **Session pooler** connection string from Supabase → Connect.
2. **Import the repo** in Vercel (framework: Next.js, no build settings to change).
3. **Add environment variables** in Vercel → Project → Settings → Environment Variables:

   | Variable | Required | What |
   |---|---|---|
   | `SUPABASE_URL` | yes | `https://<ref>.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | yes | `sb_publishable_…` (server-side only) |
   | `IP_SALT` | recommended | any long random string (hashes IPs for abuse limits) |
   | `NEXT_PUBLIC_SITE_URL` | recommended | your domain, e.g. `https://recaptwin.com` (link previews) |
   | `YOUTUBE_API_KEY` | optional | YouTube Data API v3 key → channel avatars + subscriber counts |
   | `NEXT_PUBLIC_BMC_URL` | optional | your Buy Me a Coffee page |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | optional | shows a "Your brand here → Sponsor" slot |
   | `NEXT_PUBLIC_SPONSOR_NAME` / `_URL` / `_TEXT` / `_IMG` | optional | fill in when a sponsor signs; the banner appears |

   `NEXT_PUBLIC_*` values are baked in at build time: **redeploy** after changing them.
   Don't add `DATABASE_URL` to Vercel. It's only for `npm run db:setup` on your machine.
4. **Deploy.** Country, city and distance between twins come from Vercel's IP geo headers automatically. Locally they show as "an unknown place".

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

`test-screenshots/` has sample Recap-style images for trying the upload flow.

## How matching works

Each confirmed item is normalized ("The Sidemen!" → `sidemen`). The database shortlists everyone sharing at least one item. The server scores each person with a weighted overlap: a shared Top Fan creator counts ×3. The score is `√(shared ÷ total) × 100`. The best score wins, nudged slightly toward people who left a handle and people in another country. The twin updates as people join. Handles are swapped both ways: you see your twin's @ only after sharing yours.

Not affiliated with YouTube or Google.
