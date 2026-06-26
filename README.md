# ⚔️ Realm of Resolve

A personal, pixel-art RPG that gamifies your real life. Complete real habits and
quests across five life areas to level up a hero, fight turn-based battles on a
world map, buy gear, learn skills, and cash in Gold for real-life rewards.

- **16-bit fantasy** look · mobile-first · installable to your iPhone home screen
- **Local-first**: runs fully on-device with zero setup
- **Optional cloud sync** (Supabase) + **push reminders** (Vercel Cron) when you want them

---

## 1. Quick start (local, no accounts)

```bash
npm install
npm run dev
```

Open the printed **Local** URL. Everything is saved on the device (IndexedDB).
That's it — the whole game works with no backend.

### Play on your iPhone (same Wi-Fi)

```bash
npm run dev   # note the "Network" URL it prints
```

Open that `http://192.168.x.x:5173/` URL in **Safari** → Share → **Add to Home
Screen**. (Data stays on that device until you enable cloud sync below.)

### Production build

```bash
npm run build     # outputs to dist/
npm run preview   # serve the build locally
```

---

## 2. Enable cloud sync (Supabase) — optional

Lets you use the same save across iPhone + desktop, with a backup.

1. Create a free project at <https://supabase.com>.
2. In **SQL Editor**, paste & run `supabase/migrations/0001_init.sql`.
3. In **Project Settings → API**, copy the **Project URL** and **anon public key**.
4. Create `.env` (copy from `.env.example`) and set:
   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
   ```
5. Restart `npm run dev`. You'll now get a **magic-link sign-in** (no password);
   your save lives in Supabase, secured by row-level security (only you can read it).

> Auth uses email magic links. In Supabase **Authentication → URL Configuration**,
> add your site URL (e.g. `http://localhost:5173` and your Vercel URL) to the
> redirect allow-list.

---

## 3. Deploy to the web (Vercel) — optional

1. Put this folder in a Git repo and push to GitHub (`git init`, commit, push).
2. Import it at <https://vercel.com> (framework preset: **Vite**).
3. Add the same `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` env vars in Vercel.
4. Deploy. Open the `*.vercel.app` URL in iPhone Safari → **Add to Home Screen**.

---

## 4. Push reminders — optional (needs cloud + deploy)

1. Generate VAPID keys:
   ```bash
   npx web-push generate-vapid-keys
   ```
2. Set env vars in **Vercel** (Project → Settings → Environment Variables):
   ```
   VITE_VAPID_PUBLIC_KEY   = <public key>     # also add to your local .env
   VAPID_PUBLIC_KEY        = <public key>
   VAPID_PRIVATE_KEY        = <private key>
   VAPID_SUBJECT           = mailto:you@example.com
   SUPABASE_URL            = https://YOUR-PROJECT.supabase.co
   SUPABASE_SERVICE_ROLE_KEY = <service role key>   # Settings → API (keep secret)
   CRON_SECRET             = <any random string>
   ```
3. Redeploy. The daily reminder runs via `vercel.json` cron (default 19:00 UTC —
   edit the schedule there). In the app: **Hero → Settings → Daily push reminders**
   (works once the PWA is added to the home screen on iOS 16.4+).

---

## 5. Make it yours

All game design lives in plain TypeScript under `src/config/` — edit and reload:

| File | What |
|------|------|
| `categories.ts` | The 5 life areas → stats (also rename in-app in Settings) |
| `balance.ts` | XP/level curves, rewards, penalties, energy — all the numbers |
| `skills.ts` | Per-category skill trees |
| `items.ts` | Shop gear & consumables |
| `enemies.ts` | Monsters & bosses |
| `world.ts` | World-map regions & stages |
| `seed.ts` | Starter habits / quests / rewards on a fresh save |

In-app you can add/edit habits, quests and rewards freely, rename life areas, and
customize your hero (Settings).

---

## 6. Architecture

- **Vite + React + TypeScript + Tailwind**, mobile-first.
- **Zustand** store holds the single `GameState`; pure game logic in `src/game/`
  (stats, combat, economy, tasks) keeps it testable and storage-agnostic.
- **Repository pattern** (`src/data/`): `LocalRepository` (IndexedDB) or
  `SupabaseRepository` (JSONB document) — selected automatically from env. Game
  logic & UI are identical either way.
- **PWA**: hand-written service worker (`public/sw.js`) for offline app-shell +
  push; manifest + icons for home-screen install.
- **Audio**: code-generated 8-bit SFX (ZzFX), no audio files.

## Dev scripts

```bash
npm run dev         # dev server
npm run build       # production build
npm run typecheck   # tsc --noEmit
npm run smoke       # headless play-through (onboard → battle), reports console errors
npm run shots       # capture screenshots of each screen to /tmp/rr-*.png
npm run icons       # regenerate PWA icons
```
