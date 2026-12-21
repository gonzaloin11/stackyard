# Code scan: whole codebase (src/, prisma/, scripts/, root config)

_2026-12-21 · code-scanner subagent, read-only · at commit `3f8b3dd`_

**Status (2026-12-21):** the High finding and 4 of the 6 Medium findings (all but the script drift and the `items.ts` split) are specced in `context/features/scan-fixes-spec.md`. Reuse items 1–6 and the `items.ts` split are in `context/features/scan-refactors-spec.md`. Decided:

- `scripts/delete-non-demo-users.ts` stays as is.
- The demo account is Pro on purpose, for testing, so "Needs a human look" item 1 is not a finding.
- The Low findings and reuse items 7–17 are not specced.

**Files read:** 144 · **Findings:** 0 critical, 1 high, 6 medium, 7 low (plus 17 reuse opportunities, ranked separately)

Coverage note: read in full every server action, route handler, `src/lib/db/*`, `src/lib/ai/*`, billing, session, rate-limit, uploads and R2 module, every item, collection, search, settings, billing and upgrade component, the layout shell, the schema, the seed and both scripts, and all root config. Only skimmed: the first part of `mock-data.ts` and `seed-data.ts`. Not opened: most `src/components/home/*` marketing pieces (apart from HomeNav and Pricing), the migration SQL, several small pure helpers (`tokens`, `password`, `initials`, `date-format`, `safe-url`, `auth-adapter`, `auth-redirect`, `auth-errors`, `file-icons`, `collection-sections`, `favorites-sort`, `editor-themes`, `chaos-motion`, `constants/{home,billing,limits,pagination,editor-preferences}`, `validations/{auth,editor-preferences,billing}`), and a few small UI files (`SearchTrigger`, `ItemTypePicker`, `ItemFormField`, `CopyIconButton`, `ItemCopyButton`, `Pagination`, `ErrorFallback`, the remaining favorites, dashboard and auth panels). Nothing below depends on those files.

## High

### The command palette's items are read with their full content on every app render and every `router.refresh()`
- **Where:** `src/lib/db/items.ts:181-193` (content selected at line 186). Started from `src/components/layout/AppShell.tsx:42`.
- **Category:** Performance
- **Evidence:** `select: { ...itemSummarySelect, content: true, url: true, fileName: true }` with `take: SEARCH_ITEMS_LIMIT` (500), in `<SearchProvider items={loadSearchItems()}>`.
- **Why it matters:** AppShell re-renders on every `(app)` page load and on every `router.refresh()`. Every create, edit, delete, star, pin and collection change calls `router.refresh()`. Each time, the database returns up to 500 items with content of up to 100,000 characters each, which is up to about 50 MB, only to build 100-character previews. The resolved list is also serialized into every RSC payload. It includes `description` (up to 2,000 characters each) through `itemSummarySelect`, even though the palette only matches on title, tags, type and preview. The cost grows with each Pro user's data. History already lists this under "Not addressed".
- **Fix:** Stop loading it per render. Two options:
  - (a) Fetch on the palette's first open from a `GET /api/search-items` route handler. It needs a session check and a `userId` filter, following the `/api/items/[id]` precedent. Keep the result in `SearchProvider` and reset it on `router.refresh()` (pathname or refresh key).
  - (b) Add a `searchPreview` column, written in `createItem` and `updateItem`, and select that instead of `content`. This needs a migration and a backfill.

  With either option, return a slimmer `SearchItem` without `description`, or cap it.
- **Risk of fix:** medium. It changes the palette's data flow and its loading state.

## Medium

### `getItemStats` and `getCollectionStats` run twice per request and are not cached
- **Where:** `src/lib/db/items.ts:378-385` and `src/lib/db/collections.ts:114-121`. Called from `src/lib/plan-usage.ts:19` and from `src/components/dashboard/StatsOverview.tsx:8-11`, `src/components/profile/ProfileContent.tsx:20-25` and `src/components/settings/SettingsContent.tsx:29-34`.
- **Category:** Performance
- **Evidence:** `export async function getItemStats(userId: string)` has no `cache()`. `loadPlanUsage` calls `Promise.all([getItemStats(user.id), getCollectionStats(user.id)])` for Free users, in the same render as the page's own call.
- **Why it matters:** For a Free user, `/dashboard`, `/profile` and `/settings` each run 4 duplicate `count` queries per request. On `/profile`, `/settings` and in `loadPlanUsage`, the favorite counts are computed and thrown away.
- **Fix:** Wrap both in React `cache()`, as `getItemCountsByType` already is (`items.ts:389`). Optionally add cached `countItems(userId)` and `countCollections(userId)` for callers that only need the totals.
- **Risk of fix:** low. It is local and preserves behaviour.

