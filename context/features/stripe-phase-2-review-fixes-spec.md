# Stripe Phase 2: Review Fixes

## Overview

Fix the findings from the 2026-12-18 review of Stripe Phase 2 (`context/features/stripe-phase-2-spec.md`, branch `feature/stripe-phase-2`, uncommitted). The review had three parts: a security reviewer, a React reviewer and an own pass. The Medium findings below were checked against the code before being written here.

Ship these on the same branch, in the same merge as Phase 2. Fixes 1 and 2 decide whether someone can be charged twice, or charged after deleting their account.

None of this needs `STRIPE_WEBHOOK_SECRET` or the Stripe CLI: unit tests cover every fix. The CLI checklist in the Phase 2 spec still runs afterwards.

## Requirements

### Medium

1. **A second checkout can charge twice.**
   - Where: `startCheckout` in `src/actions/billing.ts` refuses only when `user.isPro` is true, and only the webhook writes that column.
   - Scenario A: a user pays and returns to `/settings?checkout=success` before the webhook lands. The card still shows Upgrade, and a second Checkout creates a second subscription.
   - Scenario B: two tabs each start a Checkout, and both get paid.
   - Result: `pickCurrentSubscription` keeps one, and the other keeps charging.
   - Fix:
     - Add `liveSubscriptionState(customerId)` to `src/lib/billing.ts` (first written as `hasLiveSubscription`). It lists `status: "all"` and answers `"live"` when any subscription not in `ENDED_STATUSES` is past its first payment, `"incomplete"` when the only ones left still wait for it, and `"none"` otherwise.
     - `"incomplete"` still blocks Checkout, since that first payment can complete for about 23 hours. It answers "Your last Pro payment is still pending. Finish it, or try again once it expires (within a day)." instead of "You already have Pro" (review 2, Low).
     - In `startCheckout`, when `user.stripeCustomerId` is set, call it after the `isPro` check. If it is true, answer the same "You already have Pro. Use Manage billing to change your plan."
     - A user without a customer skips the call.
     - The action still writes nothing (Security rule 5).
   - Also (user, Dashboard): turn on Checkout's "limit customers to one subscription" setting if it is offered. That closes scenario B, which the server check can't fully close.
   - Tests:
     - `liveSubscriptionState` is `"live"` for active, trialing, past_due, unpaid and paused, and for a live one beside an incomplete one. It is `"incomplete"` for incomplete alone, and `"none"` for canceled, incomplete_expired and an empty list.
     - `startCheckout` refuses a customer with a live subscription without calling `checkout.sessions.create`.
     - `startCheckout` skips the check without a customer.
     - A Stripe error from the check answers "Couldn't start checkout. Try again."

2. **A Checkout paid after account deletion charges a card with no account.**
   - Where: `deleteUserAccount` in `src/lib/account.ts` cancels live subscriptions, but a Checkout session opened earlier stays open (up to 24 h).
   - Scenario: a user opens Checkout in tab A, deletes the account in tab B, then pays in tab A. Stripe creates a subscription for a customer no user holds, and the webhook only logs `no-user`.
   - Fix:
     - Add `endCustomerBilling(customerId)` to `src/lib/billing.ts`. It expires every `status: "open"` Checkout session of the customer (`checkout.sessions.list` with `customer`, then `checkout.sessions.expire`), then calls `cancelActiveSubscriptions`, in that order. A session completed between the two steps still has its subscription canceled.
     - `deleteUserAccount` calls it instead of `cancelActiveSubscriptions`. A Stripe error still returns `"billing-failed"` and deletes nothing.
     - In `src/app/api/webhooks/stripe/route.ts`, the `no-user` branch also calls `cancelActiveSubscriptions(customerId)`. It still answers 200 and logs the warning. If the cancel throws, answer 500 so Stripe retries.
     - The `customer.subscription.deleted` that follows finds nothing live, so it is a no-op.
   - Tests:
     - `endCustomerBilling` expires only open sessions, before any cancel, and rethrows a Stripe error.
     - `deleteUserAccount` calls it before the transaction.
     - The webhook's `no-user` branch cancels and answers 200, and answers 500 when the cancel fails.

