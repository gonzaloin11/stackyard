# Stripe Integration Plan

A plan for DevStash Pro subscriptions through Stripe: $8 a month or $72 a year, with Free-tier limits (50 items, 3 collections) and Pro-only features enforced on the server. It covers roadmap steps 15 (Stripe Checkout, Billing Portal, webhooks) and 16 (free-tier limits, downgrade policy, feature gating flag). Nothing here is built yet.

Five rules shape it:

1. **Webhooks are the only writer of `isPro` and the `stripe*` columns**, as `context/project-overview.md` (Security rule 5) requires. The checkout redirect never changes billing state.
2. **Every webhook re-reads the customer's subscriptions from Stripe** and overwrites the user row with what it finds, instead of applying the event's payload. Duplicate, late and out-of-order events all end in the same row, so no event log table is needed for idempotency.
3. **Limits are enforced inside the create transaction** (count + create, `Serializable`), never only in the UI.
4. **The session's `isPro` comes from the existing per-request user lookup** in the `jwt` callback, so a webhook's change shows on the next request with no extra query.
5. **Hosted Checkout and the hosted Customer Portal only.** No Stripe.js, no Elements, no publishable key.

Sources: `prisma/schema.prisma`, `src/auth.ts`, `src/auth.config.ts`, `src/lib/session.ts`, `src/lib/session-user.ts`, `src/lib/db/users.ts`, `src/lib/db/items.ts`, `src/lib/db/collections.ts`, `src/actions/items.ts`, `src/actions/collections.ts`, `src/actions/profile.ts`, `src/lib/account.ts`, `src/app/api/upload/route.ts`, `src/lib/api-response.ts`, `src/lib/rate-limit.ts`, `src/lib/flags.ts`, `src/lib/app-url.ts`, `src/proxy.ts`, `src/components/settings/SettingsContent.tsx`, `src/components/home/Pricing.tsx`, `src/lib/constants/home.ts`, `.env.example`, `context/project-overview.md`, `context/lessons.md`; Stripe docs through Context7 (`/websites/stripe`, `/stripe/stripe-node`); `npm view stripe` (latest `23.4.0`, published 2026-12-17); Next.js `redirect` docs in `node_modules/next/dist/docs/app/api-reference/functions/redirect.md`.

_Researched 2026-12-18._

---

## 1. Current state

### User model

