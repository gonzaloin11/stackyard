# Current Feature

Database setup: Prisma 7 ORM with Neon PostgreSQL (serverless), plus the initial schema and first migration. Spec: `context/features/database-spec.md`.

## Status

Completed

 ## Goals

 - Neon PostgreSQL (serverless) as the database
 - Prisma 7 set up: `prisma7.config.ts`, `prisma-client` generator with output in `src/generated/prisma`, `@prisma/adapter-pg` driver adapter, client singleton in `src/lib/prisma.ts`
 - Initial schema from the data models in `context/project-overview.md`: `User`, `ItemType` (with `ContentType` enum), `Item`, `Collection`, `ItemCollection`, `Tag`
 - NextAuth models: `Account`, `Session`, `VerificationToken`
 - Indexes and cascade deletes as in `project-overview.md` (composite indexes start with `userId`; `Restrict` on `Item → ItemType`, `SetNull` on `Collection.defaultType`)
 - Initial migration created with `prisma migrate dev` and applied to the development branch
 - Seed the 7 system item types (`prisma/seed.ts`, run with `npx prisma db seed`), idempotent upserts by fixed id

 ## Notes

 - Prisma 7 has breaking changes. Read the upgrade guide before writing config: https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7 and the quickstart: https://www.prisma.io/docs/getting-started/prisma-orm/quickstart/prisma-postgres
 - Neon has two branches: development (used by `DATABASE_URL`) and production. Always create migrations; never `prisma db push` unless explicitly asked
 - Env vars: `DATABASE_URL` (pooled Neon URL, app runtime) and `DIRECT_URL` (direct Neon URL, Prisma CLI). Both point at the development branch locally. Prisma 7 has no `datasource.directUrl`, so `DIRECT_URL` goes in `datasource.url`
 - Config file is `prisma7.config.ts`: Prisma 7.10+ looks for it first (it's what `prisma init` generates); `prisma.config.ts` is the legacy fallback
 - Versions pinned to exactly `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`): npm's `latest` tag for the `prisma` CLI points to an 8.0 release candidate
 - `prisma migrate dev` no longer runs `prisma generate` in v7: run it after every schema change (`postinstall` also runs it)
 - The schema will evolve; this feature covers only the initial version
 - Seeding system item types is not in the spec (roadmap step 4) but was added to this feature. Prisma 7 no longer seeds on `migrate dev`: run `npx prisma db seed`
 - Auth library is still an open decision (`project-overview.md`, Open Decisions #1); the NextAuth models assume Auth.js v5
 - Add `src/generated/prisma` to `.gitignore`

 ## History
 <!-- Keep this updated. Earliest to latest -->

 - **2026-11-23 — Initial Next.js + Tailwind setup** (Completed): Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4 via Turbopack. Removed default `public/` SVGs, trimmed boilerplate in `globals.css`, `layout.tsx` and `page.tsx`. Added `CLAUDE.md` and `context/` docs. Commit `e216c5a`, pushed to `origin/master`.
 - **2026-11-23 — Dashboard mock data** (Completed): `src/lib/mock-data.ts` with `currentUser`, `itemTypes`, `collections` and `items` for the dashboard UI until the database exists.
 - **2026-11-24 — Dashboard UI phase 1** (Completed): shadcn/ui (base-nova) with `button` and `input`, `/dashboard` route and layout, dark mode by default, `TopBar` with search and "New item" (display only), "Sidebar" and "Main" placeholders.
 - **2026-11-24 — Dashboard UI phase 2** (Completed): collapsible shadcn sidebar (icon rail when collapsed, drawer below 1024px) with colored item type links to `/items/TYPE`, favorite and top 5 recent collections, and a user avatar area; toggle in `TopBar`.
 - **2026-11-27 — Dashboard UI phase 3** (Completed): main area with 4 stats cards (items, collections, favorite items, favorite collections), recent collections grid, pinned items and 10 recently used items, each list with an empty state. Data from `src/lib/mock-data.ts` via `src/lib/dashboard.ts`; adds shadcn `card` and `badge`.
 - **2026-12-06 — Database setup: Prisma 7 + Neon** (Completed): Prisma 7.10.1 (pinned) with `prisma-client` generator to `src/generated/prisma`, `prisma7.config.ts`, `@prisma/adapter-pg` client singleton in `src/lib/prisma.ts`. Initial schema (app models + Auth.js models, FK indexes, cascade/restrict/set-null deletes) as migration `20261206171513_init` on the Neon development branch. `prisma/seed.ts` upserts the 7 system item types (`npx prisma db seed`). Env: pooled `DATABASE_URL` for the app, direct `DIRECT_URL` for the CLI.
