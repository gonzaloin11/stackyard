# Current Feature: Cleanup context drift and housekeeping

## Status

In Progress

## Goals

- `CLAUDE.md` describes `src/app/globals.css` as it is: the `tailwindcss`, `tw-animate-css` and `shadcn/tailwind.css` imports, the `dark` custom variant, the item type colors in `@theme`, the shadcn tokens in `:root` / `.dark`, and base styles in `@layer base`
- `CLAUDE.md` says the Geist variables are mapped to `font-sans` / `font-mono` by `@theme inline` in `globals.css`
- `context/project-overview.md` matches the repo: the Prisma config file is `prisma7.config.ts`, the dashboard home is `src/app/dashboard/` (layout + page), and screenshot paths use `context/Screenshots/`
- The "Lessons log" history entry notes that `/feature` has since replaced `/load-feature`, `/implement-feature` and `/ship-feature`
- Pending housekeeping is committed: the deleted old skills, the new `cleanup`, `feature` and `list-components` skills, `.claude/settings.json`, `context/features/add-pro-badge-sidebar.md`, and the `next dev` block in `AGENTS.md`

## Notes

- Comes from `/cleanup run` items 2, 3, 5, 6 and 7. Docs and repo housekeeping only; no app code changes.
- Out of scope (not chosen): trimming unused exports in `src/lib/mock-data.ts`, adding Prisma/Neon/shadcn and DB commands to `CLAUDE.md`, adding `DIRECT_URL` to `src/.env.production`, the create-next-app README and `"name": "my-app"`, and the stale `origin/master` default branch.
- `.claude/settings.json` sets empty commit and PR attribution, in line with the no-AI-attribution rule.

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
 - **2026-12-08 — Lessons log** (Completed): new `context/lessons.md` with 8 lessons from deploy, database, local environment, dependencies and account security. `CLAUDE.md` starts from it and loads it as a context file (also fixed the broken `@context/ current-feature.md` import). The workflow gains a Lessons step (step 6), and `/load-feature`, `/implement-feature` and `/ship-feature` read or append lessons; a session with no fixed error adds none. (Those three skills were later replaced by `/feature`.)
 - **2026-12-08 — Add Pro Badge to Sidebar** (Completed): new `proOnly` flag on `ITEM_TYPE_META` (`true` for `file` and `image`); `SidebarTypes.tsx` shows a subtle outline shadcn `Badge` with `PRO` next to those types, inside `SidebarMenuBadge` so it hides in the collapsed icon rail. Commit `2114744`, merged to `main`.