### The collection summary loads one join row per item in every listed collection
- **Where:** `src/lib/db/collections.ts:41-44` (`collectionSummarySelect.items`), used by `getRecentCollections` (`:54`, rendered by the sidebar on every app page and by the dashboard) and `getCollections` (`:69`, 21 per page).
- **Category:** Performance
- **Evidence:** `items: { where: { item: { itemType: { isSystem: true } } }, select: { item: { select: { itemType: { select: { name: true } } } } } }`, followed by `rankTypes(items.map(...))` in JavaScript (`:217`).
- **Why it matters:** The only output is a ranked list of at most 7 type names, but the query reads every item row of every collection shown. A Pro collection with thousands of items adds thousands of rows to every page's sidebar query. The "Lighter recent-collections query" change kept these rows on purpose, but the cost still grows with data.
- **Fix:** Cap the nested relation (`take: 200`, ordered by `addedAt desc`) so the ranking uses a recent sample. Alternatively, store each collection's main type when items are linked or unlinked. No raw SQL.
- **Risk of fix:** medium. With the cap, the ranking becomes approximate for very large collections.

### `Item.fileKey` has no unique constraint, so two concurrent saves can share one R2 object (deferred, still present)
- **Where:** `prisma/schema.prisma:136` (`fileKey String?`), with the check-then-insert in `src/actions/items.ts:57` (`isFileKeyInUse`) and `src/lib/db/items.ts:315-328` (create).
- **Category:** Security / correctness
- **Evidence:** `if (await isFileKeyInUse(userId, key)) return ...`, then a separate `prisma.$transaction(...)` that creates the item. Nothing in the database stops a second item with the same key.
- **Why it matters:** Two parallel `createItem` or `updateItem` calls with the same uploaded key both pass the check. Deleting either item then deletes the other item's file (`deleteFileQuietly(deleted.fileKey)`, `actions/items.ts:167`). The "Scanner quick wins" history entry marks this as "Needs a decision".
- **Fix:** `fileKey String? @unique` (Postgres allows many NULLs), added with `npx prisma migrate dev`. Catch P2002 in both actions and answer `{ file: UPLOAD_AGAIN }`. Keep `isFileKeyInUse` for the friendly message.
- **Risk of fix:** medium. It needs a migration, and the migration fails if duplicates already exist, so check with a SELECT first.

### No rate limit on item, collection, favorite or pin writes (deferred, still present)
- **Where:**
  - `src/actions/items.ts:63, 112, 155, 178` (`updateItem`, `createItem`, `deleteItem`, `discardUpload`)
  - `src/actions/collections.ts:37, 72, 109`
  - `src/actions/favorites.ts:34`
  - `src/actions/pins.ts:26`
- **Category:** Security / cost
- **Evidence:** None of these calls `checkRateLimit`. `RATE_LIMITS` (`src/lib/rate-limit.ts:11-27`) has no write rule.
- **Why it matters:** Pro users have no item limit. One script can create items without bound, each with up to 20 tags created through `connectOrCreate`, and every call runs an interactive `Serializable` transaction. The public demo login (see "Needs a human look") makes this reachable without an account.
- **Fix:** Add `writes: { attempts: 120, window: "15 m" }` and call `checkRateLimit("writes", userId)` after validation in each write action, as `updateEditorPreferences` does (`actions/settings.ts:29-30`).
- **Risk of fix:** low. It adds a check and fails open without Upstash.

