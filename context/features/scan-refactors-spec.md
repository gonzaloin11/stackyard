# Scan Refactors

## Overview

The reuse opportunities and the `src/lib/db/items.ts` split from the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`), in one feature, one branch and one session. Build this after `context/features/scan-fixes-spec.md`: Search Items On Open removes `loadSearchItems`, and Write Rate Limits adds checks that Pin Action Reuse moves.

Nothing users see changes, except one drift fix: the item edit form shows the Upgrade toast (section 2).

Build the sections in order:

1. Action state helpers: one `ActionState` type, `actionFailure` and `firstIssueMessage` for every server action.
2. Server action handler: one `useServerAction` hook for the 7 client copies.
3. Session loader: one `loadForSession` for the streamed `loadX` promises.
4. Pin action reuse: favorites and pins share `setFlag`.
5. Session gate: `requireSessionUserId` and `signInPath` for the 4 page gates.
6. Plan gate components: `WhenFreePlan` and `WhenProAccess` for the 5 billing gates.
7. Items DB split: `src/lib/db/items.ts` becomes a folder behind a barrel. Last, since earlier sections edit the file.

### Checks

After each section, run `npm test`, `npx tsc --noEmit` and `npm run lint`. Run `npm run build` (development `DATABASE_URL` inline) and the browser checks once at the end.

## 1. Action State Helpers

### Overview

Every server action file builds its own copy of the same `{ success, data, error }` failure object and the same first-Zod-issue line. This is reuse item 2 of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

Repeated today:

- **A `failure()` per file:**
  - `src/actions/items.ts:34`
  - `src/actions/collections.ts:33, 64, 104`
  - `src/actions/favorites.ts:21`
  - `src/actions/pins.ts:21`
  - `src/actions/ai.ts:21`
  - `src/actions/settings.ts:16`
  - `src/actions/billing.ts:21`
  - `src/actions/auth.ts:45`

  `src/actions/profile.ts` writes the object literal out 10 times (`:47-98`).
- **Identical state interfaces:**
  - `ChangePasswordState` and `DeleteAccountState` (`profile.ts:15-25`);
  - `ResendVerificationState` and `ForgotPasswordState` (`auth.ts:23-33`);
  - `BillingActionState`;
  - `UpdateEditorPreferencesState`.
- **`parsed.error.issues[0]?.message ?? <fallback>`, 12 copies:**
  - `src/actions/auth.ts:144`
  - `src/actions/ai.ts:32`
  - `src/actions/collections.ts:43, 81`
  - `src/actions/billing.ts:44`
  - `src/actions/items.ts:72, 118`
  - `src/actions/profile.ts:55, 85`
  - `src/actions/settings.ts:27`
  - `src/app/api/upload/route.ts:29`
  - `src/app/api/auth/register/route.ts:21`

### Requirements

- New `src/lib/action-state.ts`, with no `"use server"`:
  - `ActionState<T, Extra extends object = object>` = `{ success: boolean; data: T | null; error: string | null } & Extra`.
  - `actionFailure<T, Extra>(error, extra)`, which returns `{ success: false, data: null, error, ...extra }`.
  - `firstIssueMessage(error: z.ZodError, fallback: string): string`.
- Each action file keeps its exported state type names, as aliases of `ActionState`, so no client import changes:
  - `UpdateItemState` = `ActionState<ItemDetail, { fieldErrors: FieldErrors | null; upgradeRequired?: boolean }>`;
  - the rest follow the same pattern.

  Its local `failure` helpers become one-line calls to `actionFailure`, or go away where a direct call reads as well.
- Replace the 12 issue-message copies with `firstIssueMessage`, keeping each fallback text.
- Every action keeps its explicit `getSignedInUserId()` check at the top. No wrapper may hide auth, validation or the rate limit.
- No answer changes: same fields, same messages, same `notFound` and `upgradeRequired` flags.

### Out of scope

- A shared `ApiEnvelope<T>` for the client parsers (reuse item 11).
- The `useActionState` billing forms (reuse item 12).

### Tests

- New `src/lib/action-state.test.ts`, written first and failing first:
  - `actionFailure` with and without extra fields;
  - `firstIssueMessage` with an issue;
  - `firstIssueMessage` with an empty issue list, which returns the fallback.
- Every existing action and route test passes unchanged. This shows the answers are identical.
- List the new file in `docs/test-files.md`.

### Verification

- `npm test`, `npm run test:coverage` (`src/actions/` stays at 100% lines), `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- No browser check is needed beyond one failed and one successful save. Behaviour doesn't change.

