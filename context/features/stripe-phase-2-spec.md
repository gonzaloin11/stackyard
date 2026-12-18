# Stripe Integration, Phase 2: Integration & UI

## Overview

Turn the Phase 1 foundation (`context/features/stripe-phase-1-spec.md`) into working Pro subscriptions: the Stripe webhook, feature gating on every create path, Checkout and the Customer Portal from a Billing card on `/settings`, plan hints in the create dialogs, and subscription cancellation on account deletion. Completes roadmap steps 15 and 16 in test mode.

Reference: `docs/stripe-integration-plan.md` (sections 4 to 8 and 10).

Most of this phase can only be proven end to end with the **Stripe CLI** forwarding test-mode events to `localhost:3000`. Unit tests cover the logic; the CLI checklist below covers the flows.

## Prerequisites

- Phase 1 merged to `main`: `stripe` installed, `getStripe`, the usage-limits module, `src/lib/billing.ts`, `stripeCancelAt` migrated on development, `session.user.isPro`, `getBillingUser`, `RATE_LIMITS.billing`.
- Stripe CLI installed (`winget install Stripe.StripeCLI` or `scoop install stripe`) and `stripe login` done. It is not installed on this machine today.
- Test-mode Dashboard, plan section 7, steps 3 to 5 (done by the user): Customer Portal (update card, invoices, switch between both prices, cancel at period end, return URL), one subscription per customer if the Checkout settings offer it, Smart Retries with "cancel the subscription" after the last retry.
- Local `.env`: `STRIPE_SECRET_KEY`, both price ids and `FEATURE_GATING_ENABLED="false"` from Phase 1, plus `STRIPE_WEBHOOK_SECRET` from `stripe listen`.

## Requirements

### 1. Webhook route

`src/app/api/webhooks/stripe/route.ts` (plan section 5):

- `POST` only. Read `stripe-signature` and `await request.text()` before any `try`; never parse the body as JSON before `constructEvent`.
- 500 "Webhook not configured" when `STRIPE_WEBHOOK_SECRET` is unset; 400 "Missing signature" or "Invalid signature".
- For `checkout.session.completed` and `customer.subscription.created`, `.updated`, `.deleted`, `.paused` and `.resumed`, take the customer id from the event and call `syncStripeCustomer`. Never apply the event's own payload.
- 200 `{ received: true }` for ignored events, events without a customer, `synced` and `no-user` (`no-user` logs a warning with the event type and id); 500 when the sync throws, so Stripe retries.
- No session check: the signature authenticates it. `src/proxy.ts` must not match it.

Build and verify this first with `stripe listen` and `stripe trigger`, before any UI exists.

### 2. Feature gating

Wire the Phase 1 usage-limits checks into every create path. Reads, edits and deletes stay open (downgrade policy: nothing is deleted, content over the limit stays readable, editable and deletable).

- `createItem` in `src/lib/db/items.ts`: call `assertCanCreateItem(tx, userId, input.type)` first in the existing interactive transaction and pass `{ isolationLevel: "Serializable" }`.
- `createCollection` in `src/lib/db/collections.ts`: becomes `prisma.$transaction(async (tx) => { await assertCanCreateCollection(tx, userId); return tx.collection.create(...) }, { isolationLevel: "Serializable" })`. A duplicate name still surfaces as P2002.
- `updateItem` in `src/actions/items.ts`: when a replacement `fileKey` is sent, call `assertProAccess(userId)` before verifying the upload. Editing a file item's text fields needs no Pro.
- `POST /api/upload`: after the rate limit, `assertProAccess(userId)`; `PlanLimitError` answers `errorResponse(error.message, 403)`.
- `createItem`, `updateItem` and `createCollection` actions catch `PlanLimitError` and answer its message with `upgradeRequired: true` (new optional field on `UpdateItemState`, which `CreateItemState` aliases, and on `CreateCollectionState`), without logging it as an error. A `Serializable` abort (P2034) keeps the existing generic "Try again." answer.

### 3. Checkout and Customer Portal

`src/actions/billing.ts` (plan section 5):

- `startCheckout(period)`: session, `billingPeriodSchema`, `billing` rate limit, then in the `try`: `getBillingUser`, refuse the demo account ("The shared demo account can't subscribe.") and users who already have Pro ("You already have Pro. Use Manage billing to change your plan."), `ensureStripeCustomer`, `checkout.sessions.create` in `subscription` mode with `client_reference_id`, `subscription_data.metadata.userId`, and success and cancel URLs from `getAppUrl()` (`/settings?checkout=success#billing`, `/settings?checkout=canceled#billing`).
- `openBillingPortal()`: session, rate limit, "There's no billing account to manage yet." without a customer, `billingPortal.sessions.create` returning to `/settings#billing`.
- Both answer `{ success, data, error }` and call `redirect(url)` after the `try`. Neither writes `isPro` or any `stripe*` column (Security rule 5).