### `scripts/delete-non-demo-users.ts` has drifted from `deleteUserAccount`
- **Where:** `scripts/delete-non-demo-users.ts:58-68`, compared with `src/lib/account.ts:67-74` and `:92-98`.
- **Category:** Code quality (duplicated logic that has drifted)
- **Evidence:** The script deletes tokens, items and users in one transaction. It never calls `endCustomerBilling` and never calls `deleteFilesWithPrefix(userFilePrefix(id))`, both of which account deletion does.
- **Why it matters:** Running it with `--yes` leaves deleted users' R2 objects in the bucket and leaves their Stripe test subscriptions live. When the webhook next syncs one of those customers, the `no-user` path cancels the subscription, but the R2 objects are never removed.
- **Fix:** For each user, call the same cleanup as `deleteUserAccount` (Stripe first, then rows, then the R2 prefix). The simplest way is to import `endCustomerBilling` and `deleteFilesWithPrefix` from `src/lib/` through `file:///` URLs, per the lessons. Alternatively, have the script refuse to run while R2 or Stripe variables are set.
- **Risk of fix:** low. It only touches the dev script.

### Split candidate: `src/lib/db/items.ts` (437 lines, deferred)
- **Where:** `src/lib/db/items.ts:1-437`
- **Category:** Split candidate
- **Evidence:** One file holds the select shapes and mappers (`:27-61`, `:411-437`), 9 read queries (`:63-221`, `:378-409`), the write helpers (`:223-246`, `:333-336`) and 5 mutations (`:255-376`).
- **Why it matters:** It is over the ~300-line budget and does three jobs. Every new listing or mutation grows it.
- **Fix:**
  - `src/lib/db/items/select.ts`: `itemSummarySelect`, `itemDetailSelect`, `NEWEST_EDIT_FIRST`, `PINNED_FIRST`, `toItemSummary`, `toItemDetail`, `systemType`.
  - `src/lib/db/items/queries.ts`: `getPinnedItems`, `getFavoriteItems`, `getRecentItems`, `getItemsByType`, `getFileItems`, `getCollectionItems`, `getSearchItems`, `getItemDetail`, `getItemFile`, `isFileKeyInUse`, `getItemStats`, `getItemCountsByType`.
  - `src/lib/db/items/mutations.ts`: `createItem`, `updateItem`, `deleteItem`, `setItemFavorite`, `setItemPinned`, `setItemFlag`, `typeFieldData`, `tagConnectOrCreate`, `collectionLinks`, `fileData`.

  Keep `src/lib/db/items.ts` as a re-export barrel so `vi.mock("@/lib/db/items")` and the imports stay unchanged.
- **Risk of fix:** low. It is structural, with the barrel kept.

## Low

### Change password and Delete account send a network failure to the error boundary
- **Where:** `src/components/settings/ChangePasswordForm.tsx:40-45` and `src/components/settings/DeleteAccountDialog.tsx:45-48`
- **Category:** Code quality (unhandled rejection)
- **Evidence:** `startTransition(async () => { const nextState = await changePassword(formData); ...})` has no `try`. Every other form catches this case: `NewItemDialog.tsx:124-130`, `BillingActions.tsx:36-42` and others.
- **Why it matters:** Offline, or across a deploy, the thrown action replaces the whole `/settings` page with `ErrorFallback` instead of showing an inline message. The typed passwords are lost.
- **Fix:** Wrap the call in `try { ... } catch (error) { unstable_rethrow(error); setState({ success: false, data: null, error: "Couldn't reach the server. Try again." }) }`. `unstable_rethrow` keeps the sign-out redirect of `deleteAccount` working.
- **Risk of fix:** low.

### The command palette renders every match, up to 500 items
- **Where:** `src/components/search/CommandPalette.tsx:111-129`
- **Category:** Performance
- **Evidence:** `rankResults(items ?? [], search, itemSearchFields)` maps straight into `<ItemResult>` with no slice. An empty query returns all items (`search-rank.ts:90`).
- **Why it matters:** On open and on every keystroke, up to 500 cmdk rows mount and re-rank. Typing feels slow for large stashes.
- **Fix:** `rankedItems.slice(0, 50)` and `rankedCollections.slice(0, 20)` after ranking.
- **Risk of fix:** low.