`prisma/schema.prisma` already has every billing column the plan needs except one (see [Migration](#migration)):

| Column | Type | Used today |
| ------ | ---- | ---------- |
| `isPro` | `Boolean @default(false)` | Only by the seed (`prisma/seed.ts` writes `isPro: false` for the demo user) |
| `stripeCustomerId` | `String? @unique` | No |
| `stripeSubscriptionId` | `String? @unique` | No |
| `stripePriceId` | `String?` | No |
| `stripeCurrentPeriodEnd` | `DateTime?` | No |

The schema comment already says "Stripe webhooks are the source of truth; these are a cache". No migration created these columns separately: they are in `20261206171513_init`.

### Auth and session

- **JWT sessions** (`session: { strategy: "jwt" }` in `src/auth.ts`). The edge-safe config in `src/auth.config.ts` holds the providers and a `session` callback that copies `token.sub` to `session.user.id`. `Session.user` is typed in `src/types/next-auth.d.ts` with `id` only.
- **The `jwt` callback already queries the database on every session read.** `src/auth.ts` sets `jwt: ({ token, user }) => (user ? token : keepTokenIfUserExists(token))`, and `keepTokenIfUserExists` (`src/lib/session-user.ts`) runs `prisma.user.findUnique({ where: { id }, select: { id: true } })`, wrapped in React `cache()` so it runs once per server render. It fails open on a database error.
- **This is the workaround the research prompt describes, already in place for another reason** (stale sessions of deleted users). Adding `isPro: true` to that `select` gives a fresh `isPro` on every request at no extra query cost.
- **`trigger === "update"` is irrelevant here.** No app code calls `useSession()` or `update()` (the only `useSession` is in the unused `src/lib/mock-data.ts`). Server components read the session through `getSession()`; server actions and route handlers through `getSignedInUserId()` (`src/lib/session.ts`). Each of those calls `auth()`, which runs the `jwt` callback. So a reload after checkout is enough.
- **Server components can't write cookies**, so the `isPro` returned by the callback is never saved to the cookie from a page render (`context/lessons.md`, "A deleted user stays signed in"). That doesn't matter: it is recomputed on every request. The edge proxy (`src/proxy.ts`) only checks that a session exists and must never read `isPro`.

### How user data is read

| Where | How | Example |
| ----- | --- | ------- |
| Server components | `getSession()` (cached, `io()` first), or `getCurrentUserId()` which redirects to `/sign-in` | `SettingsContent`, sidebar, dashboard |
| Server actions | `getSignedInUserId()`, answer `SIGNED_OUT_MESSAGE` when null | every action in `src/actions/` |
| Route handlers | `getSignedInUserId()` **outside** any `try` | `POST /api/upload` |
| Client components | a promise started in `AppShell` without `await`, shared by a provider, read with `use()` inside `<Suspense>` | `loadCollectionOptions` + `CollectionOptionsProvider`, `loadEditorPreferences` + `EditorPreferencesProvider` |
| Profile fields | `getProfileUser(userId)` in `src/lib/db/users.ts` (returns `hasPassword` and `isDemo`, never the hash) | `/profile`, `/settings` |

### Existing payment code

None. No `stripe` package in `package.json`, no `src/lib/stripe.ts`, no `/api/webhooks/stripe`. Billing appears only as copy:

- `src/lib/constants/home.ts` holds the prices (`PRO_MONTHLY = 8`, `PRO_YEARLY = 72`), the free limits (`FREE_ITEMS = 50`, `FREE_COLLECTIONS = 3`, with the comment "Move to src/lib/constants/limits.ts (FREE_LIMITS) when limits are enforced") and `type BillingPeriod = "monthly" | "yearly"`.
- `src/components/home/Pricing.tsx`: "Go Pro" links to `/register` with the comment "Stripe Checkout comes with billing (roadmap step 15)".
- `.env.example` has an **uncommitted** Stripe block (`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY`), appended without the blank line and comments the other blocks have. `context/project-overview.md` names the publishable key `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Hosted Checkout needs no publishable key, so this plan drops it.

---

## 2. Feature gating analysis

### What Free and Pro get

From `context/project-overview.md` (Monetization):

| Feature | Free | Pro | Built today |
| ------- | ---- | --- | ----------- |
| Items | 50 | Unlimited | Yes, no limit enforced |
| Collections | 3 | Unlimited | Yes, no limit enforced |
| File and image items (R2 uploads) | No | Yes | Yes, open to everyone |
| AI features | No | Yes | No |
| ZIP export | No | Yes | No |
| Custom types | No | Yes (future) | No |
| JSON export | Yes | Yes | No |

**Downgrade policy:** nothing is deleted. Content over the limit stays readable, editable and deletable; creating items, collections and uploads is blocked until the user is back under the limit. Existing file and image items stay viewable and downloadable after a downgrade.

**Flag:** `FEATURE_GATING_ENABLED="false"` unlocks everything in development; gating turns on before launch.

### Where limits and Pro checks go

| Gate | Server check (authoritative) | UI hint |
| ---- | ---------------------------- | ------- |
| 50 items | `createItem` in `src/lib/db/items.ts`, inside its existing interactive `$transaction` | New item dialog: "12 of 50 items", upgrade toast on failure |
| 3 collections | `createCollection` in `src/lib/db/collections.ts` (today a plain `create`; becomes a transaction) | New collection dialog, same |
| File and image items | `createItem` when `type` is `file` or `image`; `POST /api/upload` (403); `updateItem` when a replacement `fileKey` is sent | `ItemTypePicker` shows a `PRO` tag on File and Image; picking one shows an upgrade note instead of `FileUpload` |
| AI, ZIP export, custom types | Call `assertProAccess(userId)` first in each new action or route when it is built | `PRO` badges, as the sidebar already shows for Files and Images (`proOnly` in `ITEM_TYPE_META`) |

Nothing gates **reads**, **edits** or **deletes**, per the downgrade policy. Editing a file item's text fields stays open; only uploading a replacement file needs Pro.

### Why `Serializable`

"Count, then create" is a check-then-insert guard. `context/lessons.md` ("Moving work into `after()` opens a check-then-insert race") records that such guards need a constraint or a `Serializable` transaction. Two parallel creates at 49 items would otherwise both pass. Postgres aborts one of them (Prisma `P2034`), which the actions' existing generic catch already turns into "Couldn't create the item. Try again."

### Settings page structure

`/settings` (`src/app/(app)/settings/page.tsx`) renders `SettingsContent` inside one `<Suspense>`. Cards, in order: Editor preferences (every account), then either the demo note (`demo@devstash.io`) or Change password (credentials accounts) and Delete account. The `(app)/layout.tsx` comment already says billing and export join this page later. A **Billing** card goes after Editor preferences, with `id="billing"` so Checkout and the portal can return to `/settings#billing`.

---

## 3. API, error and environment patterns to follow

### Route handlers

- Read the session (`getSignedInUserId()`) and request data **before** any `try`, so Next's prerender bail-out is never caught (`context/lessons.md`, "Route handler's `try/catch` swallows the prerender bail-out").
- Answer through `errorResponse(error, status)` and `rateLimitedResponse(reset)` from `src/lib/api-response.ts`; success is `{ success: true, data, error: null }`.
- Log with `console.error("<what failed>", error)` and answer a generic message.
- `src/proxy.ts` only matches app pages, so `/api/webhooks/stripe` is never redirected to sign-in. The webhook is authenticated by its signature, not a session.

### Server actions

- `"use server"`, check the session first, validate with Zod `safeParse`, rate limit after validation, then `try`/`catch` around the work.
- Answer `{ success, data, error }` plus extra fields where the form needs them (`fieldErrors`, `notFound`).
- `redirect()` throws Next's control-flow error, so it goes **after** the `try`. The Next docs confirm `redirect` accepts absolute URLs for external links, so actions can redirect straight to Checkout and the portal.

### Rate limits

`RATE_LIMITS` in `src/lib/rate-limit.ts`, checked with `checkRateLimit(name, ...keyParts)` and answered with `rateLimitMessage(reset)`. Add one `billing` rule for both billing actions.

### Environment variables

- Server-only values are read from `process.env` at call time, never at module load: a missing variable must not break `next build` (`context/lessons.md`, "Vercel build fails at 'Collecting page data'"). So the Stripe client is created lazily.
- Flags follow `src/lib/flags.ts`: on unless the value is exactly `"false"`, so a missing or mistyped value fails closed.
- Absolute URLs come from `getAppUrl()` (`src/lib/app-url.ts`), never from the request's `Host` header.
- Every new variable goes into `.env.example` with a comment, and into Vercel (Production scope) before the deploy that reads it.

---

## 4. Design

### Upgrade flow

```
Settings > Billing > "Upgrade, monthly"
  → startCheckout("monthly")                         server action
      session check, Zod, rate limit, not demo, not already Pro
      ensureStripeCustomer(user)                     creates the customer once, stores stripeCustomerId
      stripe.checkout.sessions.create({ mode: "subscription", customer, ... })
  → redirect(session.url)                            Stripe-hosted Checkout
  → /settings?checkout=success#billing               shows "Pro turns on in a few seconds"
                                                     (does not change billing state)

Stripe → POST /api/webhooks/stripe
  constructEvent(raw body, signature, secret)        400 on a bad signature
  customer id from the event
  syncStripeCustomer(customerId)                     lists the customer's subscriptions in Stripe,
                                                     picks the current one, writes isPro and the
                                                     stripe* columns with updateMany by customer id
  → 200 (500 on a database or Stripe error, so Stripe retries)

Next request → auth() → jwt callback → user lookup selects isPro → session.user.isPro
```

### Manage, switch, cancel

"Manage billing" calls `openBillingPortal()`, which creates a Customer Portal session and redirects to it. The portal handles card changes, invoices, switching between monthly and yearly, and cancellation. Each change sends `customer.subscription.updated` or `.deleted`, which runs the same sync.

### Which statuses count as Pro

| Stripe status | Pro? | Why |
| ------------- | ---- | --- |
| `active`, `trialing` | Yes | Paid or in trial |
| `past_due` | Yes (recommended, see [Open decisions](#11-open-decisions)) | Stripe is retrying the card; access ends when retries run out and the status becomes `unpaid` or `canceled` |
| `incomplete`, `incomplete_expired`, `unpaid`, `canceled`, `paused` | No | Not paid |

A subscription that was canceled in the portal stays `active` until the period ends (then `customer.subscription.deleted` arrives), so the user keeps Pro for the time they paid for.

### Billing period end

Since Stripe API version `2025-03-31.basil`, `current_period_end` lives on each **subscription item**, not on the subscription. DevStash subscriptions have one item, so the sync reads `subscription.items.data[0].current_period_end`. Invoice events are not handled at all: `invoice.subscription` also moved in that version, and a failed renewal already reaches the app as `customer.subscription.updated` with status `past_due`.

---

## 5. Files to create

### `src/lib/stripe.ts`

Server-only client, created on first use so a build without `STRIPE_SECRET_KEY` doesn't fail. No `apiVersion`: each `stripe-node` major pins the API version its TypeScript types describe.

```ts
import Stripe from "stripe";

let client: Stripe | undefined;

// Created on first use, so importing this module (a build collecting page data) never needs the key.
// No apiVersion: the SDK pins the version its types were written for.
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client = new Stripe(key, { maxNetworkRetries: 2, timeout: 10_000 });
  return client;
}
```

### `src/lib/constants/limits.ts`

```ts
// Free-tier limits. Pro has none. Read by the create transactions and the plan copy on the homepage.
export const FREE_LIMITS = {
  items: 50,
  collections: 3,
} as const;
```

`src/lib/constants/home.ts` then builds `FREE_PLAN_FEATURES` from `FREE_LIMITS` and drops its local `FREE_ITEMS` and `FREE_COLLECTIONS`.

### `src/lib/billing-prices.ts`

```ts
import type { BillingPeriod } from "@/lib/constants/home";

const PRICE_ENV: Record<BillingPeriod, string> = {
  monthly: "STRIPE_PRICE_ID_MONTHLY",
  yearly: "STRIPE_PRICE_ID_YEARLY",
};

// The Stripe price for a billing period. Read at call time, so a missing value fails the checkout, not the build.
export function priceIdFor(period: BillingPeriod): string {
  const priceId = process.env[PRICE_ENV[period]];
  if (!priceId) throw new Error(`${PRICE_ENV[period]} is not set`);
  return priceId;
}

// The billing period of a stored price, for the Billing card; null for a price this app doesn't sell
export function periodForPrice(priceId: string | null): BillingPeriod | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_ID_MONTHLY) return "monthly";
  if (priceId === process.env.STRIPE_PRICE_ID_YEARLY) return "yearly";
  return null;
}
```

`BillingPeriod` moves from `src/lib/constants/home.ts` to `src/lib/constants/billing.ts` if more than the homepage and this file need it; until then importing it from `home.ts` is fine.

### `src/lib/plan.ts`

Pure rules, no database, fully unit-testable.

```ts
import type Stripe from "stripe";
import { isFeatureGatingEnabled } from "@/lib/flags";

// past_due keeps Pro while Stripe retries the card; see docs/stripe-integration-plan.md
const PRO_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set(["active", "trialing", "past_due"]);

export function isProStatus(status: Stripe.Subscription.Status): boolean {
  return PRO_STATUSES.has(status);
}

// Pro features are open to everyone while gating is off (development)
export function hasProAccess(isPro: boolean): boolean {
  return isPro || !isFeatureGatingEnabled();
}

export type PlanLimit = "items" | "collections" | "files";

const LIMIT_MESSAGES: Record<PlanLimit, string> = {
  items: "Free accounts hold up to 50 items. Upgrade to Pro for unlimited items.",
  collections: "Free accounts hold up to 3 collections. Upgrade to Pro for unlimited collections.",
  files: "Files and images are a Pro feature. Upgrade to Pro to upload them.",
};

// Thrown inside a create transaction, so nothing is written; the action answers with an upgrade prompt
export class PlanLimitError extends Error {
  constructor(readonly limit: PlanLimit) {
    super(LIMIT_MESSAGES[limit]);
    this.name = "PlanLimitError";
  }
}
```

Build `LIMIT_MESSAGES` from `FREE_LIMITS` instead of literal numbers when writing it.

### `src/lib/flags.ts` (add to the existing file)

```ts
// On unless FEATURE_GATING_ENABLED is exactly "false": a missing or mistyped value keeps the
// free-tier limits and Pro checks on rather than giving everything away.
export function isFeatureGatingEnabled(): boolean {
  return process.env.FEATURE_GATING_ENABLED !== "false";
}
```

### `src/lib/db/plan.ts`

Checks that run inside the create transactions, next to `assertOwnCollections`, which already takes a transaction client.

```ts
import type { Prisma } from "@/generated/prisma/client";
import { FREE_LIMITS } from "@/lib/constants/limits";
import { isFileItemType } from "@/lib/files";
import { hasProAccess, PlanLimitError } from "@/lib/plan";
import { prisma } from "@/lib/prisma";

type Tx = Prisma.TransactionClient;

async function userHasProAccess(tx: Tx, userId: string): Promise<boolean> {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { isPro: true } });
  return hasProAccess(user?.isPro ?? false);
}

// Throws PlanLimitError when a Free user is at the item limit or creates a file or image item.
// Call inside a Serializable transaction, so two parallel creates can't both pass the count.
export async function assertCanCreateItem(tx: Tx, userId: string, type: string): Promise<void> {
  if (await userHasProAccess(tx, userId)) return;
  if (isFileItemType(type)) throw new PlanLimitError("files");
  const items = await tx.item.count({ where: { userId } });
  if (items >= FREE_LIMITS.items) throw new PlanLimitError("items");
}

export async function assertCanCreateCollection(tx: Tx, userId: string): Promise<void> {
  if (await userHasProAccess(tx, userId)) return;
  const collections = await tx.collection.count({ where: { userId } });
  if (collections >= FREE_LIMITS.collections) throw new PlanLimitError("collections");
}

// For Pro-only actions and routes outside a transaction (uploads now; AI and ZIP export later)
export async function assertProAccess(userId: string): Promise<void> {
  if (!(await userHasProAccess(prisma, userId))) throw new PlanLimitError("files");
}
```

`assertProAccess` takes the limit to report as a parameter once AI and export exist; with uploads as its only caller, `"files"` is enough.

### `src/lib/billing.ts`

The one writer of billing state, plus the customer and cancel helpers.

```ts
import type Stripe from "stripe";
import { isProStatus } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export interface BillingState {
  isPro: boolean;
  stripeSubscriptionId: string | null;
  stripePriceId: string | null;
  stripeCurrentPeriodEnd: Date | null;
  stripeCancelAt: Date | null;
}

const NO_SUBSCRIPTION: BillingState = {
  isPro: false,
  stripeSubscriptionId: null,
  stripePriceId: null,
  stripeCurrentPeriodEnd: null,
  stripeCancelAt: null,
};

const fromUnix = (seconds: number) => new Date(seconds * 1000);

// Stripe lists newest first. A subscription that grants Pro wins over a newer canceled or
// incomplete one (an abandoned second checkout must not hide a paid subscription).
export function pickCurrentSubscription(subscriptions: Stripe.Subscription[]): Stripe.Subscription | null {
  return subscriptions.find((subscription) => isProStatus(subscription.status)) ?? subscriptions[0] ?? null;
}

// Since API 2025-03-31.basil the billing period lives on the subscription item, not the subscription
export function billingStateFrom(subscription: Stripe.Subscription | null): BillingState {
  if (!subscription) return NO_SUBSCRIPTION;
  const item = subscription.items.data[0];
  return {
    isPro: isProStatus(subscription.status),
    stripeSubscriptionId: subscription.id,
    stripePriceId: item?.price.id ?? null,
    stripeCurrentPeriodEnd: item ? fromUnix(item.current_period_end) : null,
    stripeCancelAt: subscription.cancel_at ? fromUnix(subscription.cancel_at) : null,
  };
}

// Copies the customer's current subscription from Stripe onto their user row. Reads Stripe instead
// of trusting the event payload, so duplicate, late or out-of-order events all write the same row.
// "no-user" when no user holds this customer (the account was deleted): the caller still answers 200.
export async function syncStripeCustomer(customerId: string): Promise<"synced" | "no-user"> {
  const { data } = await getStripe().subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const { count } = await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: billingStateFrom(pickCurrentSubscription(data)),
  });
  return count > 0 ? "synced" : "no-user";
}

interface CustomerOwner {
  id: string;
  email: string;
  stripeCustomerId: string | null;
}

// The user's Stripe customer, created on their first checkout. The idempotency key makes two
// parallel checkouts get the same customer; updateMany only fills an empty column, so neither
// overwrites the other.
export async function ensureStripeCustomer(user: CustomerOwner): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await getStripe().customers.create(
    { email: user.email, metadata: { userId: user.id } },
    { idempotencyKey: `devstash-customer-${user.id}` },
  );
  await prisma.user.updateMany({
    where: { id: user.id, stripeCustomerId: null },
    data: { stripeCustomerId: customer.id },
  });
  return customer.id;
}

// Cancels every subscription that still grants Pro, at once, for account deletion. Throws on a
// Stripe error so the caller keeps the account rather than leaving a card being charged.
export async function cancelActiveSubscriptions(customerId: string): Promise<void> {
  const stripe = getStripe();
  const { data } = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const active = data.filter((subscription) => isProStatus(subscription.status));
  await Promise.all(active.map((subscription) => stripe.subscriptions.cancel(subscription.id)));
}
```

Check while building: if a second checkout created the customer between the read and the `updateMany`, both got the same customer through the idempotency key, so returning `customer.id` is still right. The key only dedupes for 24 hours, which covers parallel clicks.

### `src/lib/validations/billing.ts`

```ts
import { z } from "zod";

export const billingPeriodSchema = z.enum(["monthly", "yearly"], { error: "Choose monthly or yearly" });
```

### `src/actions/billing.ts`

```ts
"use server";

import { redirect } from "next/navigation";
import { getAppUrl } from "@/lib/app-url";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { ensureStripeCustomer } from "@/lib/billing";
import { priceIdFor } from "@/lib/billing-prices";
import { getBillingUser } from "@/lib/db/users";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { getStripe } from "@/lib/stripe";
import { billingPeriodSchema } from "@/lib/validations/billing";

export interface BillingActionState {
  success: boolean;
  data: null;
  error: string | null;
}

function failure(error: string): BillingActionState {
  return { success: false, data: null, error };
}

// Sends the user to Stripe Checkout for Pro. Billing state is never written here: the webhook
// sets isPro once Stripe confirms the payment.
export async function startCheckout(period: unknown): Promise<BillingActionState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = billingPeriodSchema.safeParse(period);
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Choose monthly or yearly");

  const limit = await checkRateLimit("billing", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  let url: string;
  try {
    const user = await getBillingUser(userId);
    if (!user) return failure(SIGNED_OUT_MESSAGE);
    if (user.isDemo) return failure("The shared demo account can't subscribe.");
    if (user.isPro) return failure("You already have Pro. Use Manage billing to change your plan.");

    const customerId = await ensureStripeCustomer(user);
    const appUrl = getAppUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: userId,
      line_items: [{ price: priceIdFor(parsed.data), quantity: 1 }],
      subscription_data: { metadata: { userId } },
      success_url: `${appUrl}/settings?checkout=success#billing`,
      cancel_url: `${appUrl}/settings?checkout=canceled#billing`,
    });
    if (!session.url) throw new Error("Checkout session has no URL");
    url = session.url;
  } catch (error) {
    console.error("Starting checkout failed", error);
    return failure("Couldn't start checkout. Try again.");
  }

  // Outside the try: redirect() throws Next's control-flow error
  redirect(url);
}

