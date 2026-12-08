# Current Feature

Production deploy and lessons log: DevStash runs on Vercel against the Neon `production` branch, dependencies are on their latest safe versions, and errors fixed in a session are recorded in `context/lessons.md`. No spec file: requested in session.

## Status

Completed

 ## Goals

 - First Vercel production deploy builds and serves `/dashboard`
 - The Neon `production` branch has the schema (`20261206171513_init`) and the seed data
 - Dependencies updated to their latest patch and minor versions; build warnings explained
 - `context/lessons.md` records each error or bug hit and fixed in a session, with symptom, cause, fix and rule
 - The workflow (`context/ai-interaction.md`) and the `/load-feature`, `/implement-feature` and `/ship-feature` skills read and update `context/lessons.md`
 - `CLAUDE.md` points at `context/lessons.md` as the place to start

 ## Notes

 - Vercel project `devstash` (Hobby), production URL `devstash-gamma-ashy.vercel.app`, deploys `main` from `github.com/gonzaloin11/devstash`
 - Vercel env vars, Production scope only: `DATABASE_URL` (Neon pooled URL, host has `-pooler`) and `DIRECT_URL` (same URL without `-pooler`). Preview and Development have none
 - The build does not run migrations: each new migration needs `npx prisma migrate deploy` against the production `DIRECT_URL` (see `context/lessons.md`, Deploy)
 - The production seed created the demo user with the public dev password from `prisma/seed-data.ts`. Delete or rotate it in production before Auth.js ships
 - Env files live in `src/` (`src/.env` for development, `src/.env.production` for production), so Next.js does not load them; load `src/.env` into the shell for local builds
 - Decision: ESLint stays on 9 until `eslint-config-next` bundles plugins that accept ESLint 10. Prisma 8 (release candidate), TypeScript 7 and `@types/node` 26 were skipped as major upgrades
 - Decision: `/dashboard` keeps failing when the demo user is missing; production was seeded instead of adding an empty-state fallback
 - Remaining build-log warning `Unknown env config "cache-dir"` comes from Vercel's npm setup, not this repo

 ## History
 <!-- Keep this updated. Earliest to latest -->

 - **2026-11-23 — Initial Next.js + Tailwind setup** (Completed): Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 via Turbopack. Removed default `public/` SVGs, trimmed boilerplate in `globals.css`, `layout.tsx` and `page.tsx`. Added `CLAUDE.md` and `context/` docs. Commit `e216c5a`, pushed to `origin/master`.
 - **2026-11-23 — Dashboard mock data** (Completed): `src/lib/mock-data.ts` with `currentUser`, `itemTypes`, `collections` and `items` for the dashboard UI until the database exists.
 - **2026-11-24 — Dashboard UI phase 1** (Completed): shadcn/ui (base-nova) with `button` and `input`, `/dashboard` route and layout, dark mode by default, `TopBar` with search and "New item" (display only), "Sidebar" and "Main" placeholders.
 - **2026-11-24 — Dashboard UI phase 2** (Completed): collapsible shadcn sidebar (icon rail when collapsed, drawer below 1024px) with colored item type links to `/items/TYPE`, favorite and top 5 recent collections, and a user avatar area; toggle in `TopBar`.
 - **2026-11-27 — Dashboard UI phase 3** (Completed): main area with 4 stats cards (items, collections, favorite items, favorite collections), recent collections grid, pinned items and 10 recently used items, each list with an empty state. Data from `src/lib/mock-data.ts` via `src/lib/dashboard.ts`; adds shadcn `card` and `badge`.
 - **2026-12-06 — Database setup: Prisma 7 + Neon** (Completed): Prisma 7.10.1 (pinned) with `prisma-client` generator to `src/generated/prisma`, `prisma7.config.ts`, `@prisma/adapter-pg` client singleton in `src/lib/prisma.ts`. Initial schema (app models + Auth.js models, FK indexes, cascade/restrict/set-null deletes) as migration `20261206171513_init` on the Neon development branch. `prisma/seed.ts` upserts the 7 system item types (`npx prisma db seed`). Env: pooled `DATABASE_URL` for the app, direct `DIRECT_URL` for the CLI.
 - **2026-12-07 — Seed data** (Completed): `prisma/seed.ts` now also seeds the demo user (`demo@devstash.io`, bcryptjs 12 rounds), 5 collections and 18 items from `prisma/seed-data.ts`; the demo user's items are recreated on every run, so re-runs add no duplicates. The Neon development branch had auto-deleted (Console default "Automatically delete branch after 1 day"), so it was recreated from `production` without expiration and `20261206171513_init` re-applied with `prisma migrate deploy`. `production` has no migrations yet.
 - **2026-12-07 — Dashboard collections** (Completed): the dashboard's stats and 6 recent collection cards read from Neon through `src/lib/db/collections.ts` (scoped to the demo user until auth), inside `<Suspense>`; card border color comes from the collection's most-used item type and each card shows its type icons. Items, item stats and sidebar collections stay on mock data.
 - **2026-12-08 — Dashboard items** (Completed): the dashboard's pinned and recently used items and the item stats read from Neon through `src/lib/db/items.ts` in one `<Suspense>` (`DashboardItems.tsx`); each item's icon, border and type tag come from its item type, and the Pinned section hides when empty. Seed data now gives 10 items tags, pins, favorites and `lastUsedAt`. Commit `8d1f7b5`, merged to `main` and pushed to `origin/main`.
 - **2026-12-08 — Stats & sidebar** (Completed): the sidebar's item types (`src/lib/db/item-types.ts`) and its favorite and 5 recent collections read from Neon inside `<Suspense>`; each recent collection shows a dot colored by its most-used type (new `bgClass` on `ITEM_TYPE_META`), and a "View all collections" link goes to `/collections`.
 - **2026-12-08 — Production deploy & dependency update** (Completed): first Vercel production deploy. Added `DATABASE_URL` and `DIRECT_URL` (Production scope) to Vercel after the build failed with `DATABASE_URL is not set`, applied `20261206171513_init` to the Neon `production` branch with `prisma migrate deploy` (needed `connect_timeout=30` for the cold start), and seeded it so `/dashboard` returns 200. Bumped next and eslint-config-next to 16.5.1, react and react-dom to 19.3.1, Tailwind to 4.3.5, lucide-react, shadcn and @types/react; ESLint stays on 9 for peer compatibility. Commit `95ba2e5`, pushed to `origin/main`.
 - **2026-12-08 — Lessons log** (Completed): new `context/lessons.md` with 8 lessons from deploy, database, local environment, dependencies and account security. `CLAUDE.md` starts from it and loads it as a context file (also fixed the broken `@context/ current-feature.md` import). The workflow gains a Lessons step (step 6), and `/load-feature`, `/implement-feature` and `/ship-feature` read or append lessons; a session with no fixed error adds none.