### Static system item types are queried on every app render
- **Where:** `src/lib/db/item-types.ts:11-20`, and the second query in `src/lib/db/items.ts:397-400`
- **Category:** Performance
- **Evidence:** `SidebarTypes` (`src/components/layout/SidebarTypes.tsx:15-18`) calls `getSystemItemTypes()`. `getItemCountsByType` then runs `prisma.itemType.findMany({ where: { id: { in: ... } } })` to turn ids back into names.
- **Why it matters:** Each page makes two extra round trips for 7 seeded rows that never change.
- **Fix:** Add `"use cache"` and `cacheLife("days")` to a `getSystemItemTypes` that takes no arguments, and map `itemTypeId` to name from that result inside `getItemCountsByType`. Check the `use-cache.md` doc first.
- **Risk of fix:** low.

### `/settings` reads the same user row twice
- **Where:** `src/components/settings/SettingsContent.tsx:29-31` (`getProfileUser` at `users.ts:22-31` and `getBillingUser` at `users.ts:47-64`)
- **Category:** Performance
- **Evidence:** Both run `prisma.user.findUnique({ where: { id: userId } })` with different `select`s, in one `Promise.all`.
- **Fix:** Add one `getSettingsUser(userId)` that selects the union, or `cache()` a single row read that both helpers derive from.
- **Risk of fix:** low.

### `getFavoriteCollections` has no `take`, and the sidebar renders it on every page
- **Where:** `src/lib/db/collections.ts:93-99`, rendered by `src/components/layout/SidebarCollections.tsx:26`
- **Category:** Performance
- **Evidence:** `findMany({ where: { userId, isFavorite: true }, orderBy: ..., select: ... })` has no limit. Pro users have no cap on collections.
- **Fix:** `take: 20` (a new constant in `src/lib/constants/pagination.ts`), plus a "View favorites" link, which `/favorites` already serves.
- **Risk of fix:** low.

### No index supports the newest-edit queries
- **Where:** `prisma/schema.prisma:156-160`
- **Category:** Performance
- **Evidence:** The `Item` indexes are `[userId, itemTypeId]`, `[userId, isPinned]`, `[userId, lastUsedAt]`, `[userId, createdAt]` and `[itemTypeId]`. `getSearchItems` (`where: { userId }`, `orderBy: updatedAt desc`, `take: 500`, on every page), `getFavoriteItems` and the pinned-first listings all sort by `updatedAt`.
- **Why it matters:** Postgres sorts the user's rows in memory. That is cheap at Free sizes and grows for Pro users.
- **Fix:** Add `@@index([userId, updatedAt])` through `prisma migrate dev`.
- **Risk of fix:** low. It is an additive migration.

### `toItemDetail` copies two fields twice
- **Where:** `src/lib/db/items.ts:432-433`
- **Category:** Code quality (dead code)
- **Evidence:** `isFavorite: rest.isFavorite, isPinned: rest.isPinned,` comes after `...toItemSummary(rest)`, which already spreads them, since both moved into `itemSummarySelect`.
- **Fix:** Delete the two lines.
- **Risk of fix:** low.

### Low split candidates
- `src/components/items/CodeEditor.tsx` (202 lines, 2 components): move `MonacoEditor` (`:122-202`), `defineThemes` and the `loader.config` call to `src/components/items/MonacoEditor.tsx`.
- `src/components/settings/EditorPreferencesForm.tsx` (4 components): move `PreferenceSelect` and `PreferenceSwitch` to `src/components/settings/PreferenceControls.tsx`, and `EditorPreferencesSkeleton` to its own file.
- `src/components/items/FileUpload.tsx` (237 lines): move `UploadProgress` (`:209-237`) to `src/components/items/UploadProgress.tsx`. The upload hook was dropped by decision.
- `src/hooks/use-chaos-motion.ts:59-160`: the effect body is about 100 lines. Move `frame`, `start` and `stop` into a small `createChaosLoop(field)` in the same file or in `src/lib/chaos-motion.ts`.
- `src/components/search/CommandPalette.tsx` (3 components): move `SearchResults` and `EmptyMessage` to `src/components/search/SearchResults.tsx`.

All of these are low risk and structural only.

## Reuse opportunities (ranked by value)

