# Session Reader

## Overview

One cached session reader for server components, guarded with `io()`, so session reads stop failing Next's instant-navigation validation. Found while building the Items List View (2026-12-12) and confirmed by a code-scanner audit of the auth path.

`partialPrefetching` is on, so during a runtime prerender (a prefetch rendered at request time) `headers()` and `cookies()` resolve. Auth.js `auth()` then decodes the JWT, reads the time (`fromDate(sessionMaxAge)`, a `new Date`) and re-encodes it with a random IV (`crypto.getRandomValues()`). Next rejects a time or randomness read after request data, even inside `<Suspense>` (`node_modules/next/dist/docs/app/api-reference/functions/io.md`, "Synchronous IO after request data"). `next dev` logs:

> Route "/items/[type]": Next.js encountered the unstable value `new Date()` while prerendering.

and sometimes the same with `crypto.getRandomValues()`, attributed to `AppSidebar`. It shows on client navigation between `/items` pages and after recompiles on `/dashboard` and `/profile`. The build passes and pages render.

## Requirements

- Add one session reader wrapped in React `cache()` that calls `await io()` (from `next/cache`) before `auth()`, for example `getSession` in `src/lib/session.ts`.
- Use `io()`, not `connection()`. `connection()` throws without a Next request store, so 3 of the 4 tests in `src/lib/db/current-user.test.ts` would fail. It also throws inside `"use cache"` scopes. `io()` resolves immediately in tests, at request time and inside cache scopes, and the docs prefer it.
- Route every server-component session read through it:
  - `getCurrentUserId()` in `src/lib/db/users.ts`, which serves `TypeItems`, `SidebarTypes`, `SidebarCollections`, `StatsOverview`, `RecentCollections` and `DashboardItems`
  - `SidebarUser.tsx:6`, the likely source of the `crypto.getRandomValues()` error at `AppSidebar`
  - `RequireSession.tsx:13`, used by `/dashboard` and `/items/[type]`
  - `ProfileContent.tsx:17`
- Leave `currentUserId` in `src/actions/profile.ts:43` on plain `auth()`: server actions don't prerender. The route handlers don't call `auth()`.
- Unit tests for the reader: it calls `io()` before `auth()`, and it returns the session or `null`. Existing tests keep passing.
- Verify in `next dev` with Playwright: no `new Date()` or `crypto.getRandomValues()` prerender errors on client navigation between `/items` pages, from `/items` to `/profile`, or on fresh loads of `/dashboard` and `/profile`. Check the signed-out redirect, the deleted-user redirect, the sidebar user menu and the sidebar counts.

## Notes

- **Safe for every caller.** Every server-component caller is already inside `<Suspense>`, and nothing in `src/` uses `"use cache"`.
- **Tradeoff:** session-dependent output (sidebar counts and collections, the user menu, page data) leaves prefetches, so a fresh navigation shows those skeletons before the data streams in. That prefetch already aborts at `auth()` today, and the `(app)` layout keeps the sidebar mounted between pages, so there should be no visible change.
- **Side benefit:** `/items/x` and `/dashboard` currently run the JWT decode and re-encode three times per request (`SidebarUser`, `RequireSession`, `getCurrentUserId`). The cached reader runs it once.
- **Check while here:** for a deleted user, `RequireSession` (redirect with `callbackUrl`) and `getCurrentUserId()` (plain `/sign-in`) race on `/dashboard` and `/items/[type]`. Which redirect wins depends on which boundary resolves first. Plain `/sign-in` in `getCurrentUserId()` was a recorded decision (Session User Data, 2026-12-11).
