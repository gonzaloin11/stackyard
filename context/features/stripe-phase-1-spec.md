# Stripe Integration, Phase 1: Core Infrastructure

## Overview

Build the server-side foundation for Pro subscriptions (roadmap steps 15 and 16) without changing anything users see: the Stripe client, the free-tier limits, the usage-limits module, the billing sync helpers, the `isPro` session field and the schema column the Billing card will need. Nothing calls the new limit checks or Stripe yet; Phase 2 (`context/features/stripe-phase-2-spec.md`) wires them in.

Reference: `docs/stripe-integration-plan.md` (sections 1 to 6 hold the code sketches; this spec says which parts belong to Phase 1).

Every part of this phase is covered by unit tests with Stripe and Prisma mocked, so it can be built, tested and merged without the Stripe CLI.

## Naming

The plan calls the limit rules `src/lib/plan.ts` and `src/lib/db/plan.ts`. In this phase they are the **usage-limits module**:

| Plan name | File in this phase | Holds |
| --------- | ------------------ | ----- |
| `src/lib/plan.ts` | `src/lib/usage-limits.ts` | `hasProAccess`, `PlanLimit`, `PlanLimitError` (pure, no database) |
| `src/lib/db/plan.ts` | `src/lib/db/usage-limits.ts` | `assertCanCreateItem`, `assertCanCreateCollection`, `assertProAccess` |

`isProStatus` describes Stripe subscription statuses, so it moves to `src/lib/billing.ts`.

## Requirements

### Package and client

- Install `stripe` pinned to an exact version. `23.4.0` was published 2026-12-17; run `npm view stripe time` and pick the newest release at least two weeks old. Confirm its peer range accepts `@types/node@^20`.
- `src/lib/stripe.ts`: `getStripe()` creates the client on first use (`maxNetworkRetries: 2`, `timeout: 10_000`, no `apiVersion`) and throws `STRIPE_SECRET_KEY is not set` when the key is missing. Importing the module must never need the key, so `npm run build` passes with no `STRIPE_*` variable set.

### Limits and flag

- `src/lib/constants/limits.ts`: `FREE_LIMITS = { items: 50, collections: 3 } as const`.
- `src/lib/constants/home.ts` builds the Free plan copy from `FREE_LIMITS` and drops `FREE_ITEMS`, `FREE_COLLECTIONS` and the "Move to limits.ts" comment. The homepage text must not change.
- `src/lib/flags.ts`: `isFeatureGatingEnabled()`, on unless `FEATURE_GATING_ENABLED` is exactly `"false"`, like `isEmailVerificationEnabled()`.

### Usage-limits module

`src/lib/usage-limits.ts`:

- `hasProAccess(isPro)`: `true` when the user is Pro or gating is off.
- `type PlanLimit = "items" | "collections" | "files"`.
- `PlanLimitError` (`name` `"PlanLimitError"`, `readonly limit`) with one message per limit, built from `FREE_LIMITS` (no literal 50 or 3):
  - items: "Free accounts hold up to 50 items. Upgrade to Pro for unlimited items."
  - collections: "Free accounts hold up to 3 collections. Upgrade to Pro for unlimited collections."
  - files: "Files and images are a Pro feature. Upgrade to Pro to upload them."

`src/lib/db/usage-limits.ts` (takes a `Prisma.TransactionClient`, like `assertOwnCollections`):

- `assertCanCreateItem(tx, userId, type)`: returns at once for Pro access; throws `PlanLimitError("files")` for `file` and `image` (use `isFileItemType`); otherwise counts the user's items (`where: { userId }`) and throws `PlanLimitError("items")` at `FREE_LIMITS.items` or more.
- `assertCanCreateCollection(tx, userId)`: the same with collections.
- `assertProAccess(userId)`: for checks outside a transaction (the upload route in Phase 2); throws `PlanLimitError("files")` without Pro access.
- A user row that can't be found counts as Free.
- No caller in this phase. The JSDoc says each create check must run inside a `Serializable` transaction.

### Billing helpers

- `src/lib/billing-prices.ts`: `priceIdFor(period)` (throws `<VAR> is not set` when the env variable is missing) and `periodForPrice(priceId)`.
- `src/lib/billing.ts`: `isProStatus` (`active`, `trialing`, `past_due`), `pickCurrentSubscription`, `billingStateFrom` (period end from `items.data[0].current_period_end`, `cancel_at`), `syncStripeCustomer(customerId)` (`updateMany` by `stripeCustomerId`, answers `"synced"` or `"no-user"`), `ensureStripeCustomer(user)` (idempotency key `devstash-customer-<userId>`, `updateMany` only where `stripeCustomerId` is null) and `cancelActiveSubscriptions(customerId)`. No caller in this phase.
- `src/lib/validations/billing.ts`: `billingPeriodSchema`.

### Schema

- Add `stripeCancelAt DateTime?` to `User` under `stripeCurrentPeriodEnd`, with the comment from the plan.
- Run `npx prisma migrate dev --name add_stripe_cancel_at` on the development branch only, then restart `npm run dev` (`context/lessons.md`, "A running dev server doesn't see a new Prisma column").

### Session `isPro`

- `src/types/next-auth.d.ts`: `Session.user.isPro: boolean`; `JWT.isPro?: boolean`.
- `src/lib/session-user.ts`: rename `keepTokenIfUserExists` to `refreshTokenUser`; the cached lookup selects `{ id: true, isPro: true }` and returns `{ ...token, isPro: user.isPro }`. Still one query per render, still `null` for a deleted user, still fails open on a database error.
- `src/auth.ts` calls the renamed function; `src/auth.config.ts` copies `isPro: token.isPro === true` to `session.user` (no import, stays edge-safe).
- Nothing reads `session.user.isPro` yet. `src/proxy.ts` must never read it.