1. **Client "run a server action" handler: 7 copies, already drifted (Medium value, medium risk).**
   - **Where:** `NewItemDialog.tsx:122-143`, `NewCollectionDialog.tsx:67-88`, `EditCollectionDialog.tsx:78-104`, `ItemEditForm.tsx:94-114`, `DeleteItemDialog.tsx:47-69`, `DeleteCollectionDialog.tsx:51-73`, `TagsField.tsx:52-76`.
   - **Each copy does:** `startTransition`, then `try { await action } catch { toast.error(FAILED) }`, then on failure `setFieldErrors` plus `upgradeRequired ? showUpgradeToast(...) : toast.error(...)`, then on success close, `toast.success` and `router.refresh()`.
   - **Drift:** `ItemEditForm.tsx:104-107` ignores `upgradeRequired`, which `updateItem` can return (`actions/items.ts:83,103`). The two delete dialogs handle `notFound` and the create dialogs don't.
   - **Fix:** One `useServerAction` hook or a `handleActionResult(result, { failedMessage, onFieldErrors, onSuccess, onNotFound })` helper in `src/hooks/`.
   - **Worth it:** yes.

2. **Server action result types and failure builders: 10+ copies (Medium value, low risk).**
   - **`failure()` per file:** `actions/items.ts:34`, `collections.ts:33,64,104`, `favorites.ts:21`, `pins.ts:21`, `ai.ts:21`, `settings.ts:16`, `billing.ts:21`, `auth.ts:45`. `profile.ts` repeats the object literal 10 times (`:47-98`).
   - **Identical state interfaces:** `ChangePasswordState`/`DeleteAccountState` (`profile.ts:15-25`), `ResendVerificationState`/`ForgotPasswordState` (`auth.ts:23-33`), `BillingActionState`, `UpdateEditorPreferencesState`.
   - **`parsed.error.issues[0]?.message ?? ...`:** 12 copies, in `actions/{auth.ts:144, ai.ts:32, collections.ts:43,81, billing.ts:44, items.ts:72,118, profile.ts:55,85, settings.ts:27}` and `app/api/{upload/route.ts:29, auth/register/route.ts:21}`.
   - **Fix:** `src/lib/action-state.ts` with `ActionState<T, Extra = {}>`, `actionFailure(error, extra?)` and `firstIssueMessage(zodError, fallback)`. Keep each action's `getSignedInUserId()` check explicit: a wrapper must not hide auth.
   - **Worth it:** yes.

3. **Streamed session loaders: 4 copies (Medium value, low risk).**
   - **Where:** `collection-options.ts:10-21`, `search-items.ts:10-21`, `plan-usage.ts:12-27`, `editor-preferences.ts:9-20`.
   - **Each copy does:** `try { getSession(); userId ? query : signedOutValue } catch { unstable_rethrow; console.error(label); failedValue }`.
   - **Fix:** `loadForSession({ label, signedOut, failed }, (userId, session) => query)` in `src/lib/session.ts`.
   - **Worth it:** yes. The next streamed promise would be a fifth copy.

4. **Owner-scoped flag write that keeps `updatedAt`: 2 copies, plus 2 action copies (Medium value, low risk).**
   - **Where:** `db/items.ts:362-376` (`setItemFlag`) and `db/collections.ts:164-177` (`setCollectionFavorite`) use the same findFirst, then `updateMany` with `updatedAt`, then a fallback `updateMany`. `actions/pins.ts:26-45` is a hand copy of `actions/favorites.ts:34-53` (`setFavorite`).
   - **Fix:** Reuse `setFavorite` as a generic `setFlag(target, ...)` for pins. For the database side, pass a delegate per model, or accept the duplication across 2 models.
   - **Worth it:** the action half, yes. The database half is borderline.

5. **Server-component session gate: 4 copies (Low-medium value, low risk).**
   - **Where:** `ProfileContent.tsx:15-18,27`, `SettingsContent.tsx:24-27,36`, `UpgradeContent.tsx:24-27,31` (each with its own `SIGN_IN_TO_X` constant), and `RequireSession.tsx:13-14`.
   - **Fix:** `requireSessionUserId(callbackPath)` in `src/lib/session.ts`, which builds the `callbackUrl` with `URLSearchParams`.
   - **Worth it:** yes.