export async function openBillingPortal(): Promise<BillingActionState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const limit = await checkRateLimit("billing", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  let url: string;
  try {
    const user = await getBillingUser(userId);
    if (!user?.stripeCustomerId) return failure("There's no billing account to manage yet.");
    const session = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getAppUrl()}/settings#billing`,
    });
    url = session.url;
  } catch (error) {
    console.error("Opening the billing portal failed", error);
    return failure("Couldn't open billing. Try again.");
  }

  redirect(url);
}
```

### `src/app/api/webhooks/stripe/route.ts`

```ts
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { errorResponse } from "@/lib/api-response";
import { syncStripeCustomer } from "@/lib/billing";
import { getStripe } from "@/lib/stripe";

// Every event that can change who has Pro. Each one only triggers a re-read of the customer.
const SYNC_EVENTS: ReadonlySet<Stripe.Event.Type> = new Set([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

function customerIdOf(event: Stripe.Event): string | null {
  const object = event.data.object;
  if (!("customer" in object) || !object.customer) return null;
  return typeof object.customer === "string" ? object.customer : object.customer.id;
}

// Stripe calls this, not a browser: no session, authenticated by the signature over the raw body.
export async function POST(request: Request) {
  // Read before any try, like every route handler here
  const signature = request.headers.get("stripe-signature");
  const body = await request.text();

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set");
    return errorResponse("Webhook not configured", 500);
  }
  if (!signature) return errorResponse("Missing signature", 400);

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return errorResponse("Invalid signature", 400);
  }

  const customerId = SYNC_EVENTS.has(event.type) ? customerIdOf(event) : null;
  if (!customerId) return NextResponse.json({ received: true });

  try {
    const result = await syncStripeCustomer(customerId);
    if (result === "no-user") console.warn("Stripe event for a customer no user holds", event.type, event.id);
    return NextResponse.json({ received: true });
  } catch (error) {
    // A 500 makes Stripe retry with backoff for up to 3 days
    console.error("Syncing a Stripe event failed", event.type, event.id, error);
    return errorResponse("Sync failed", 500);
  }
}
```

`request.text()` is the raw body that `constructEvent` needs; never parse it as JSON first.

### `src/components/settings/BillingCard.tsx` (server) and `BillingActions.tsx` (client)

`BillingCard` takes the billing user and usage counts from `SettingsContent` and renders one of:

| State | Shows |
| ----- | ----- |
| Free | "Free plan", usage ("12 of 50 items", "2 of 3 collections"), Upgrade monthly ($8 / month) and Upgrade yearly ($72 / year, "save 25%") from `PRO_PRICES` |
| Pro, renewing | "Pro, monthly" (from `periodForPrice`), "Renews on Jan 18, 2027", Manage billing |
| Pro, canceled in the portal | "Pro until Jan 18, 2027", "Your subscription won't renew.", Manage billing |
| Pro, `past_due` | Needs the stored status (see [Open decisions](#11-open-decisions)); without it, it reads as renewing |
| Demo account | No card; the existing demo note covers it |

Notices from `?checkout=`: `success` → "Payment received. Pro turns on within a few seconds; reload if it hasn't."; `canceled` → "Checkout canceled. You weren't charged." Read `searchParams` inside the `<Suspense>` boundary, passing the promise down, as `/items/[type]` does (`context/lessons.md`, "Awaiting `params` in a dynamic page breaks instant navigation").

`BillingActions` holds the buttons: one `<form action>` per button bound to `startCheckout.bind(null, "monthly")`, `startCheckout.bind(null, "yearly")` or `openBillingPortal`, with `useActionState` to show the returned error under the buttons and a pending spinner. A successful call never returns (it redirects).

### `src/lib/plan-usage.ts` and `src/components/billing/PlanProvider.tsx`

For UI hints in client components (the new item and new collection dialogs, `ItemTypePicker`), follow `loadCollectionOptions`:

```ts
export interface PlanUsage {
  hasProAccess: boolean;
  items: number;
  collections: number;
}

