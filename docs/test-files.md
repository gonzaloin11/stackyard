# Test Files

Where DevStash's Vitest unit tests live and what each one covers. For how to write tests, see "Testing" in `context/coding-standards.md`.

Each test file sits next to the file it covers, named `<file>.test.ts`. Vitest picks up only `src/**/*.test.ts` (`vitest.config.mts`), so components (`.tsx`) have no unit tests. Run them with `npm test`, or `npm run test:coverage` for v8 coverage.

## Server actions: `src/actions/`

| Test file | Covers |
| --- | --- |
| `src/actions/ai.test.ts` | `src/actions/ai.ts` |
| `src/actions/auth.test.ts` | `src/actions/auth.ts` |
| `src/actions/billing.test.ts` | `src/actions/billing.ts` |
| `src/actions/collections.test.ts` | `src/actions/collections.ts` |
| `src/actions/favorites.test.ts` | `src/actions/favorites.ts` |
| `src/actions/items.test.ts` | `src/actions/items.ts` |
| `src/actions/pins.test.ts` | `src/actions/pins.ts` |
| `src/actions/profile.test.ts` | `src/actions/profile.ts` |
| `src/actions/settings.test.ts` | `src/actions/settings.ts` |

## Route handlers: `src/app/api/`

| Test file | Covers |
| --- | --- |
| `src/app/api/auth/register/route.test.ts` | `src/app/api/auth/register/route.ts` |
| `src/app/api/auth/verify-email/route.test.ts` | `src/app/api/auth/verify-email/route.ts` |
| `src/app/api/items/[id]/route.test.ts` | `src/app/api/items/[id]/route.ts` |
| `src/app/api/items/[id]/file/route.test.ts` | `src/app/api/items/[id]/file/route.ts` |
| `src/app/api/search-items/route.test.ts` | `src/app/api/search-items/route.ts` |
| `src/app/api/upload/route.test.ts` | `src/app/api/upload/route.ts` |
| `src/app/api/webhooks/stripe/route.test.ts` | `src/app/api/webhooks/stripe/route.ts` |

## Auth config: `src/`

| Test file | Covers |
| --- | --- |
| `src/auth.config.test.ts` | the `session` callback in `src/auth.config.ts` |

## Utilities: `src/lib/`

| Test file | Covers |
| --- | --- |
| `src/lib/account.test.ts` | `src/lib/account.ts` |
| `src/lib/action-outcome.test.ts` | `src/lib/action-outcome.ts` |
| `src/lib/action-state.test.ts` | `src/lib/action-state.ts` |
| `src/lib/api-response.test.ts` | `src/lib/api-response.ts` |
| `src/lib/app-url.test.ts` | `src/lib/app-url.ts` |
| `src/lib/auth-adapter.test.ts` | `src/lib/auth-adapter.ts` |
| `src/lib/auth-errors.test.ts` | `src/lib/auth-errors.ts` |
| `src/lib/auth-redirect.test.ts` | `src/lib/auth-redirect.ts` |
| `src/lib/billing.test.ts` | `src/lib/billing.ts` |
| `src/lib/billing-prices.test.ts` | `src/lib/billing-prices.ts` |
| `src/lib/billing-display.test.ts` | `src/lib/billing-display.ts` |
| `src/lib/chaos-motion.test.ts` | `src/lib/chaos-motion.ts` |
| `src/lib/code-editor.test.ts` | `src/lib/code-editor.ts` |
| `src/lib/collection-options.test.ts` | `src/lib/collection-options.ts` |
| `src/lib/editor-preferences.test.ts` | `src/lib/editor-preferences.ts` |
| `src/lib/editor-themes.test.ts` | `src/lib/editor-themes.ts` |
| `src/lib/fetch-search-items.test.ts` | `src/lib/fetch-search-items.ts` |
| `src/lib/prisma-errors.test.ts` | `src/lib/prisma-errors.ts` |
| `src/lib/collection-sections.test.ts` | `src/lib/collection-sections.ts` |
| `src/lib/credentials.test.ts` | `src/lib/credentials.ts` |
| `src/lib/email.test.ts` | `src/lib/email.ts` |
| `src/lib/email-verification.test.ts` | `src/lib/email-verification.ts` |
| `src/lib/fetch-item-detail.test.ts` | `src/lib/fetch-item-detail.ts` |
| `src/lib/field-ids.test.ts` | `src/lib/field-ids.ts` |
| `src/lib/favorites-sort.test.ts` | `src/lib/favorites-sort.ts` |
| `src/lib/file-icons.test.ts` | `src/lib/file-icons.ts` |
| `src/lib/files.test.ts` | `src/lib/files.ts` |
| `src/lib/flag-action.test.ts` | `src/lib/flag-action.ts` |
| `src/lib/flags.test.ts` | `src/lib/flags.ts` |
| `src/lib/initials.test.ts` | `src/lib/initials.ts` |
| `src/lib/item-fields.test.ts` | `src/lib/item-fields.ts` |
| `src/lib/search-rank.test.ts` | `src/lib/search-rank.ts` |
| `src/lib/pagination.test.ts` | `src/lib/pagination.ts` |
| `src/lib/plan-usage.test.ts` | `src/lib/plan-usage.ts` |
| `src/lib/pluralize.test.ts` | `src/lib/pluralize.ts` |
| `src/lib/password.test.ts` | `src/lib/password.ts` |
| `src/lib/password-reset.test.ts` | `src/lib/password-reset.ts` |
| `src/lib/r2.test.ts` | `src/lib/r2.ts` |
| `src/lib/rate-limit.test.ts` | `src/lib/rate-limit.ts` |
| `src/lib/safe-url.test.ts` | `src/lib/safe-url.ts` |
| `src/lib/session.test.ts` | `src/lib/session.ts` |
| `src/lib/session-loader.test.ts` | `src/lib/session-loader.ts` |
| `src/lib/session-user.test.ts` | `src/lib/session-user.ts` |
| `src/lib/stripe.test.ts` | `src/lib/stripe.ts` |
| `src/lib/openai.test.ts` | `src/lib/openai.ts` |
| `src/lib/ai/request.test.ts` | `src/lib/ai/request.ts` |
| `src/lib/ai/summary.test.ts` | `src/lib/ai/summary.ts` |
| `src/lib/ai/explain.test.ts` | `src/lib/ai/explain.ts` |
| `src/lib/ai/optimize-prompt.test.ts` | `src/lib/ai/optimize-prompt.ts` |
| `src/lib/ai/tags.test.ts` | `src/lib/ai/tags.ts` |
| `src/lib/token-store.test.ts` | `src/lib/token-store.ts` |
| `src/lib/tokens.test.ts` | `src/lib/tokens.ts` |
| `src/lib/upload-file.test.ts` | `src/lib/upload-file.ts` |
| `src/lib/uploads.test.ts` | `src/lib/uploads.ts` |
| `src/lib/usage-limits.test.ts` | `src/lib/usage-limits.ts` |
| `src/lib/constants/item-types.test.ts` | `src/lib/constants/item-types.ts` |
| `src/lib/validations/auth.test.ts` | `src/lib/validations/auth.ts` |
| `src/lib/validations/ai.test.ts` | `src/lib/validations/ai.ts` |
| `src/lib/validations/billing.test.ts` | `src/lib/validations/billing.ts` |
| `src/lib/validations/collections.test.ts` | `src/lib/validations/collections.ts` |
| `src/lib/validations/editor-preferences.test.ts` | `src/lib/validations/editor-preferences.ts` |
| `src/lib/validations/field-errors.test.ts` | `src/lib/validations/field-errors.ts` |
| `src/lib/validations/items.test.ts` | `src/lib/validations/items.ts` |

