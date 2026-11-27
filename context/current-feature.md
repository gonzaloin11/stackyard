# Current Feature

Dashboard UI phase 3 of 3: the main area content with stats cards, recent collections, pinned items and recent items. Spec: `context/features/dashboard-phase-3-spec.md`.

## Status

Completed

 ## Goals

 - Main area to the right of the sidebar
 - Recent collections
 - Pinned items
 - 10 recent items
 - 4 stats cards at the top: number of items, collections, favorite items and favorite collections (not in screenshot)

 ## Notes

 - Look: `context/screenshots/dashboard-ui-main.png` (file not in repo yet)
 - Out of scope here: the top bar (phase 1, `context/features/dashboard-phase-1-spec.md`) and the sidebar (phase 2, `context/features/dashboard-phase-2-spec.md`), both completed
 - Data: import `src/lib/mock-data.ts` directly until the database exists
 - "Recently used" is driven by `Item.lastUsedAt` (`context/project-overview.md`, Core Features)
 - Type icons and colors: reuse `ITEM_TYPE_META` in `src/lib/constants/item-types.ts` and the `@theme` type colors in `src/app/globals.css`
 - UI: every list has an empty state; hover gives cards subtle elevation (`context/project-overview.md`, Micro-interactions)

 ## History
 <!-- Keep this updated. Earliest to latest -->

 - **2026-11-23 — Initial Next.js + Tailwind setup** (Completed): Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 via Turbopack. Removed default `public/` SVGs, trimmed boilerplate in `globals.css`, `layout.tsx` and `page.tsx`. Added `CLAUDE.md` and `context/` docs. Commit `e216c5a`, pushed to `origin/master`.
 - **2026-11-23 — Dashboard mock data** (Completed): `src/lib/mock-data.ts` with `currentUser`, `itemTypes`, `collections` and `items` for the dashboard UI until the database exists.
 - **2026-11-24 — Dashboard UI phase 1** (Completed): shadcn/ui (base-nova) with `button` and `input`, `/dashboard` route and layout, dark mode by default, `TopBar` with search and "New item" (display only), "Sidebar" and "Main" placeholders.
 - **2026-11-24 — Dashboard UI phase 2** (Completed): collapsible shadcn sidebar (icon rail when collapsed, drawer below 1024px) with colored item type links to `/items/TYPE`, favorite and top 5 recent collections, and a user avatar area; toggle in `TopBar`.
 - **2026-11-27 — Dashboard UI phase 3** (Completed): main area with 4 stats cards (items, collections, favorite items, favorite collections), recent collections grid, pinned items and 10 recently used items, each list with an empty state. Data from `src/lib/mock-data.ts` via `src/lib/dashboard.ts`; adds shadcn `card` and `badge`.