## 2. Server Action Handler

### Overview

Seven client components hold a copy of the same "run a server action" handler, and the copies have drifted. This is reuse item 1 of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

The copies:

- `src/components/items/NewItemDialog.tsx:122-143`
- `src/components/collections/NewCollectionDialog.tsx:67-88`
- `src/components/collections/EditCollectionDialog.tsx:78-104`
- `src/components/items/ItemEditForm.tsx:94-114`
- `src/components/items/DeleteItemDialog.tsx:47-69`
- `src/components/collections/DeleteCollectionDialog.tsx:51-73`
- `src/components/items/TagsField.tsx:52-76`

Each copy:

1. runs `startTransition`;
2. wraps the action in `try` / `catch` and shows `toast.error(FAILED)` when the network fails;
3. on `success: false`, sets field errors, then shows `showUpgradeToast` when `upgradeRequired` is set, else `toast.error`;
4. on success, runs its own steps (close, `toast.success`, `router.refresh()`).

Drift:

- `ItemEditForm.tsx:104-107` ignores `upgradeRequired`, which `updateItem` returns for a Free user replacing a file (`src/actions/items.ts:83,103`). That user gets a plain error toast instead of the Upgrade action.
- The two delete dialogs handle `notFound`. The others don't need it.

### Requirements

- New pure `classifyActionResult(result)` in `src/lib/action-outcome.ts`. It returns `"success" | "notFound" | "upgrade" | "error"` from a `{ success, notFound?, upgradeRequired? }` result:
  - `notFound` wins over `upgradeRequired`;
  - `success: true` is `"success"`.

  All decision logic lives here, so it can be unit-tested.
- New client hook `useServerAction` in `src/hooks/use-server-action.ts`. It returns `[isPending, run]`. `run(call, handlers)` takes:
  - `call`: a function returning the action's promise;
  - `failedMessage`: shown when the call throws or the result has no `error`;
  - `onSuccess(result)`;
  - optional `onFieldErrors(fieldErrors)`;
  - optional `onNotFound(result)`: when it is missing, `notFound` is treated as an error.

  `run` wraps `startTransition` and the `try` / `catch`, then branches on `classifyActionResult`. For `"upgrade"` it calls `showUpgradeToast(error, (href) => router.push(href))`, and for `"error"` it calls `toast.error(error ?? failedMessage)`. Field errors are set before either toast.
- Move all 7 components onto the hook. Each keeps its own success steps, messages and pending state, so nothing visible changes, except `ItemEditForm`, which now shows the upgrade toast (the drift fix).
- `DeleteItemDialog` and `DeleteCollectionDialog` pass `onNotFound` with their current "already gone" behaviour.
- `TagsField` keeps its empty-result toast and announcement inside `onSuccess`.

### Out of scope

- A shared `ConfirmDeleteDialog` for the two delete dialogs (reuse item 7). It is a follow-up once this lands.
- The settings forms' missing `try` (a Low finding) and the billing forms (`useActionState`, a different shape).

### Tests

- New `src/lib/action-outcome.test.ts`, written first and failing first:
  - success;
  - failure;
  - `upgradeRequired`;
  - `notFound`;
  - `notFound` with `upgradeRequired`;
  - a result without the optional fields.
- No hook or component tests, per the coding standards. List the new file in `docs/test-files.md`.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- In Playwright as the demo user, check each flow:
  - create an item and a collection;
  - see the duplicate collection name field error;
  - edit, save and see the toast;
  - delete an item and a collection, then delete one already removed in another tab and see the info toast and close;
  - Suggest tags;
  - abort a server action with `page.route` on the `next-action` header and see the failed toast (lesson "`setOffline` closes the Playwright page").
- With gating on and a Free throwaway account, replace a file in the edit form: the Upgrade toast now shows.

## 3. Session Loader

### Overview

The loaders that `AppShell` streams to the client as promises are copies of one pattern. This is reuse item 3 of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

The copies:

- `loadCollectionOptions` (`src/lib/collection-options.ts:10-21`)
- `loadPlanUsage` (`src/lib/plan-usage.ts:12-27`)
- `loadEditorPreferences` (`src/lib/editor-preferences.ts:9-20`)
- `loadSearchItems` (`src/lib/search-items.ts:10-21`), until Search Items On Open removes it

Each one:

1. calls `getSession()`;
2. returns a signed-out value without a user id;
3. otherwise runs a query;
4. on error, calls `unstable_rethrow`, logs a label and returns a failed value.

Getting this wrong sends a redirect or a rejection through `use()` and crashes the forms. The next streamed promise would be another copy.

### Requirements

- New `loadForSession` in `src/lib/session.ts`, next to `getSession`:

  ```ts
  loadForSession<T>(
    label: string,
    fallbacks: { signedOut: T; failed: T },
    load: (user: SessionUser) => Promise<T>,
  ): Promise<T>
  ```

  - `SessionUser` is the session user with a non-null `id`. It passes the user, not only the id, because `loadPlanUsage` reads `isPro`.
  - It logs `` `${label} failed` `` with the error, exactly as today ("Loading the collection options failed", ...).
- Rewrite `loadCollectionOptions`, `loadPlanUsage` and `loadEditorPreferences` (and `loadSearchItems` if it still exists) as calls to it. Keep each module's file, export name, return type and doc comment, so `AppShell` doesn't change.
  - `loadPlanUsage` keeps its Pro shortcut inside `load`.
  - Its signed-out and failed values stay `null`.
- No behaviour change.

### Tests

- New cases in `src/lib/session.test.ts` (create it if missing), written first and failing first:
  - signed out returns `signedOut` and doesn't call `load`;
  - signed in passes the user and returns the result;
  - an error logs the label and returns `failed`;
  - a Next control-flow error (for example a mocked `unstable_rethrow` that throws) is rethrown.
- `src/lib/collection-options.test.ts`, `src/lib/plan-usage.test.ts` and `src/lib/editor-preferences.test.ts` pass unchanged.
- List a new test file in `docs/test-files.md` if one is created.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline). Pages stay partial prerender.
- In Playwright as the demo user:
  - the New item Collections picker, the plan hints (gating on, Free throwaway account) and the code editor preferences load;
  - with a temporary throw in one loader (reverted afterwards), only that feature shows its error state.

## 4. Pin Action Reuse

### Overview

`toggleItemPin` (`src/actions/pins.ts:26-45`) is a hand copy of `setFavorite` (`src/actions/favorites.ts:34-53`). This is reuse item 4 of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

Both:

1. check the session;
2. validate the id and a `z.boolean()` value;
3. call an owner-scoped setter;
4. answer `{ success, data: { id, <flag> }, error, notFound }`, with a fixed not-found message and a logged save error.

Only the flag name and the messages differ.

### Requirements

- Move the shared body into `setFlag` in a new `src/lib/flag-action.ts`. It isn't a server action module, so it can export a helper. It is generic over the flag key (`"isFavorite" | "isPinned"`) and takes a target:
  - `idSchema`;
  - `save(userId, id, value)`;
  - `notFound`;
  - `invalidValue` ("Invalid favorite value." / "Invalid pin value.");
  - `saveError`;
  - `logMessage`.

  It returns `{ success, data: ({ id } & Record<Flag, boolean>) | null, error, notFound }`.
- `src/actions/favorites.ts` and `src/actions/pins.ts` keep their exported actions, signatures and state types (`ToggleFavoriteState`, `ToggleItemPinState`) and define only their targets. Every message stays the same.
- Each action still checks the session first: `setFlag` calls `getSignedInUserId()` itself, as `setFavorite` does today.
- The database half (`setItemFlag` in `src/lib/db/items.ts` and `setCollectionFavorite` in `src/lib/db/collections.ts`) stays as is. Two models with different delegates make a shared version borderline, per the audit.
- If Write Rate Limits has shipped, its `toggles` check moves into `setFlag` once.

### Tests

- New `src/lib/flag-action.test.ts`, written first and failing first:
  - signed out;
  - bad id answers `notFound`;
  - non-boolean value answers the invalid message;
  - success data uses the flag key;
  - a `false` from save answers `notFound`;
  - a thrown save is logged and answers the error.