## Database queries: `src/lib/db/`

Most of these files are named by topic, not after the file they cover.

| Test file | Covers |
| --- | --- |
| `src/lib/db/collection-options.test.ts` | `getCollectionOptions` and `assertOwnCollections` in `src/lib/db/collections.ts` |
| `src/lib/db/create-collection.test.ts` | `createCollection` in `src/lib/db/collections.ts` |
| `src/lib/db/collection-pages.test.ts` | `getCollections`, `getRecentCollections` and `getCollection` in `src/lib/db/collections.ts` |
| `src/lib/db/update-delete-collection.test.ts` | `updateCollection` and `deleteCollection` in `src/lib/db/collections.ts` |
| `src/lib/db/collection-items.test.ts` | `getCollectionItems` in `src/lib/db/items.ts` |
| `src/lib/db/create-item.test.ts` | `createItem` in `src/lib/db/items.ts` |
| `src/lib/db/current-user.test.ts` | `getCurrentUserId()` in `src/lib/db/users.ts` |
| `src/lib/db/editor-preferences.test.ts` | `getEditorPreferences` and `saveEditorPreferences` in `src/lib/db/users.ts` |
| `src/lib/db/delete-item.test.ts` | `deleteItem` in `src/lib/db/items.ts` |
| `src/lib/db/file-items.test.ts` | `getFileItems` in `src/lib/db/items.ts` |
| `src/lib/db/item-detail.test.ts` | `getItemDetail` in `src/lib/db/items.ts` |
| `src/lib/db/item-file.test.ts` | `getItemFile` and `isFileKeyInUse` in `src/lib/db/items.ts` |
| `src/lib/db/items-by-type.test.ts` | `getItemsByType` in `src/lib/db/items.ts` |
| `src/lib/db/search-items.test.ts` | `getSearchItems` in `src/lib/db/items.ts` |
| `src/lib/db/pinned-items.test.ts` | `getPinnedItems` in `src/lib/db/items.ts` |
| `src/lib/db/favorites.test.ts` | `getFavoriteItems` in `src/lib/db/items.ts` and `getFavoriteCollectionList` in `src/lib/db/collections.ts` |
| `src/lib/db/favorite-toggle.test.ts` | `setItemFavorite` in `src/lib/db/items.ts` and `setCollectionFavorite` in `src/lib/db/collections.ts` |
| `src/lib/db/pin-toggle.test.ts` | `setItemPinned` in `src/lib/db/items.ts` |
| `src/lib/db/prompt-content.test.ts` | `savePromptContent` in `src/lib/db/items.ts` |
| `src/lib/db/profile-queries.test.ts` | profile queries in `src/lib/db/items.ts` and `src/lib/db/users.ts` |
| `src/lib/db/update-item.test.ts` | `updateItem` in `src/lib/db/items.ts` |
| `src/lib/db/billing-user.test.ts` | `getBillingUser` in `src/lib/db/users.ts` |
| `src/lib/db/usage-limits.test.ts` | `src/lib/db/usage-limits.ts` |

Update this file when you add, rename or remove a test file.