3. **The plan gate remounts `FileUpload` and leaves a discarded key in the form.**
   - Where: `ProFeatureGate` in `src/components/billing/ProFeatureGate.tsx` renders `<Suspense fallback={children}>`, then renders the children again in `Gate` once the plan resolves. These are different tree slots, so `FileUpload` unmounts and remounts.
   - Scenario: a Pro user picks File and uploads before the plan promise resolves.
     - `FileUpload`'s unmount cleanup aborts the request and calls `discardUpload(key)`.
     - `NewItemDialog` still holds `upload` and `isUploading`, so Create sends a key whose object was deleted, and the save fails.
     - Unlikely: the dialog opens on a click, and the promise has usually resolved by then.
   - Fix: `fallback={null}`, so `FileUpload` mounts once, only after the plan is known. Update the component comment.
   - Done when: the gate's fallback renders no children. Check in the browser that File and Image still show the upload for Pro (gating off) and the note for Free.

4. **A thrown billing action skips the inline error.**
   - Where: `BillingActions` in `src/components/settings/BillingActions.tsx` awaits `chosen.run()` with no `try`.
   - Scenario: a network failure, or a server crash before the action answers, rejects the promise. The error reaches the route's error boundary instead of the form's `FormAlert`.
   - Fix: wrap the call in `try`/`catch`. Pass the error to `unstable_rethrow` from `next/navigation`, so the redirect to Stripe still works. Otherwise answer `{ success: false, data: null, error: "Couldn't reach billing. Try again." }`.
   - Done when: in the browser, aborting the server action request (see the lesson "`setOffline` closes the Playwright page mid-script") shows the message under the buttons, and the page stays.

### Low

5. **The `PRO` tag changes the File and Image radios' names.**
   - Where: `ProTypeTag` sits inside the radio's `<label>`, so the accessible name becomes "File PRO".
   - Fix: `aria-hidden` on the badge, plus an sr-only " (Pro plan)" in the same component.
   - Done when: the radio's name reads "File (Pro plan)" for Free users and "File" for Pro.

6. **A repeated billing error isn't announced again.**
   - Where: `FormAlert` in `BillingActions` stays mounted while the next attempt runs. An identical message is never re-announced, and the old one shows during the new attempt.
   - Fix: hide the alert while `useActionState`'s `isPending` is true, so each answer mounts a new alert.

7. **Stale comment.**
   - Where: the comment above `startCheckout` in `src/actions/billing.ts` says "useActionState's extra arguments are ignored".
   - Problem: `BillingActions` calls `run()` with no arguments.
   - Fix: say that the bound action is called with no arguments.

8. **The webhook answers 400 "Invalid signature" without `STRIPE_SECRET_KEY`.**
   - Where: `getStripe()` throws inside the `constructEvent` `try` in `src/app/api/webhooks/stripe/route.ts`.
   - Fix: answer 500 "Webhook not configured" when either `STRIPE_WEBHOOK_SECRET` or `STRIPE_SECRET_KEY` is unset, before reading the signature.
   - Test: the missing key answers 500, and `constructEvent` isn't called.

## Out of scope (recorded in the review, not fixed here)

- **`past_due` keeps Pro only if Smart Retries end in a cancel.** This is a Dashboard setting (a Phase 2 prerequisite) and stays a CLI checklist item.
- **Back from Stripe may restore the page from bfcache with the buttons disabled.** Not verified; check it during the CLI checklist and fix only if it reproduces.
- **`loadPlanUsage` runs two count queries on every AppShell render for Free users.** Accepted, like `loadSearchItems`.
- **Parallel webhook events for one customer can write an older read last.** The next event corrects it.
- **No retry on a Serializable abort (P2034).** It keeps the generic "Try again." answer the Phase 2 spec asked for.
- **`limit: 10` when listing subscriptions.** Fix 1 keeps a customer to one live subscription.
- **`ScrollToHash` scrolls on every mount while the hash is `#billing`.**
- **"Go Pro" on the homepage also shows to Pro users.**

## Done when

- `npm test` passes. Every new test was written first and failed first, and the coverage of `src/lib/`, `src/actions/` and `src/app/api/` stays at 80% or more.
- `npx tsc --noEmit`, `npm run lint` and `npm run build` (development `DATABASE_URL`) are clean.
- Fixes 3 and 4 are checked in the browser.
- The Phase 2 History entry lists these fixes. There is no separate entry: they ship in the same merge.
