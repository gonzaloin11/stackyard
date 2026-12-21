# Scan Fixes

## Overview

The High and Medium fixes from the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`), in one feature, one branch and one session. Build the sections in order.

1. Search items on open (High): the command palette stops loading 500 items with their full content on every render.
2. Stats query cache: `getItemStats` and `getCollectionStats` run once per request.
3. Collection type sample: card colors come from the newest 200 links, not every row.
4. File key unique: a unique index on `Item.fileKey`. This is the only migration.
5. Write rate limits: `writes` and `toggles` rules on the item, collection, favorite and pin actions.

### Decisions

- **Not included:** the `scripts/delete-non-demo-users.ts` drift. It stays as is, by decision.
- **Not a finding:** the demo account. It is Pro on purpose, for testing.
- **Not included:** the Low findings.
- **Refactors:** the reuse items and the `items.ts` split are in `context/features/scan-refactors-spec.md`. Build them after this file.

### Checks

After each section, run `npm test`, `npx tsc --noEmit` and `npm run lint`. Run `npm run build` (development `DATABASE_URL` inline) and the browser checks once at the end, plus any race script a section asks for.

## 1. Search Items On Open

### Overview

The command palette loads its items on every app render instead of when it opens. This is the High finding of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

`AppShell` (`src/components/layout/AppShell.tsx:42`) starts `loadSearchItems()` on every `(app)` page load and on every `router.refresh()`. Every create, edit, delete, star, pin and collection change calls `router.refresh()`. Each time, `getSearchItems` (`src/lib/db/items.ts:181-193`) reads up to 500 items (`SEARCH_ITEMS_LIMIT`) with their full `content`, which can be up to 100,000 characters each, only to build 100-character previews. The resolved list is also serialized into the RSC payload of every page, even though most visits never open the palette.

**Decided at start (recommended):** load the items when the palette opens, through a route handler, following the `GET /api/items/[id]` + `fetchItemDetail` precedent. This stops the per-render cost with no migration. The alternative was a stored `searchPreview` column, which needs a migration, a backfill on both branches and the preview rule in two places. It can follow later if opening the palette feels slow for large stashes.

### Requirements

- **Route:** new `GET /api/search-items` (`src/app/api/search-items/route.ts`).
  - Read the session with `getSignedInUserId()` outside any `try` (lesson "Route handler's `try/catch` swallows the prerender bail-out").
  - Without a session, answer 401 through `errorResponse` (`src/lib/api-response.ts`) with `SIGNED_OUT_MESSAGE`.
  - Call `getSearchItems(userId)` unchanged: same `userId` scope, same 500 cap, same newest-edit order, previews still built on the server, so content never leaves it.
  - Answer `{ success, data, error }` with `Cache-Control: private, no-store`, and 500 with a fixed message on errors, logged.
- **Client fetch:** new `fetchSearchItems(signal)` in `src/lib/fetch-search-items.ts`, shaped like `src/lib/fetch-item-detail.ts`:
  - 10 s timeout;
  - never throws;
  - maps 401 to the signed-out message and other failures to a fixed message;
  - returns `null` once aborted.
- **`SearchProvider`** (`src/components/search/SearchProvider.tsx`) drops its `items` prop and owns the list:
  - Each open starts a fetch. On the first open the palette shows "Loading your stash..." (today's `<Suspense>` fallback text). On later opens it shows the last loaded list at once and swaps in the fresh one when it arrives, so edits made since the last open appear.
  - Closing the palette aborts a fetch in flight.
  - A failed fetch shows the palette's existing load error. A failure after a successful earlier load keeps showing the earlier list.
- **`CommandPalette`** takes the loaded list and a loading or error state instead of a promise. Collections keep coming from `useCollectionOptions()` with `use()`, as today.
- **`AppShell`** no longer calls `loadSearchItems()`. Delete `src/lib/search-items.ts` and `src/lib/search-items.test.ts`, and remove them from `docs/test-files.md`.
- No change to ranking (`src/lib/search-rank.ts`), the shortcut, focus return, the discard prompt or opening an item in the drawer.

### Out of scope

- Capping the rendered results (the Low finding "The command palette renders every match"): its own change.
- A stored preview column.

### Tests

Write them first and see them fail.

- New `src/app/api/search-items/route.test.ts`:
  - 401 signed out;
  - 200 with the items `getSearchItems` returns, called with the session's user id;
  - `Cache-Control: private, no-store`;
  - 500 with a fixed message when the query throws, logged.
- New `src/lib/fetch-search-items.test.ts`:
  - success;
  - 401 message;
  - other status;
  - network error;
  - timeout;
  - `null` once aborted.
- `src/lib/db/search-items.test.ts` passes unchanged.
- List the new files in `docs/test-files.md` and remove `src/lib/search-items.test.ts`.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline). `/dashboard`, `/items/*`, `/collections/*` and `/profile` stay partial prerender.
- In Playwright as the demo user:
  - a page load and a star click send no search query (check the dev log or the Network panel for the RSC payload size before and after);
  - Ctrl+K shows "Loading your stash..." once, then results;
  - `devops` still selects the collection;
  - an item created through New item appears the next time the palette opens;
  - offline open shows the error;
  - Esc during loading returns focus.
- Signed out, `GET /api/search-items` answers 401.

### Notes

- **Behaviour change:** the palette now needs one request when it opens. The 2026-12-15 search entry records the old cost as "Not addressed".
- **Precedent:** `/api/items/[id]` (route) and `fetch-item-detail.ts` (client fetch with timeout and abort).

## 2. Stats Query Cache

### Overview

`getItemStats` (`src/lib/db/items.ts:378-385`) and `getCollectionStats` (`src/lib/db/collections.ts:114-121`) are not wrapped in React `cache()`, so one request runs them twice. This is a Medium finding of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

Callers in the same render:

- `loadPlanUsage` (`src/lib/plan-usage.ts:19`), started by `AppShell` on every `(app)` page for Free users;
- `StatsOverview` (`src/components/dashboard/StatsOverview.tsx:8-11`);
- `ProfileContent` (`src/components/profile/ProfileContent.tsx:20-25`);
- `SettingsContent` (`src/components/settings/SettingsContent.tsx:29-34`).

For a Free user, `/dashboard`, `/profile` and `/settings` each run 4 duplicate `count` queries per request.

### Requirements

- Wrap `getItemStats` and `getCollectionStats` in `cache()` from `react`, written like `getItemCountsByType` (`items.ts:389`) and `getRecentCollections` (`collections.ts:54`): `export const getItemStats = cache(async function getItemStats(userId: string) { ... })`.
- Add a comment that says why, in the style of the existing ones: both the app shell (plan usage) and the page ask for it.
- No other change: same queries, same return shapes, same callers.

### Out of scope

- Splitting the totals from the favorite counts, which `/profile`, `/settings` and `loadPlanUsage` don't show. They are two cheap counts, and once cached they run once.

### Tests

- `src/lib/db/*` tests that cover both functions pass unchanged. Outside a server render, React's `cache()` calls the function every time, so no test changes.
- No new test: deduplication only happens inside a React server render.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- On development, set the demo user to Free (or use a Free throwaway account) and count the queries on one `/dashboard` load before and after. Use a temporary `log: ["query"]` on the Prisma client, or read the dev log. Expect 2 fewer `count` queries on `item` and 2 fewer on `collection`, then remove the temporary logging.
- Dashboard stats, profile stats, the Settings Billing usage and the New item usage line show the same numbers as before.

## 3. Collection Type Sample

### Overview

Every collection card and sidebar row is colored by its most-used item type. To find that type, `collectionSummarySelect.items` (`src/lib/db/collections.ts:41-44`) loads one join row per system-type item in each listed collection, and `rankTypes` (`:223`) counts them in JavaScript. This is a Medium finding of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

Who pays for it:

- `getRecentCollections` (`:54`), which the sidebar renders on every app page and the dashboard shows;
- `getCollections` (`:69`), 21 per page on `/collections`.

The output is a ranked list of at most 7 type names. A Pro collection with thousands of items still adds thousands of rows to every page's sidebar query. The 2026-12-09 "Lighter recent-collections query" entry kept these rows on purpose, but the cost still grows with each user's data.

**Decided at start (recommended):** rank on a recent sample instead of every row. The alternative was a stored "main type" column on `Collection`, kept up to date on every link and unlink. That is exact but needs a migration, a backfill and writes in `createItem`, `updateItem` and `deleteItem`. Raw SQL `GROUP BY` is ruled out (project memory "No raw SQL").

### Requirements

- Add `orderBy: { addedAt: "desc" }` and `take: COLLECTION_TYPE_SAMPLE` to the nested `items` relation in `collectionSummarySelect`.
  - Add `COLLECTION_TYPE_SAMPLE = 200` to `src/lib/constants/pagination.ts`, with a comment: the newest 200 links decide the card's colors.
  - Keep the `where` filter to system types.
- `itemCount` keeps coming from `_count.items`, which counts every link, so the count shown stays exact.
- No change to `rankTypes`, `toCollectionSummary` or any caller.

### Tests

- Update the select-shape assertion in `src/lib/db/collection-pages.test.ts` (and any other test that checks `collectionSummarySelect`) to include `orderBy` and `take`. Change the test first and see it fail.
- Add a test with `take` removed from the select, so a later edit can't drop the cap unnoticed.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- In Playwright as the demo user (every collection is far below 200 items): the dashboard cards, `/collections` and the sidebar dots show the same colors and type icons as before.

### Notes

- **Behaviour change:** for collections with more than 200 items, the colors reflect the newest 200 links instead of all of them. Order by `addedAt`, not `item.updatedAt`, so editing an item doesn't change a collection's color.

## 4. File Key Unique

### Overview

`Item.fileKey` (`prisma/schema.prisma:136`) has no unique constraint. The only guard against two items sharing one R2 object is a check-then-insert: `checkUpload` in `src/actions/items.ts:56-61` calls `isFileKeyInUse`, then `createItem` or `updateItem` saves in a separate transaction. This is a Medium finding of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`). The "Scanner quick wins" entry (2026-12-14) left it as "Needs a decision".

Two parallel saves with the same uploaded key both pass the check and both store the key. Deleting either item then deletes the other item's file (`deleteFileQuietly(deleted.fileKey)`, `src/actions/items.ts:167`). The lessons file's rule applies: a check-then-insert guard needs a constraint or a `Serializable` transaction.

### Requirements

- **Schema:** `fileKey String? @unique`. Postgres allows any number of NULLs under a unique index, so text, link and URL items are unaffected.
- **Before migrating:** check the development branch for duplicates with a read-only query through the Neon MCP:

  ```sql
  SELECT "fileKey", count(*) FROM items WHERE "fileKey" IS NOT NULL GROUP BY 1 HAVING count(*) > 1
  ```

  Stop and report if any exist. The user runs the same check on production before deploying.
- **Migration:** `npx prisma migrate dev --name item_file_key_unique`, applied to the development branch only. Restart `npm run dev` afterwards (lesson "A running dev server doesn't see a new Prisma column").
- **Actions:** in `createItem` and `updateItem` (`src/actions/items.ts`), a unique violation on `fileKey` answers `failure(UPLOAD_AGAIN, { file: UPLOAD_AGAIN })`, the same answer `checkUpload` gives today, and isn't logged.
  - A P2002 on anything else (the tag `userId_name` race recorded in the item drawer edit entry) keeps today's "Couldn't save the item. Try again." path.
  - Add `isUniqueViolation(error, field?)` in a new `src/lib/prisma-errors.ts`, and use it in `src/actions/collections.ts` (`isDuplicateName`) and `src/app/api/auth/register/route.ts` too. This is reuse item 14 of the audit.
- **Error shape:** before matching on a field, confirm the P2002 shape that Prisma 7.10.1 with `@prisma/adapter-pg` produces for a unique index. With driver adapters, the field may sit in `meta.target` or under `meta.driverAdapterError`. Trigger one on the development branch with a scratchpad `.mts` script (`file:///` imports, inline `DATABASE_URL`, per the lessons) and match what it prints.
- Keep `isFileKeyInUse`: it still gives the friendly early answer, and `discardUpload` uses it.

### Tests

Write them first and see them fail.

- `src/lib/prisma-errors.test.ts`:
  - a P2002 for `fileKey` matches the field;
  - a P2002 for another field doesn't;
  - non-Prisma errors don't match;
  - a P2002 without a field argument matches.
- In `src/actions/items.test.ts`, for both `createItem` and `updateItem`:
  - a P2002 on `fileKey` from the query answers the upload-again field error and isn't logged;
  - a P2002 on another field keeps the generic error.
- Existing collection and register tests pass with the shared helper.
- List the new test file in `docs/test-files.md`.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- Race check on the development branch with a scratchpad script:
  - upload one throwaway object;
  - warm the pool;
  - fire 2 parallel `createItem` calls (the database function, `file:///` import) with the same `fileKey`;
  - expect 1 row and 1 P2002.
- Run the same script on `main` first and see 2 rows, so the check is known to catch the bug. Delete the rows and the object afterwards.
- In Playwright as the demo user: upload, create and delete an image item. It works as before.

### Production

- The user runs `npx prisma migrate deploy` with the production `DIRECT_URL` before or with the deploy, then confirms in `_prisma_migrations`. See the lesson "Vercel deploys do not run migrations" and its 2026-12-21 update.

## 5. Write Rate Limits

### Overview

No server action that writes items, collections, favorites or pins calls `checkRateLimit`, and `RATE_LIMITS` (`src/lib/rate-limit.ts:11-27`) has no rule for them. This is a Medium finding of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`). Feature History has recorded it as "Not addressed" since items CRUD.

Pro users have no item or collection limit. One script can create items without bound, each with up to 20 tags created through `connectOrCreate`, and each call runs an interactive `Serializable` transaction. The demo account is Pro on purpose, for testing, and its password is public, so anyone can reach this.

### Requirements

- Add to `RATE_LIMITS`, each with a comment in the file's style:
  - `writes: { attempts: 120, window: "15 m" }`, by user id, for item and collection creates, edits and deletes;
  - `toggles: { attempts: 300, window: "15 m" }`, by user id, for favorites and pins, which are single clicks people make in bursts.
- Call `checkRateLimit(name, userId)` after input validation and before any database work, as `updateEditorPreferences` does (`src/actions/settings.ts:29-30`). When it refuses, return the action's own failure shape with `rateLimitMessage(limit.reset)`. A refused call isn't logged.

  | Action | File | Rule |
  | --- | --- | --- |
  | `createItem`, `updateItem`, `deleteItem` | `src/actions/items.ts` | `writes` |
  | `createCollection`, `updateCollection`, `deleteCollection` | `src/actions/collections.ts` | `writes` |
  | `toggleItemFavorite`, `toggleCollectionFavorite` (in `setFavorite`) | `src/actions/favorites.ts` | `toggles` |
  | `toggleItemPin` | `src/actions/pins.ts` | `toggles` |

- The forms need no change: each one already shows `result.error` in a toast, and the optimistic star and pin roll back on failure.
- The limits fail open without Upstash, like every other rule.

### Out of scope

- `discardUpload`: it is silent and best effort, so a refusal would only leave orphaned uploads.
- `generateAutoTags` and the upload route: they already have limits.
- Per-user storage caps.

### Tests

Write them first and see them fail.

- In each action's test file (`src/actions/items.test.ts`, `collections.test.ts`, `favorites.test.ts`, `pins.test.ts`), mock `@/lib/rate-limit` as `src/actions/settings.test.ts` does. For every listed action, add a case where `checkRateLimit` refuses. It must:
  - return the rate-limit message;
  - never call the database function;
  - call `checkRateLimit` with the right rule name and the user id.
- In `src/lib/rate-limit.test.ts`, check the new rules if that file asserts the table.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- In Playwright as the demo user against Upstash, with a limit lowered temporarily (then reverted):
  - the next create, edit and delete each show "Too many attempts. Please try again in X minutes." as a toast;
  - a star click rolls back with the message.

### Notes

- **Two rules, not one:** a burst of star clicks shouldn't use up the room left for saving edits.