### 4. Billing card

`src/components/settings/BillingCard.tsx` (server) and `BillingActions.tsx` (client), rendered by `SettingsContent` after Editor preferences with `id="billing"`, for every account except the demo account (its note covers it). `SettingsContent` loads `getBillingUser` in its existing `Promise.all`.

| State | Shows |
| ----- | ----- |
| Free | "Free plan", "12 of 50 items", "2 of 3 collections", Upgrade monthly ($8 / month) and Upgrade yearly ($72 / year, "save 25%") from the homepage price constants |
| Pro, renewing | "Pro, monthly" or "Pro, yearly" (`periodForPrice`), "Renews on Jan 18, 2027", Manage billing |
| Pro, canceled in the portal | "Pro until Jan 18, 2027", "Your subscription won't renew.", Manage billing |
| Pro, `past_due` | "Payment failed. Update your card in Manage billing." if Phase 1 added `stripeSubscriptionStatus`; otherwise the renewing state |

- `?checkout=success`: "Payment received. Pro turns on within a few seconds; reload if it hasn't." `?checkout=canceled`: "Checkout canceled. You weren't charged." Read `searchParams` inside the `<Suspense>` boundary by passing the promise down (`context/lessons.md`, "Awaiting `params` in a dynamic page breaks instant navigation").
- `BillingActions`: one `<form action>` per button (`startCheckout.bind(null, "monthly")`, `.bind(null, "yearly")`, `openBillingPortal`) with `useActionState`, a pending spinner, and the returned error shown under the buttons.
- Dates use the existing date formatters; the card has no horizontal overflow at 390 px.

### 5. Plan hints in the UI

Hints only; the transactions in section 2 are the real check.