- `src/actions/favorites.test.ts` and `src/actions/pins.test.ts` pass unchanged.
- List the new file in `docs/test-files.md`.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- In Playwright as the demo user:
  - star and unstar a card;
  - pin and unpin from the drawer;
  - fail a pin with `page.route` aborting the `next-action` request: the toast shows and the pin rolls back.

## 5. Session Gate

### Overview

Four server components each hold their own "signed in, or redirect to sign-in with a `callbackUrl`" check. This is reuse item 5 of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

The copies:

- `ProfileContent` (`src/components/profile/ProfileContent.tsx:9, 15-18, 27`), with `SIGN_IN_TO_PROFILE`;
- `SettingsContent` (`src/components/settings/SettingsContent.tsx:13, 24-27, 36`), with `SIGN_IN_TO_SETTINGS`;
- `UpgradeContent` (`src/components/upgrade/UpgradeContent.tsx:14, 24-27, 31`), with `SIGN_IN_TO_UPGRADE`;
- `RequireSession` (`src/components/auth/RequireSession.tsx:13-14`), which builds the URL with `URLSearchParams`.

The first three hand-encode the URL in a constant and redirect twice: once without a user id, once when the user row is gone.

### Requirements

- In `src/lib/session.ts`, add:
  - `signInPath(callbackPath: string): string`, which returns `` `/sign-in?${new URLSearchParams({ callbackUrl: callbackPath })}` ``;
  - `requireSessionUserId(callbackPath: string): Promise<string>`, which reads `getSession()` and calls `redirect(signInPath(callbackPath))` without a user id.
- `ProfileContent`, `SettingsContent` and `UpgradeContent` call `requireSessionUserId("/profile" | "/settings" | "/upgrade")` and use `redirect(signInPath(...))` for the "user row is gone" check. Their `SIGN_IN_TO_*` constants go.
- `RequireSession` calls `requireSessionUserId(callbackUrl)`.
- Every redirect target stays byte-identical: `/sign-in?callbackUrl=%2Fprofile` and so on.
- `getCurrentUserId()` (`src/lib/db/users.ts`) keeps redirecting to plain `/sign-in`, by the 2026-12-11 decision. Don't move it onto the helper.

### Tests

- New cases in `src/lib/session.test.ts`, written first and failing first:
  - `signInPath` encodes `/profile` as `callbackUrl=%2Fprofile`;
  - `requireSessionUserId` returns the id when signed in;
  - it redirects with the encoded path when signed out, with `redirect` mocked to throw, as Next's does;
  - it redirects without a user id.
- List a new test file in `docs/test-files.md` if one is created.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline). Pages stay partial prerender.
- Signed out, `/profile`, `/settings`, `/upgrade` and `/dashboard` answer 307 to `/sign-in?callbackUrl=...` with the same URLs as before (curl).
- Signed in as the demo user, the four pages render.

## 6. Plan Gate Components

### Overview

