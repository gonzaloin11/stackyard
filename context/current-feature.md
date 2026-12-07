# Current Feature

Dashboard collections: replace the mock recent collections in the dashboard main area with real collections from the Neon database through Prisma. Spec: `context/features/dashboard-collections-spec.md`.

## Status

Completed

 ## Goals

 - `src/lib/db/collections.ts` holds the collection data fetching functions
 - Collections are fetched directly in a server component (no API route, no client fetch)
 - Each collection card's border color comes from the most-used item type in that collection
 - Each collection card shows small icons of every item type in that collection
 - Keep the current design: 6 recent collection cards, same grid and card layout
 - Collection stats (collections, favorite collections) come from the database
 - Out of scope: items under the collections (pinned, recently used) stay on mock data

 ## Notes

 - Builds on Dashboard UI phase 3 (`src/app/dashboard/page.tsx`, `src/components/dashboard/CollectionCard.tsx`, `src/components/dashboard/StatsCards.tsx`, `src/lib/dashboard.ts`) and Seed data (demo user `demo@devstash.io`, 5 collections, 18 items on the Neon development branch)
 - Prisma client singleton is `src/lib/prisma.ts` (pooled `DATABASE_URL`)
 - No auth yet: queries are scoped to the seeded demo user's id, looked up by email, until Auth.js lands. Every query still filters by `userId` (`context/project-overview.md`, Security & Data Rules 1)
 - `cacheComponents` is on: uncached database reads must sit inside `<Suspense>` (`node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md`, "Streaming uncached data")
 - Look reference: `context/screenshots/dashboard-ui-main.png` (colored card borders, type icons at the card bottom); layout is already there
 - Out of scope: the sidebar collections lists still read `src/lib/mock-data.ts`; item stats and item lists also stay on mock data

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