6. **Plan-gated Suspense wrappers: 5 copies (Low-medium value, low risk).**
   - **Where:** `ProFeatureGate.tsx:18-38`, `ProAccessOnly.tsx:9-20`, `UpgradeLink.tsx:15-26`, `PlanUsageLine.tsx:15-25`, `ProTypeTag.tsx:9-19`.
   - **Each copy does:** `<Suspense fallback={null}><Inner/></Suspense>`, then `usePlanUsage()`, then `!usage || usage.hasProAccess`.
   - **Fix:** `<WhenFreePlan>{(usage) => ...}</WhenFreePlan>` and `<WhenProAccess>` in `src/components/billing/`.
   - **Worth it:** yes. It is cheap.

7. **Delete confirmation dialogs: 2 near-identical copies (Low-medium value, low risk).**
   - **Where:** `DeleteItemDialog.tsx:37-104` and `DeleteCollectionDialog.tsx:42-109`. Both have the same pending guard, `notFound` handling and `AlertDialogAction` footer.
   - **Fix:** A presentational `ConfirmDeleteDialog` (title, description, pending, `onConfirm`), combined with item 1.
   - **Worth it:** yes, together with item 1.

8. **Per-type list rendering: 3 copies (Low value, low risk).**
   - **Where:** `TypeItems.tsx:37-58` and `FileItems.tsx:24-43` share the same redirect-if-empty-and-not-Pro, the `ProUpsell` on page 1, the list and the `Pagination`. `CollectionTypeSection.tsx:31-45` repeats the grid and list markup.
   - **Fix:** `TypeItemList({ type, items })` for the markup.
   - **Worth it:** borderline.

9. **Stripe subscription listing: 3 copies (Low value, low risk).**
   - **Where:** `lib/billing.ts:66,102,113` each run `subscriptions.list({ customer, status: "all", limit: 10 })`. The `!ENDED_STATUSES.has(...)` filter appears twice (`:103,114`).
   - **Fix:** `listSubscriptions(customerId)` and `liveSubscriptions(list)`.
   - **Worth it:** yes. It is trivial.

10. **cuid-shaped id schema: 3 copies (Low value, low risk).**
    - **Where:** `validations/items.ts:6-10`, `validations/collections.ts:5-9`, and the inline regex at `validations/items.ts:74`.
    - **Fix:** `idSchema` in `src/lib/validations/ids.ts`.

11. **`{ success, data, error }` envelope parsed on the client: 3 copies (Low value).**
    - **Where:** `RegisterForm.tsx:15-35`, `fetch-item-detail.ts:24-51`, `upload-file.ts:30-71`.
    - **Fix:** Share an `ApiEnvelope<T>` type with `api-response.ts`. The parsing differs enough that a shared parser is not worth it.

12. **`useActionState` with `unstable_rethrow`: 2 copies (Low value).**
    - **Where:** `BillingActions.tsx:21-45` and `UpgradeCheckoutForm.tsx:12-32`, with identical `INITIAL_STATE` and `UNREACHABLE`. The canceled-checkout notice markup is also repeated (`UpgradeContent.tsx:41-45`, `BillingCard.tsx:65-69`).
    - **Fix:** Move the constants and a `CheckoutCanceledNotice` component to `src/components/billing/`.

13. **Labelled Select: 2 copies (Low value).**
    - **Where:** `LanguageSelect.tsx:18-49` and `EditorPreferencesForm.tsx:86-116` share `labelId`/`valueId`, the `aria-labelledby` pair and the null-guarded `onValueChange`.
    - **Fix:** Extract only if a third copy appears.

14. **P2002 check: 2 copies (Low value).** `actions/collections.ts:29-31` and `app/api/auth/register/route.ts:49`. Fix: `isUniqueViolation(error)` in `src/lib/prisma-errors.ts`.

15. **`ActionLabel`: 2 identical copies (Low value).** `ItemDrawerActions.tsx:97-99` and `CollectionHeaderActions.tsx:58-60`. Not worth extracting until a third copy appears.

