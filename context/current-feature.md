# Current Feature

Stats & sidebar: the dashboard sidebar shows the system item types and the user's collections from the Neon database instead of mock data, and the main-area stats read from the database. Spec: `context/features/stats-sidebar-spec.md`.

## Status

Completed

 ## Goals

 - Stats in the main area show database data; the current design and layout stay the same
 - Sidebar shows the item types from the database, each with its icon, linking to `/items/[typename]`
 - A "View all collections" link sits under the sidebar collections list and goes to `/collections`
 - Favorite collections keep their star icon
 - Each recent collection shows a colored circle based on the most-used item type in that collection
 - `src/lib/db/items.ts` holds the item database functions, following `src/lib/db/collections.ts`

 ## Notes

 - Builds on Dashboard items: stats already read from the database (`StatsOverview.tsx` with `getItemStats` and `getCollectionStats`), and `src/lib/db/items.ts` already exists. Goals 1 and 6 need a check, not new work, unless the sidebar needs new item queries
 - Builds on Dashboard collections: `src/lib/db/collections.ts` (`getRecentCollections`, `rankTypes` for the most-used type), `src/lib/db/users.ts` (`getCurrentUserId()`)
 - Builds on Dashboard UI phase 2: `src/components/layout/AppSidebar.tsx` reads `collections`, `itemTypes` and `currentUser` from `src/lib/mock-data.ts`; it shows 5 recent collections with a `Folder` icon today
 - Type routes: `ITEM_TYPE_META` in `src/lib/constants/item-types.ts` uses plural routes (`/items/snippets`); the spec says `/items/[typename]`. Neither `/items/*` nor `/collections` has a page yet, so the links will 404 until those routes exist
 - Colors: `ITEM_TYPE_META` has `textClass`, `ringClass` and `borderClass` but no background class, so a filled circle needs a new literal class per type (the collection cards color their border with `ringClass`)
 - `cacheComponents` is on: the sidebar's database reads must sit inside `<Suspense>` or use `"use cache"` (`node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md`)
 - No auth yet: every query filters by the demo user's `userId` (`context/project-overview.md`, Security & Data Rules 1)
 - Out of scope: the sidebar user area (`SidebarUser.tsx`) still reads `currentUser` from mock data; the spec does not mention it
 - Out of scope: the `/items/[type]` and `/collections` pages themselves
 - Decision: type links keep the plural routes from `ITEM_TYPE_META` (`/items/snippets`), matching `project-overview.md`; `[typename]` in the spec is read as the route segment, not the singular DB name
 - Decision: system item types come from a new `src/lib/db/item-types.ts` (`getSystemItemTypes`), one file per model like `collections.ts` and `items.ts`; system types have `userId` null, so that query has no user filter
 - Decision: the colored circle uses a new `bgClass` on `ITEM_TYPE_META`; collections with no items get a neutral `bg-muted-foreground` circle
 - Seed data has no favorite collections, so the Favorites group stays hidden (and the stat shows 0) until a collection is favorited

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
