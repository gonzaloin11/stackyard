# Current Feature

Dashboard UI phase 1 of 3: shadcn/ui setup, the `/dashboard` route, the main layout with dark mode by default, and a top bar. Spec: `context/features/dashboard-phase-1-spec.md`.

## Status

Completed

 ## Goals

 - Initialize shadcn/ui and install the components this phase needs
 - Dashboard route at `/dashboard`
 - Main dashboard layout and any global styles
 - Dark mode by default
 - Top bar with search and a "New item" button (display only, no behavior)
 - Sidebar and main area placeholders: an `h2` with "Sidebar" and an `h2` with "Main"

 ## Notes

 - Look: `context/screenshots/dashboard-ui-main.png`. It does not have to match exactly
 - Out of scope here: the real sidebar (phase 2, `context/features/dashboard-phase-2-spec.md`) and the main area content (phase 3, `context/features/dashboard-phase-3-spec.md`)
 - Tailwind v4: theme tokens go in `@theme` in `src/app/globals.css`. No `tailwind.config.*`
 - Data, when needed, comes from `src/lib/mock-data.ts`

 ## History
 <!-- Keep this updated. Earliest to latest -->

 - **2026-11-23 — Initial Next.js + Tailwind setup** (Completed): Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 via Turbopack. Removed default `public/` SVGs, trimmed boilerplate in `globals.css`, `layout.tsx` and `page.tsx`. Added `CLAUDE.md` and `context/` docs. Commit `e216c5a`, pushed to `origin/master`.
 - **2026-11-23 — Dashboard mock data** (Completed): `src/lib/mock-data.ts` with `currentUser`, `itemTypes`, `collections` and `items` for the dashboard UI until the database exists.
 - **2026-11-24 — Dashboard UI phase 1** (Completed): shadcn/ui (base-nova) with `button` and `input`, `/dashboard` route and layout, dark mode by default, `TopBar` with search and "New item" (display only), "Sidebar" and "Main" placeholders.

