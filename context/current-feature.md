# Current Feature

Mock data: a single source of truth for the dashboard UI until the database exists.

## Status

Completed

 ## Goals

 - `src/lib/mock-data.ts` exports `currentUser`, `itemTypes`, `collections` and `items`
 - Shapes follow the Prisma models in `context/project-overview.md`, trimmed to what the dashboard shows
 - Plain data only, no helper functions

 ## Notes

 - Items link to collections through `collectionIds` (stands in for the `ItemCollection` join table)
 - Item type ids match the seed ids (`sys_snippet`, `sys_prompt`, ...)
 - Counts (items per type, items per collection) are derived by the UI, not stored

 ## History
 <!-- Keep this updated. Earliest to latest -->

 - **2026-11-23 — Initial Next.js + Tailwind setup** (Completed): Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 via Turbopack. Removed default `public/` SVGs, trimmed boilerplate in `globals.css`, `layout.tsx` and `page.tsx`. Added `CLAUDE.md` and `context/` docs. Commit `e216c5a`, pushed to `origin/master`.
 - **2026-11-23 — Dashboard mock data** (Completed): `src/lib/mock-data.ts` with `currentUser`, `itemTypes`, `collections` and `items` for the dashboard UI until the database exists.

 