16. **Already decided against in "Refactor splits", listed for completeness. Don't reopen unless the code changes:**
    - Neutral type-meta lookup (`meta = type ? ITEM_TYPE_META[type] : undefined; Icon = meta?.icon ?? File`): `ItemCard.tsx:22-23`, `ItemRow.tsx:16-17`, `FavoriteItemRow.tsx:16-17`, `ItemDrawer.tsx:41-42`, `SearchResult.tsx:18-19`, `CollectionTypeSection.tsx:20`. That is 6 copies; it becomes worth extracting once custom types ship.
    - Route-change close: `ItemDrawerProvider.tsx:47-53`, `SearchProvider.tsx:48-53`, `NewMenu.tsx:26-31`.
    - Editor frame and scrollbar classes: `CodeEditor.tsx:72,82,92-97` and `MarkdownEditor.tsx:79,98-104,147`.

17. **Not worth extracting:** the 4 context providers (`CollectionOptionsProvider`, `PlanProvider`, `EditorPreferencesProvider`, `SearchProvider`) have different shapes. The optimistic toggle logic is already shared through `useOptimisticToggle`, and the copy buttons through `CopyIconButton` and `useCopyToClipboard`.

## Needs a human look
- `prisma/seed-data.ts:29-31`, with `src/app/api/upload/route.ts:35-40`, `src/actions/items.ts:112` and `src/actions/ai.ts:35-40`. The demo login is public (`password: "12345678"`) and seeded with `isPro: true`. No upload, item-write or AI path checks `isDemo` (only billing does, at `actions/billing.ts:57`). If the production demo row is Pro, anyone can:
  - upload up to 30 files of 10 MB per 15 minutes (`RATE_LIMITS.upload`) into the R2 bucket, with no per-user storage cap;
  - spend the shared 20 AI calls per hour;
  - edit or delete the shared demo data.

  Not verified: whether the production demo row is Pro, or whether the demo account exists in production.
- `src/lib/rate-limit.ts:67-75`: every limit, including `ai` and `upload`, fails open when the Upstash variables are missing. Already recorded. Confirm both are set in Vercel Production before `OPENAI_API_KEY` goes in.

## Checked and clean
- **Security:**
  - Every `src/lib/db/` query filters by `userId` or by `id` plus `userId` (deletes and updates use `deleteMany`/`updateMany` with both), and `assertOwnCollections` checks linked collections inside the transaction.
  - No literal secrets: `.gitignore` covers `.env*` and `.env.example` holds only empty values.
  - No raw SQL in `src/`. No `dangerouslySetInnerHTML`. Markdown renders without `rehype-raw`, and URLs pass through `safeExternalUrl` or react-markdown's `urlTransform`.
  - Uploads: server-side size and MIME allowlist, a signed Content-Type and Content-Length, a HEAD check before save, and an owner-prefixed key check.
  - Stripe: the webhook verifies the signature and syncs from Stripe rather than the payload, so handlers are idempotent; only webhooks write `isPro`.
  - Route handlers read request data outside `try`, and errors return fixed messages.
- **Security, AI:** `generateAutoTags` checks session, then Zod, then Pro, then the rate limit, before the call. Input is capped (title 200, tags 20×50, content cut to 2,000 code points), `max_output_tokens` is 150, `store: false`, the safety identifier is an HMAC, and only metadata is logged. `aiErrorMessage` never echoes SDK text.
- **Code quality:** no `any`, no `console.log` in `src/`, and no `as unknown as` outside the Prisma singleton. No `tailwind.config.*`, no inline styles apart from the documented per-frame transforms in `use-chaos-motion.ts`. The npm `cn` package is shadcn's own (`github.com/shadcn-ui/cn`).
- **Next.js 16:** dynamic pages await `params` and `searchParams` inside `<Suspense>`, the session is read through `getSession()` (`io()` first), and the dashboard, sidebar and collection queries that are shared are `cache()`d.

## Not reported (by design)
- Monthly AI quota (`AiUsage`): deferred by decision in the AI auto-tagging feature.
- Summaries, explain code, prompt optimizer, JSON and ZIP export, and custom types: no code exists.
- `src/lib/mock-data.ts` being unused: kept by decision ("Scanner quick wins").
- FileUpload hook, editor color tokens, neutral type meta and pathname hook: dropped by decision in "Refactor splits" (listed in Reuse 16 only).
- Known Low items from History that are still present (field errors without `role="alert"`, a tag result applied after a type switch, collection names case-sensitive): already recorded in `context/current-feature.md`.
