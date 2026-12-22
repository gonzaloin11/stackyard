# Stripe: production setup

How DevStash's Stripe accounts are laid out, which one production uses, and how to tell them apart in the Dashboard. Set up on 2026-12-21.

No secret values are stored in this file. It lists only IDs, which are safe to share.

## Two accounts, one per environment

Both accounts belong to the organization **Gon-Norde**, under the same login. Both are sandbox-only: Stripe doesn't support live accounts in Argentina, so neither has a live side or the classic "Test mode". Each account opens straight into its own sandbox.

| | Local (development) | Production |
|---|---|---|
| Position in the account switcher | first **GI** | second **GI** |
| Sandbox name (top of the switcher) | Entorno de prueba de GI | **Prod** |
| Account ID | `acct_1UnwUH0ahhqh2SJG` | `acct_1Up7Ke23lvQFB8Dz` |
| Sandbox ID (in Dashboard URLs) | `acct_1UnwUH0ahhqh2SJG` | `acct_1Up7L01oj6HSvkYH` |
| Secret key ends with | `Gqdq` | `5f8i` |
| Used by | local `.env` | Vercel, Production scope |
| Webhooks arrive through | `stripe listen` (Stripe CLI) | the Dashboard endpoint below |

**Which one am I on?** Production is the one whose switcher header reads **Prod**, and whose URL contains `acct_1Up7L01oj6HSvkYH`. Both outer accounts are named "GI"; Stripe won't let us rename them, because their settings pages redirect into the sandbox.

## Why production needs its own account

When a webhook arrives for a Stripe customer that the receiving database has no user for, `POST /api/webhooks/stripe` cancels that customer's live subscriptions (the `no-user` path in `src/app/api/webhooks/stripe/route.ts`). The route assumes one Stripe environment serves one database.

If local and production shared one sandbox, an upgrade done locally would reach the production endpoint too. Production has no such user, so it would cancel the local subscription within seconds; `stripe listen` would do the same to production upgrades. Keep the two apart: never put the local key in Vercel, or the Prod key in the local `.env`.

## Production resources (Prod sandbox)

| What | ID | Details |
|---|---|---|
| Product | `prod_Vqp96sqCEDtllz` | "Stackyard Pro" |
| Monthly price | `price_1Up7V71oj6HSvkYHu9iWZXMe` | $8.00 USD per month |
| Yearly price | `price_1Up7V71oj6HSvkYHz01utH2y` | $72.00 USD per year |
| Webhook endpoint | `we_1Up7VM1oj6HSvkYHFkSEHa9L` | `https://devstash-gamma-ashy.vercel.app/api/webhooks/stripe` |
| Customer portal config | `bpc_1Up7Vo1oj6HSvkYHlOIPp9BU` | the default configuration |

The webhook endpoint sends 6 events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused` and `customer.subscription.resumed`. They must match `SYNCED_EVENTS` in `src/app/api/webhooks/stripe/route.ts`; if that list changes, update the endpoint too (Developers → Webhooks in the Prod sandbox).

The customer portal (Settings → Billing → Customer portal) allows:

- **Payment methods and invoices:** customers can update their card and see their invoices.
- **Cancel:** takes effect at the end of the billing period.
- **Switch plans:** between the monthly and yearly price, with prorations. Quantity changes are off.
- **Pause:** off. The app treats a paused subscription as Free, so pausing would silently end Pro.

If you add a price, add it to the portal's plan-switching list as well, or customers can't switch to it.

## Environment variables in Vercel (Production)

| Variable | Value | Where to find it |
|---|---|---|
| `STRIPE_SECRET_KEY` | the Prod sandbox secret key (ends `5f8i`) | Prod sandbox → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | the endpoint's signing secret (`whsec_...`) | Prod sandbox → Developers → Webhooks → the endpoint → Signing secret |
| `STRIPE_PRICE_ID_MONTHLY` | `price_1Up7V71oj6HSvkYHu9iWZXMe` | this file |
| `STRIPE_PRICE_ID_YEARLY` | `price_1Up7V71oj6HSvkYHz01utH2y` | this file |
| `NEXT_PUBLIC_APP_URL` | `https://devstash-gamma-ashy.vercel.app` | Checkout and portal return links are built from it |
| `FEATURE_GATING_ENABLED` | `"false"` until launch | `"true"` enforces the Free limits and shows upgrade prompts |

Vercel applies changed variables only to new deploys, so redeploy after any change.

**Status on 2026-12-21:** live. The four `STRIPE_*` variables and `NEXT_PUBLIC_APP_URL` are set in Vercel Production, and deployment `dpl_DYApDdk3Henp7Jy599kZUtayAUdx` was built with them. A test-card upgrade on production reached Stripe Checkout. `FEATURE_GATING_ENABLED` and `EMAIL_VERIFICATION_ENABLED` are deliberately unset, so both are on. While setting it up, the secret key and webhook secret were saved to `.playwright-mcp/stripe-prod-sk.txt` and `.playwright-mcp/stripe-prod-whsec.txt` (gitignored); delete both files when you no longer need them.

## Real cards don't work here

The Prod sandbox only accepts test cards. A real card is declined at Checkout with a test-mode error, nothing is charged, and the user stays on Free. Taking real money needs either a merchant of record such as Polar, which pays out to Argentina, or a live Stripe account under a US LLC. See `docs/stripe-Argentina/Stripe setup for Argentine developers.md`. Switching to a live Stripe account needs no code change: create the same product, prices, webhook and portal in live mode and swap the Vercel variables.

## Testing on production

1. Sign up with a throwaway account. The demo account can't upgrade.
2. Settings → Billing → Upgrade, and pay with card `4242 4242 4242 4242`, any future date and any CVC.
3. In the Prod sandbox, open Developers → Webhooks → the endpoint. Every delivery should show `200`.
4. Back in the app, the Billing card should show Pro. If it stays on Free, the webhook didn't land: check `STRIPE_WEBHOOK_SECRET` and the Vercel function logs.