- `src/lib/plan-usage.ts`: `loadPlanUsage()` returns `{ hasProAccess, items, collections }`, follows `loadCollectionOptions` (reads the session through `getSession`, `null` when signed out or on errors, rethrows Next's errors, never redirects or rejects).
- `src/components/billing/PlanProvider.tsx`: `AppShell` starts `loadPlanUsage()` without `await` and the provider shares the promise; `router.refresh()` after a create starts a fresh one.
- `NewItemDialog` and `NewCollectionDialog`: show usage for users without Pro access ("12 of 50 items"); on `upgradeRequired`, `toast.error(message, { action: { label: "Upgrade", onClick: () => router.push("/settings#billing") } })`.
- `ItemTypePicker`: a `PRO` tag on File and Image for users without Pro access; picking one shows an upgrade note with a link to `/settings#billing` instead of `FileUpload`.
- With `FEATURE_GATING_ENABLED="false"`, no hint, tag or note shows.

### 6. Account deletion

Ship in the same merge as section 3: a Pro user who deletes their account must not keep being charged.

- `deleteUserAccount` in `src/lib/account.ts` selects `stripeCustomerId` and, when set, calls `cancelActiveSubscriptions` before the transaction. A Stripe error returns a new result `"billing-failed"` and deletes nothing.
- `src/actions/profile.ts` maps `"billing-failed"` to "Couldn't cancel your subscription, so your account wasn't deleted. Try again, or cancel it in Manage billing first."
- The Stripe customer is kept (invoices stay for bookkeeping); no refund (plan, open decisions 3 and 4).

### 7. Homepage and docs

- `src/components/home/Pricing.tsx`: "Go Pro" links to `/settings#billing` for signed-in visitors and `/register` otherwise; update its comment.
- `context/project-overview.md`: check roadmap steps 15 and 16 when shipped.
- `docs/test-files.md`: list the new test files.

## Decide at start

| # | Decision | Recommendation |
| - | -------- | -------------- |
| 1 | Sync on the success page instead of "reload if it hasn't"? | No, keep Security rule 5 as written (plan, open decision 5) |
| 2 | Trials, promotion codes, Stripe Tax | None in this phase |
| 3 | Usage line in the create dialogs for Free users always, or only near the limit? | Always, so the limit is never a surprise |

## Out of scope (launch, roadmap step 21)

- Live-mode Dashboard setup, the production webhook endpoint and its secret, and the Stripe variables in Vercel (plan section 7, steps 6 to 8).
- `npx prisma migrate deploy` against production, run by the user before the deploy that reads `stripeCancelAt`.
- Turning gating on anywhere but a local test.

## Testing

### Unit tests (Vitest, Stripe and Prisma mocked)

| File | Covers |
| ---- | ------ |
| `src/app/api/webhooks/stripe/route.test.ts` | missing secret 500; missing or bad signature 400; ignored event 200 with no sync; event without a customer 200; expanded customer object; synced 200; `no-user` 200 and warning; sync error 500 |
| `src/actions/billing.test.ts` | signed out; invalid period; rate limited; demo; already Pro; Stripe error answers "Couldn't start checkout. Try again."; checkout URLs, price and metadata; redirect to the session URL; portal without a customer; portal redirect |
| `src/lib/plan-usage.test.ts` | signed out, Pro, Free with counts, gating off, database error `null`, Next errors rethrown |
| Changed: `createItem` and `createCollection` query tests | the check runs first inside the transaction; `isolationLevel: "Serializable"` is passed; a `PlanLimitError` rolls back with nothing created |
| Changed: item and collection action tests | `PlanLimitError` answers its message with `upgradeRequired: true` and isn't logged; a replacement upload by a Free user is refused before `verifyUploadedFile` |
| Changed: `src/app/api/upload/route.test.ts` | 403 with the files message for a Free user; Pro and gating off still get a URL |
| Changed: `src/lib/account.test.ts` and `src/actions/profile.test.ts` | cancels before deleting; `billing-failed` deletes nothing; no customer skips Stripe |

Write each new test first and see it fail. Removing the limit check from `createItem` or `createCollection` must fail a test.

### Stripe CLI checklist (test mode, local)

Run `stripe listen --forward-to localhost:3000/api/webhooks/stripe`, put the printed `whsec_...` in `.env` as `STRIPE_WEBHOOK_SECRET` and restart `npm run dev`. Use throwaway test accounts on the development branch and delete them afterwards.

- [ ] `stripe trigger customer.subscription.updated` (a customer no user holds): 200 and the "no user holds" warning.
- [ ] `curl -X POST localhost:3000/api/webhooks/stripe -d '{}' -H 'stripe-signature: t=1,v1=bad'`: 400.
- [ ] With `FEATURE_GATING_ENABLED="true"` temporarily: a Free account gets the limit error and Upgrade toast on its 51st item and 4th collection, the `PRO` tags and upgrade note for File and Image, and a 403 from `/api/upload`.
- [ ] Upgrade monthly with `4242 4242 4242 4242`: Checkout opens, `/settings?checkout=success` shows the notice, `stripe listen` shows 2xx for each event, a reload shows "Pro, monthly" and the renewal date, and the limits and tags are gone.
- [ ] `4000 0025 0000 3155` (3D Secure) completes after the challenge; `4000 0000 0000 9995` (declined) stays on Checkout and the user stays Free.
- [ ] Checkout's back link: "Checkout canceled" notice, still Free, no subscription in the Dashboard.
- [ ] Manage billing: switch to yearly shows "Pro, yearly"; cancel shows "Pro until <date>"; renew shows "Renews on" again.
- [ ] A test clock advanced past the period end: the canceled subscription ends, the user is Free, content over the limit is still readable, editable and deletable, and creates are blocked.
- [ ] A test clock renewal with `4000 0000 0000 0341`: `past_due` keeps Pro (and shows the payment-failed line if the status column exists); after the last retry, Free.
- [ ] `stripe events resend <id>` for a handled event: same row, no error.
- [ ] Upgrade clicked twice quickly: one customer in the Dashboard.
- [ ] Delete account as a Pro test user: the subscription shows canceled in the Dashboard, the account is gone, and the later `customer.subscription.deleted` answers 200.
- [ ] Demo account: no Billing card; `startCheckout` refused.
- [ ] Billing card at 390 px (iframe) with no horizontal overflow, buttons reachable by keyboard, no console errors.

## Done when

- `npm test` passes with coverage of `src/lib/`, `src/actions/` and `src/app/api/` at 80% or more; `npx tsc --noEmit`, `npm run lint` and `npm run build` (development `DATABASE_URL`) are clean, and the build still passes with no `STRIPE_*` variable set.
- Every item of the Stripe CLI checklist passes, or the History entry names the ones not run.
- `FEATURE_GATING_ENABLED` is back to `"false"` in the local `.env`, and test customers and subscriptions are canceled in the Dashboard.
