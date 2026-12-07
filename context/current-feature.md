# Current Feature

Seed data: extend `prisma/seed.ts` to load a demo user with sample collections and items for development and demos. Spec: `context/features/seed-spec.md`.

## Status

Completed

 ## Goals

 - Demo user: email `demo@devstash.io`, name `Demo User`, password `12345678` hashed with `bcryptjs` (12 rounds), `isPro: false`, `emailVerified` set to the current date
 - 7 system item types (snippet, prompt, command, note, file, image, link) with the spec's icons and colors, all `isSystem: true`
 - Collection **React Patterns** ("Reusable React patterns and hooks"): 3 TypeScript snippets covering custom hooks (useDebounce, useLocalStorage, etc.), component patterns (context providers, compound components) and utility functions
 - Collection **AI Workflows** ("AI prompts and workflow automations"): 3 prompts covering code review, documentation generation and refactoring assistance
 - Collection **DevOps** ("Infrastructure and deployment resources"): 1 snippet (Docker or CI/CD config), 1 command (deployment script), 2 links to real documentation URLs
 - Collection **Terminal Commands** ("Useful shell commands for everyday development"): 4 commands covering git operations, Docker commands, process management and package manager utilities
 - Collection **Design Resources** ("UI/UX resources and references"): 4 links to real URLs covering CSS/Tailwind references, component libraries, design systems and icon libraries
 - All collections and items belong to the demo user; each item is linked to its collection through `ItemCollection`
 - Seed runs with `npx prisma db seed` and can run again without creating duplicates

 ## Notes

 - `prisma/seed.ts` already upserts the 7 system types by fixed id (Database setup feature). Extend that file; keep the existing `contentType` values, which the spec's table leaves out
 - `bcryptjs` is not installed yet. Add it as a dependency (v3 ships its own types)
 - Idempotency: upsert the user by `email` and collections by `(userId, name)`. Items have no natural unique key, so use fixed ids or delete and recreate the demo user's items. Decide during implementation
 - The seed connects with `DIRECT_URL`, which points at the Neon development branch locally. The demo password is for development only: do not run this seed against production
 - Snippets need `language` set (`typescript` for React Patterns) for syntax highlighting; link items store the URL in `url`, not `content`
 - Out of scope: dashboard UI specs (`dashboard-phase-1/2/3-spec.md`) and the schema (`database-spec.md`). This feature changes no schema and needs no migration
 - Dashboard still reads `src/lib/mock-data.ts`; switching it to the database is a separate feature

 ## History
 <!-- Keep this updated. Earliest to latest -->

 - **2026-11-23 — Initial Next.js + Tailwind setup** (Completed): Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 via Turbopack. Removed default `public/` SVGs, trimmed boilerplate in `globals.css`, `layout.tsx` and `page.tsx`. Added `CLAUDE.md` and `context/` docs. Commit `e216c5a`, pushed to `origin/master`.
 - **2026-11-23 — Dashboard mock data** (Completed): `src/lib/mock-data.ts` with `currentUser`, `itemTypes`, `collections` and `items` for the dashboard UI until the database exists.
 - **2026-11-24 — Dashboard UI phase 1** (Completed): shadcn/ui (base-nova) with `button` and `input`, `/dashboard` route and layout, dark mode by default, `TopBar` with search and "New item" (display only), "Sidebar" and "Main" placeholders.
 - **2026-11-24 — Dashboard UI phase 2** (Completed): collapsible shadcn sidebar (icon rail when collapsed, drawer below 1024px) with colored item type links to `/items/TYPE`, favorite and top 5 recent collections, and a user avatar area; toggle in `TopBar`.
 - **2026-11-27 — Dashboard UI phase 3** (Completed): main area with 4 stats cards (items, collections, favorite items, favorite collections), recent collections grid, pinned items and 10 recently used items, each list with an empty state. Data from `src/lib/mock-data.ts` via `src/lib/dashboard.ts`; adds shadcn `card` and `badge`.
 - **2026-12-06 — Database setup: Prisma 7 + Neon** (Completed): Prisma 7.10.1 (pinned) with `prisma-client` generator to `src/generated/prisma`, `prisma7.config.ts`, `@prisma/adapter-pg` client singleton in `src/lib/prisma.ts`. Initial schema (app models + Auth.js models, FK indexes, cascade/restrict/set-null deletes) as migration `20261206171513_init` on the Neon development branch. `prisma/seed.ts` upserts the 7 system item types (`npx prisma db seed`). Env: pooled `DATABASE_URL` for the app, direct `DIRECT_URL` for the CLI.
 - **2026-12-07 — Seed data** (Completed): `prisma/seed.ts` now also seeds the demo user (`demo@devstash.io`, bcryptjs 12 rounds), 5 collections and 18 items from `prisma/seed-data.ts`; the demo user's items are recreated on every run, so re-runs add no duplicates. The Neon development branch had auto-deleted (Console default "Automatically delete branch after 1 day"), so it was recreated from `production` without expiration and `20261206171513_init` re-applied with `prisma migrate deploy`. `production` has no migrations yet.