Five billing components each wrap the same plan check. This is reuse item 6 of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`).

Each one renders `<Suspense fallback={null}><Inner /></Suspense>`, and `Inner` reads `usePlanUsage()` and branches on `!usage || usage.hasProAccess`:

- `ProFeatureGate` (`src/components/billing/ProFeatureGate.tsx:18-38`)
- `ProAccessOnly` (`src/components/billing/ProAccessOnly.tsx:9-20`)
- `UpgradeLink` (`src/components/billing/UpgradeLink.tsx:15-26`)
- `PlanUsageLine` (`src/components/billing/PlanUsageLine.tsx:15-25`)
- `ProTypeTag` (`src/components/billing/ProTypeTag.tsx:9-19`)

They differ in what shows while the plan is unknown or failed (`usage === null`):

| Component | Pro access | Free | `null` (unknown or failed) |
| --- | --- | --- | --- |
| `ProAccessOnly` | children | nothing | nothing |
| `ProFeatureGate` | children | upgrade note | children |
| `UpgradeLink`, `PlanUsageLine`, `ProTypeTag` | nothing | their content | nothing |

In every case, the `<Suspense>` fallback (while loading) is `null`. `ProFeatureGate` depends on that: rendering the feature as the fallback would mount `FileUpload` twice and discard the upload its form holds (see its comment).

### Requirements

- New client components in `src/components/billing/PlanGate.tsx`, each with its own `<Suspense fallback={null}>`:
  - `WhenFreePlan({ children, otherwise })`. `children` is `(usage: FreePlanUsage) => ReactNode`, rendered only when the plan is known and Free. `otherwise` (optional, default `null`) renders for Pro access and for `null`, after loading.
  - `WhenProAccess({ children })`, rendered only when `usage?.hasProAccess`.
  - Export `FreePlanUsage` (the Free branch of `PlanUsage`) from `src/types/billing.ts`.
- Rewrite the five components on top of them, keeping their exports and props, so no caller changes:
  - `ProAccessOnly` becomes `WhenProAccess`.
  - `ProFeatureGate` becomes `WhenFreePlan` with the note as `children` and the feature as `otherwise`. Its comment about the remount stays.
  - `UpgradeLink`, `PlanUsageLine` and `ProTypeTag` become `WhenFreePlan` with their markup as `children`.
- Every row of the table above stays as it is.

### Tests

- No unit tests: client components only, per the coding standards.

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline).
- In Playwright, with gating on (inline `FEATURE_GATING_ENABLED=true`, `.env` untouched), check:
  - **Free throwaway account:**
    - the header Upgrade link;
    - "N of 50 items" in New item;
    - the `PRO` tags on File and Image;
    - the "Files and images are a Pro feature" note;
    - no Suggest tags button.
  - **Demo account (Pro):** no Upgrade link, no usage line, no tags, the upload field shows and Suggest tags shows.
  - **Gating off:** as Pro.
  - **Free account with an upload in progress:** the upload is kept while the dialog stays open.

  Delete the throwaway account through Settings afterwards.

## 7. Items DB Split

### Overview

`src/lib/db/items.ts` is 437 lines and does three jobs. This is a Medium finding of the code-scanner audit of 2026-12-21 (`docs/audit-results/CODEBASE_SCAN.md`). The 2026-12-14 audit deferred it.

The three jobs:

- select shapes and mappers (`:22-61`, `:411-437`);
- 9 read queries (`:63-221`, `:378-409`);
- write helpers and 5 mutations (`:223-376`).

Every new listing or mutation grows it.

**Order:** ship this after Search Items On Open, File Key Unique and Pin Action Reuse, which all edit this file, so their diffs stay readable.

### Requirements

- New folder `src/lib/db/items/`:
  - `select.ts`: `itemSummarySelect`, `itemDetailSelect`, the row types, `NEWEST_EDIT_FIRST`, `PINNED_FIRST`, `systemType`, `toItemSummary`, `toItemDetail`.
  - `queries.ts`: `getPinnedItems`, `getFavoriteItems`, `getRecentItems`, `getItemsByType`, `getFileItems`, `getCollectionItems`, `getSearchItems`, `getItemDetail`, `getItemFile`, `isFileKeyInUse`, `getItemStats`, `getItemCountsByType`, plus `PINNED_ITEMS_LIMIT` and `SEARCH_ITEMS_LIMIT`.
  - `mutations.ts`: `createItem`, `updateItem`, `deleteItem`, `setItemFavorite`, `setItemPinned`, and the private `setItemFlag`, `typeFieldData`, `tagConnectOrCreate`, `collectionLinks` and `fileData`.
- `src/lib/db/items.ts` becomes a re-export barrel of the public names, so every `@/lib/db/items` import and every `vi.mock("@/lib/db/items")` keeps working.
  - Nothing outside the folder imports the private helpers.
  - The barrel has no `"use server"`, since `src/lib/db/` isn't a server action module.
- While moving, delete the duplicate `isFavorite: rest.isFavorite, isPinned: rest.isPinned,` lines in `toItemDetail` (`:432-433`). `toItemSummary` already spreads both (Low finding).
- Move code only; change no query. Keep every comment with its code.

### Tests

- Every existing test passes unchanged: they import from `@/lib/db/items` or mock `@/lib/prisma`.
- No new tests (structure only).

### Verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL` inline). Every page keeps partial prerender.
- `git diff --stat` shows only the moves plus the barrel. No other file under `src/` changes.
- Quick Playwright pass as the demo user: dashboard, one items page, a collection page, the drawer, a star and a pin.