### Data access and rate limit

- `getBillingUser(userId)` in `src/lib/db/users.ts`: `id`, `email`, `isPro`, `stripeCustomerId`, `stripePriceId`, `stripeCurrentPeriodEnd`, `stripeCancelAt` and `isDemo`; scoped by `id`; `null` when the user is gone.
- `RATE_LIMITS.billing` in `src/lib/rate-limit.ts`: 10 per 15 minutes, keyed by user id, with a comment.

### Environment and docs

- Replace the uncommitted Stripe block in `.env.example` with the plan's block (section 6, "Environment variables"): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY` and `FEATURE_GATING_ENABLED`, each with its comment. No publishable key.
- The local `.env` sets `FEATURE_GATING_ENABLED="false"` before Phase 2 wires the checks in.
- `context/project-overview.md`: drop `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` from the env list.
- `docs/test-files.md`: list the new test files.

### Stripe Dashboard (test mode, done by the user)

Plan section 7, steps 1 and 2: create the "DevStash Pro" product with an $8 monthly and a $72 yearly recurring price, and copy the secret key and both price ids into the local `.env`. Phase 1 tests don't need them; Phase 2 does.

## Decide at start

| # | Decision | Recommendation |
| - | -------- | -------------- |
| 1 | Does `past_due` keep Pro? | Yes (plan, open decision 1) |
| 2 | Add `stripeSubscriptionStatus String?` in the same migration, so the Billing card can say "Payment failed, update your card"? | Yes: one migration instead of two; `billingStateFrom` and `syncStripeCustomer` then write it |
| 3 | Demo account under gating | Seed it with `isPro: true` in `prisma/seed-data.ts` / `prisma/seed.ts` (it already holds more than 3 collections) |
| 4 | `stripe` version | Newest release at least two weeks old |

## Out of scope (Phase 2)

- The webhook route, the checkout and portal actions, the Billing card and every other UI change.
- Calling the usage-limits checks from `createItem`, `createCollection`, `updateItem` or `POST /api/upload`.
- Cancelling subscriptions on account deletion.
- Anything that needs the Stripe CLI.

## Testing

Write each test file first and see it fail before the code exists. Mock `@/lib/prisma`, `@/lib/stripe` (`getStripe` returning an object of `vi.fn()`s) and `process.env` with `vi.stubEnv`; no test calls Stripe or the database.

### Usage-limits module (required)

`src/lib/usage-limits.test.ts`:

- `hasProAccess`: Pro with gating on and off, Free with gating on (false) and off (true), `FEATURE_GATING_ENABLED` unset counts as on.
- `PlanLimitError`: `limit`, `name`, `instanceof Error`, and each message, checked against `FREE_LIMITS` values.

`src/lib/db/usage-limits.test.ts` (a mock transaction client with `user.findUnique`, `item.count` and `collection.count`):

- Pro user: no count runs, no throw, for items, collections and file types.
- Gating off: a Free user at 50 items and 3 collections passes; no count runs.
- Free user: 49 items passes, 50 throws `items`; 2 collections passes, 3 throws `collections`.
- `file` and `image` throw `files` for a Free user with 0 items; `snippet`, `note` and `link` don't.
- Counts are scoped: `item.count` and `collection.count` receive `where: { userId }`. Removing `userId` from the query must fail this test.
- A missing user row counts as Free.
- `assertProAccess`: Pro passes, Free throws `files`, gating off passes.

### Other Phase 1 tests

| File | Covers |
| ---- | ------ |
| `src/lib/flags.test.ts` | `isFeatureGatingEnabled`: unset, `"false"`, `"true"`, `"False"`, `"0"` |
| `src/lib/billing.test.ts` | `isProStatus` for every status; `pickCurrentSubscription` (a Pro subscription wins over a newer canceled one, empty list); `billingStateFrom` (item period end, `cancel_at`, `null`); `syncStripeCustomer` writes by customer id and answers `no-user`; `ensureStripeCustomer` (existing id, new customer with the idempotency key, only fills an empty column); `cancelActiveSubscriptions` cancels only Pro-status subscriptions and rethrows a Stripe error |
| `src/lib/billing-prices.test.ts` | `priceIdFor` per period and when unset; `periodForPrice` for both prices, an unknown price and `null` |
| `src/lib/stripe.test.ts` | throws without the key; returns the same client twice |
| `src/lib/session-user.test.ts` | `isPro` copied to the token; deleted user still `null`; database error still keeps the token |
| `src/lib/db/billing-user.test.ts` | `getBillingUser` selects the billing fields, scoped by `id`, `isDemo` for the demo email, `null` when missing |
| `src/lib/validations/billing.test.ts` | `monthly` and `yearly` pass; anything else fails with "Choose monthly or yearly" |

## Done when

- `npm test` passes; the new files are at or near 100% lines and `src/lib/`, `src/actions/` and `src/app/api/` stay at 80% or more.
- `npx tsc --noEmit`, `npm run lint` and `npm run build` (development `DATABASE_URL`, no `STRIPE_*` variables) are clean.
- The migration is applied to the development branch, and `npx prisma migrate status` shows it.
- In the browser on development: credentials sign-in, `/dashboard`, `/settings` and the homepage behave as before; a user deleted by script is still sent to `/sign-in` on the next load.
- The History entry notes that production needs `npx prisma migrate deploy` before the deploy that reads `stripeCancelAt` (the user runs it).