// AppShell sends this to the client as a promise. Never redirects or rejects; null on errors,
// which the dialogs treat as "no hint" (the server still enforces the limits).
export async function loadPlanUsage(): Promise<PlanUsage | null> { /* getSession, getItemStats, getCollectionStats, user.isPro */ }
```

`AppShell` starts it without `await` and `PlanProvider` shares it; `router.refresh()` after a create starts a fresh one, so the counts stay current. Hints only: the transaction is the real check.

### Tests

| File | Covers |
| ---- | ------ |
| `src/lib/plan.test.ts` | `isProStatus` for every status, `hasProAccess` with gating on and off, `PlanLimitError` messages |
| `src/lib/billing.test.ts` | `pickCurrentSubscription` (Pro wins over newer canceled, empty list), `billingStateFrom` (item period end, `cancel_at`, null), `syncStripeCustomer` writes by customer id and answers `no-user`, `ensureStripeCustomer` (existing id, new customer with idempotency key), `cancelActiveSubscriptions` |
| `src/lib/billing-prices.test.ts` | `priceIdFor` per period and when unset, `periodForPrice` |
| `src/lib/db/plan.test.ts` | Pro skips counts; gating off skips; at 49 passes, at 50 throws; file type throws for Free; collections at 2 and 3 |
| `src/actions/billing.test.ts` | signed out, invalid period, rate limited, demo, already Pro, Stripe error, redirect URL; portal without a customer |
| `src/app/api/webhooks/stripe/route.test.ts` | missing secret 500, missing or bad signature 400, ignored event 200 with no sync, synced 200, `no-user` 200, sync error 500 |

Mock `@/lib/stripe` (`getStripe` returning an object of `vi.fn()`s) and `@/lib/prisma` with `vi.mock`, as the other tests do. No test calls Stripe. List the new files in `docs/test-files.md`.

---

## 6. Files to modify

| File | Change |
| ---- | ------ |
| `package.json` | `npm install stripe@<exact>`; pin exact like the other runtime packages. `stripe@23.4.0` was published 2026-12-17, so check `npm view stripe time` and pick a version at least two weeks old if the project prefers that. Peer `@types/node >=20` matches the project |
| `prisma/schema.prisma` | Add `stripeCancelAt DateTime?` under the billing block (see [Migration](#migration)) |
| `src/types/next-auth.d.ts` | `Session.user` gains `isPro: boolean`; add `declare module "next-auth/jwt" { interface JWT { isPro?: boolean } }` |
| `src/lib/session-user.ts` | The cached lookup selects `{ isPro: true }` and the function returns `{ ...token, isPro: user.isPro }` (rename `keepTokenIfUserExists` to `refreshTokenUser`; same fail-open behavior). Still one query per render |
| `src/auth.ts` | `jwt` calls the renamed function; keep the sign-in shortcut, since the next request fills `isPro` |
| `src/auth.config.ts` | `session` callback adds `isPro: token.isPro === true` to `session.user` (edge-safe: no import) |
| `src/lib/session-user.test.ts` | Assert `isPro` is copied, and missing user still returns null |
| `src/lib/db/users.ts` | Add `getBillingUser(userId)`: `email`, `isPro`, `stripeCustomerId`, `stripePriceId`, `stripeCurrentPeriodEnd`, `stripeCancelAt`, plus `isDemo` |
| `src/lib/db/items.ts` | `createItem`: call `assertCanCreateItem(tx, userId, input.type)` first in the transaction and pass `{ isolationLevel: "Serializable" }` |
| `src/lib/db/collections.ts` | `createCollection` becomes `prisma.$transaction(async (tx) => { await assertCanCreateCollection(tx, userId); return tx.collection.create(...) }, { isolationLevel: "Serializable" })`; P2002 still bubbles up for duplicate names |
| `src/actions/items.ts` | Catch `PlanLimitError` in `createItem` and answer `failure(error.message)` plus `upgradeRequired: true` (optional field on `UpdateItemState`). In `updateItem`, when a replacement `fileKey` is sent, call `assertProAccess(userId)` first |
| `src/actions/collections.ts` | Catch `PlanLimitError` in `createCollection` the same way |
| `src/app/api/upload/route.ts` | After the rate limit, `assertProAccess(userId)`; on `PlanLimitError` answer `errorResponse(error.message, 403)` |
| `src/lib/account.ts` | `deleteUserAccount`: select `stripeCustomerId`; before the transaction, `await cancelActiveSubscriptions(customerId)`; on a Stripe error return a new result `"billing-failed"` and delete nothing |
| `src/actions/profile.ts` | Map `"billing-failed"` to "Couldn't cancel your subscription, so your account wasn't deleted. Try again, or cancel it in Manage billing first." |
| `src/lib/rate-limit.ts` | `billing: { attempts: 10, window: "15 m" }` with a comment (Checkout and portal sessions, by user) |
| `src/lib/flags.ts` | `isFeatureGatingEnabled()` (above) |
| `src/lib/constants/home.ts` | Free features from `FREE_LIMITS`; drop `FREE_ITEMS`, `FREE_COLLECTIONS` and the "Move to limits.ts" comment |
| `src/components/settings/SettingsContent.tsx` | Load `getBillingUser` in the existing `Promise.all`; render `BillingCard` after Editor preferences for non-demo users |
| `src/components/layout/AppShell.tsx` | Start `loadPlanUsage()` and wrap children in `PlanProvider` |
| `src/components/items/NewItemDialog.tsx`, `src/components/collections/NewCollectionDialog.tsx` | On `upgradeRequired`, `toast.error(message, { action: { label: "Upgrade", onClick: () => router.push("/settings#billing") } })`; show usage from `PlanProvider` |
| `src/components/items/ItemTypePicker.tsx` | `PRO` tag on `file` and `image` for users without Pro access; `NewItemDialog` shows an upgrade note instead of `FileUpload` for them |
| `src/components/home/Pricing.tsx` | Optional: "Go Pro" goes to `/settings#billing` for signed-in visitors (the nav already reads the session for "Open dashboard"); update the comment |
| `prisma/seed.ts` / `prisma/seed-data.ts` | Depends on the demo decision below |
| `.env.example` | Replace the uncommitted block (see [Environment variables](#environment-variables)) |
| `context/project-overview.md` | Env list: drop `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`; roadmap steps 15 and 16 when shipped |
| `docs/test-files.md` | List the new test files |

### Migration

One column, so the Billing card can tell "Renews on" from "Pro until":

```prisma
  stripeCurrentPeriodEnd DateTime?
  // Set when the subscription is scheduled to end (canceled in the portal); null while it renews
  stripeCancelAt         DateTime?
```

```bash
npx prisma migrate dev --name add_stripe_cancel_at
```

Restart `npm run dev` afterwards (`context/lessons.md`, "A running dev server doesn't see a new Prisma column"). Production needs `npx prisma migrate deploy` against the production direct URL before the deploy that reads the column; per `CLAUDE.md`, the user runs that.

### Environment variables

```bash
# Stripe (Pro subscriptions). Test-mode keys locally, live keys in Production.
# Hosted Checkout and Customer Portal only, so no publishable key is needed.
# Secret key: Developers > API keys. Restricted keys work if they can write Customers,
# Checkout Sessions, Customer Portal sessions and Subscriptions.
STRIPE_SECRET_KEY=""
# Webhook signing secret: from `stripe listen` locally, from the endpoint's page in production
STRIPE_WEBHOOK_SECRET=""
# Recurring prices of the "DevStash Pro" product ($8 monthly, $72 yearly)
STRIPE_PRICE_ID_MONTHLY=""
STRIPE_PRICE_ID_YEARLY=""

# Free-tier limits and Pro-only features. Only "false" turns them off (unset or anything else: on).
# Keep "false" in the local .env while building; set nothing in production.
FEATURE_GATING_ENABLED=""
```

---

## 7. Stripe Dashboard setup

Do this in **test mode** first, then repeat in live mode before launch. Live mode needs the account activated (business details, bank account).

1. **Product and prices.** Product catalog > Add product: name "DevStash Pro". Add two recurring prices: $8.00 USD monthly and $72.00 USD yearly. Copy each `price_...` id into `STRIPE_PRICE_ID_MONTHLY` and `STRIPE_PRICE_ID_YEARLY`.
2. **API key.** Developers > API keys: copy the secret key (`sk_test_...`) into `STRIPE_SECRET_KEY`, or create a restricted key with the permissions listed in `.env.example`.
3. **Customer Portal.** Settings > Billing > Customer portal:
   - Allow updating payment methods and viewing invoice history.
   - Allow switching plans, with "DevStash Pro" and both prices listed, so monthly and yearly can be swapped.
   - Allow cancellation **at the end of the billing period** (not immediately), so users keep what they paid for.
   - Set the default return URL to `https://<production domain>/settings#billing` (each session also passes its own).
4. **Checkout.** Settings > Checkout: turn on the option that limits each customer to one subscription, if the account shows it; it sends a customer who already subscribes to the portal instead of a second checkout. Verify the option's name in the Dashboard; the app's `user.isPro` check does not cover a payment the webhook hasn't confirmed yet.
5. **Failed payments.** Settings > Billing > Subscriptions and emails: turn on Smart Retries and choose what happens after the last retry ("cancel the subscription" is the simplest: it sends `customer.subscription.deleted`). Turn on Stripe's emails for failed payments and expiring cards, since the app sends none.
6. **Webhook endpoint (production).** Developers > Webhooks > Add endpoint:
   - URL: `https://devstash-gamma-ashy.vercel.app/api/webhooks/stripe` (or the custom domain).
   - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`.
   - Copy the signing secret (`whsec_...`) into Vercel as `STRIPE_WEBHOOK_SECRET`. Test mode and live mode have separate endpoints and secrets.
7. **Branding.** Settings > Branding: logo, accent color and the public business name, so Checkout and the portal look like DevStash.
8. **Vercel.** Add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY` (Production scope) before the deploy that reads them. Do not set `FEATURE_GATING_ENABLED` there. Confirm `NEXT_PUBLIC_APP_URL` is the production URL, since Checkout's return URLs come from it.

---

## 8. Testing checklist

### Unit (Vitest, `npm test`)

- [ ] All files in the Tests table above, written first and failing before the code exists
- [ ] Changed tests: `session-user.test.ts`, the `createItem` / `createCollection` query and action tests (limit, Pro, gating off, `Serializable` option passed), `upload/route.test.ts` (403 for Free), `account.test.ts` (cancels first; `billing-failed` deletes nothing)
- [ ] Removing `userId` or `isPro` from a check makes its test fail
- [ ] Coverage of `src/lib/`, `src/actions/` and `src/app/api/` stays at 80% or more; new files near 100%
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build` (development `DATABASE_URL`) clean; the build passes without any `STRIPE_*` variable set

### Local end to end (test mode, Stripe CLI)

The Stripe CLI is not installed on this machine (`stripe: command not found`). Install it (`scoop install stripe` or `winget install Stripe.StripeCLI`), then `stripe login`.

- [ ] `stripe listen --forward-to localhost:3000/api/webhooks/stripe`; put the printed `whsec_...` in `.env` as `STRIPE_WEBHOOK_SECRET` and restart `npm run dev`
- [ ] With `FEATURE_GATING_ENABLED="true"` temporarily: a Free test account gets the limit error and Upgrade toast on its 51st item and 4th collection, and the 403 / upgrade note for files and images
- [ ] Upgrade monthly with card `4242 4242 4242 4242`: Checkout opens, payment succeeds, `/settings?checkout=success` shows the notice, `stripe listen` shows 2xx for each event, a reload shows "Pro, monthly" and the renewal date, and the limits are gone
- [ ] Card `4000 0025 0000 3155` (3D Secure) completes after the challenge
- [ ] Card `4000 0000 0000 9995` (declined) stays on Checkout; the user stays Free
- [ ] Checkout canceled with the back link: "Checkout canceled" notice, still Free, no subscription in the Dashboard
- [ ] Manage billing: switch to yearly → card shows "Pro, yearly"; cancel → "Pro until <date>"; renew again in the portal → "Renews on"
- [ ] A Stripe **test clock** advanced past the period end: canceled subscription ends, user is Free again, content over the limit still readable, editable and deletable, creates blocked
- [ ] Test clock renewal with card `4000 0000 0000 0341` (charge fails): status `past_due`, user keeps Pro per the decision; after the last retry, Free
- [ ] Resend one event from the Dashboard (or `stripe events resend <id>`): same row, no error
- [ ] `stripe trigger customer.subscription.updated` (a customer no user holds): 200 and the "no user holds" warning
- [ ] A request with a wrong signature (`curl -X POST localhost:3000/api/webhooks/stripe -d '{}' -H 'stripe-signature: t=1,v1=bad'`): 400
- [ ] Delete account as a Pro test user: subscription shows canceled in the Dashboard, the account is gone, the later `customer.subscription.deleted` event answers 200
- [ ] Demo account: no Billing card, `startCheckout` refused
- [ ] Upgrade clicked twice quickly: one customer in the Dashboard
- [ ] Browser: Billing card at 390 px (iframe) with no horizontal overflow; buttons reachable by keyboard; no console errors

### Production (after the deploy, live mode)

- [ ] `npx prisma migrate deploy` ran against production first (user runs it)
- [ ] Dashboard > Webhooks shows the endpoint healthy after a real or test event
- [ ] One real subscription with a real card, then canceled and refunded from the Dashboard

---

## 9. Implementation order

Each step is a branch with its own tests, following the workflow in `context/ai-interaction.md`.

1. **Plan rules and the flag** (no Stripe): `FREE_LIMITS`, `src/lib/plan.ts`, `isFeatureGatingEnabled`, `src/lib/db/plan.ts`; wire the checks into `createItem`, `createCollection`, `updateItem` and `POST /api/upload`; `PlanLimitError` handling in the actions; `FEATURE_GATING_ENABLED="false"` in the local `.env`. Users can't buy Pro yet, but nothing changes for them while gating is off. Decide the demo account first.
2. **Session `isPro`**: `next-auth.d.ts`, `session-user.ts`, `auth.ts`, `auth.config.ts`. Small and independent; verify the session still clears for a deleted user.
3. **Stripe foundation**: install `stripe`, `src/lib/stripe.ts`, `billing-prices.ts`, `billing.ts`, the migration for `stripeCancelAt`, `.env.example`, Dashboard steps 1 to 3 in test mode.
4. **Webhook route**: `/api/webhooks/stripe` with its tests; check it with `stripe listen` and `stripe trigger` before any UI exists.
5. **Checkout and portal**: `src/actions/billing.ts`, `getBillingUser`, `BillingCard`, `BillingActions`, the `billing` rate limit; run the local end-to-end checklist.
6. **UI hints**: `loadPlanUsage`, `PlanProvider`, usage and upgrade toasts in the dialogs, `PRO` tags in `ItemTypePicker`, the homepage "Go Pro" link.
7. **Account deletion**: `cancelActiveSubscriptions` in `deleteUserAccount` and the `billing-failed` message.
8. **Launch**: live-mode Dashboard setup, Vercel variables, production migration (user), production webhook endpoint, then remove `FEATURE_GATING_ENABLED` from every non-development environment (roadmap step 21).

Step 7 must ship before or with step 5 reaching production: otherwise a Pro user who deletes their account keeps being charged.

---

## 10. Risks and edge cases

| Risk | Handling |
| ---- | -------- |
| Webhook arrives before the redirect lands | The success notice says Pro turns on in a few seconds; a reload picks it up. Never set `isPro` from the redirect |
| Duplicate or out-of-order events | Every event re-reads Stripe and overwrites the row, so order doesn't matter |
| Webhook endpoint down | Stripe retries for 3 days; the sync on the next event catches up. A Dashboard "resend" fixes a stuck user |
| Two subscriptions for one customer | Dashboard one-subscription setting, the `isPro` check in `startCheckout`, and `pickCurrentSubscription` preferring the paying one. Refund the extra one from the Dashboard if it happens |
| Two parallel checkouts creating two customers | Idempotency key on `customers.create`, `updateMany` that only fills an empty column |
| Deleted account still charged | `cancelActiveSubscriptions` before the delete; a Stripe failure keeps the account |
| Limit race | `Serializable` create transactions |
| Build without Stripe variables | Lazy `getStripe()` and `priceIdFor()` |
| Free users reusing an upload key from their Pro days | `updateItem` and `createItem` check Pro access, not only the upload route |
| `stripeSubscriptionId @unique` | Each subscription id belongs to one customer, so one user; the sync never writes one id to two users |

---

## 11. Open decisions

| # | Decision | Recommendation |
| - | -------- | -------------- |
| 1 | Does `past_due` keep Pro? | Yes, until Stripe's retries end and the status becomes `unpaid` or `canceled`. Showing "Payment failed, update your card" on the Billing card needs one more column (`stripeSubscriptionStatus String?`); add it in the same migration if wanted |
| 2 | The shared demo account under gating | Seed it with `isPro: true`: it already has 8 collections (over 3), and the demo should show the whole product. `startCheckout` refuses it either way |
| 3 | Account deletion and the Stripe customer | Cancel subscriptions immediately and keep the customer, so invoices stay for bookkeeping. Deleting the customer too (`customers.del`) removes the email from Stripe but loses that history |
| 4 | Refund on account deletion | None by default (cancellation is immediate with no proration); refunds by hand from the Dashboard |
| 5 | Sync on the success page | Not done, per Security rule 5. Calling `syncStripeCustomer` from `/settings?checkout=success` would remove the "reload" step without trusting the redirect (it reads Stripe by the stored customer id), but needs that rule reworded first |
| 6 | Trials, coupons, tax | None in this plan. `allow_promotion_codes: true` and Stripe Tax (`automatic_tax`) can be added to the Checkout session later without schema changes |
| 7 | `stripe` package version | Pin exact; prefer a release at least two weeks old over `23.4.0` (published 2026-12-17) |
