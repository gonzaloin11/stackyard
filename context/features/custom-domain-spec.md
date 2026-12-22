# Custom Domain for Stackyard

## Overview

Move production from `devstash-gamma-ashy.vercel.app` to a custom domain bought on Namecheap, so the public URL matches the Stackyard name. Four services know the production URL and must move with it: `NEXT_PUBLIC_APP_URL` in Vercel, the Prod Stripe webhook endpoint, the R2 bucket CORS policy and the GitHub OAuth app callback. The app code reads the URL only through `getAppUrl()` (`src/lib/app-url.ts`), so no source change is expected; this is configuration plus docs.

The domain is `stackyard.tools`, bought on Namecheap ($8.48 the first year, $42.48 a year after). Decide at start: the apex (`stackyard.tools`) or `www.stackyard.tools` as the canonical host. The steps assume the apex.

## Requirements

### 1. Domain and DNS (user, Namecheap)

- The user buys `stackyard.tools` on Namecheap.
- Vercel → project `devstash` → Settings → Domains: add `stackyard.tools` and `www.stackyard.tools`, with `www` redirecting (308) to the apex.
- In Namecheap → Domain List → Manage → Advanced DNS, add the records Vercel shows (usually an `A` record `@` to Vercel's IP and a `CNAME` `www` to Vercel's target). Copy them from Vercel, not from memory. Alternative: point the domain's nameservers at Vercel.
- Done when Vercel shows both domains as "Valid Configuration" and `https://stackyard.tools` serves the app with a valid certificate.

### 2. Production URL in Vercel

- Set `NEXT_PUBLIC_APP_URL=https://stackyard.tools` in Vercel Production (no trailing slash).
- Redeploy **without the build cache**: `NEXT_PUBLIC_` values are inlined at build (see the `NEXT_PUBLIC_APP_URL` lesson in `context/lessons.md`).
- It feeds the Checkout success and cancel URLs, the billing portal return URL, and the verify-email and reset-password links.

### 3. Prod Stripe webhook

- Prod sandbox (`acct_1Up7L01oj6HSvkYH`, switcher header **Prod**) → Developers → Webhooks → `we_1Up7VM1oj6HSvkYHFkSEHa9L`: change the URL to `https://stackyard.tools/api/webhooks/stripe`.
- Keep the 6 events (`SYNCED_EVENTS` in `src/app/api/webhooks/stripe/route.ts`). Editing the URL keeps the signing secret, so `STRIPE_WEBHOOK_SECRET` stays; confirm it did not change.
- Never touch the local sandbox (`acct_1UnwUH0ahhqh2SJG`).

### 4. R2 CORS policy

- R2 → bucket → Settings → CORS Policy: add `https://stackyard.tools` to `AllowedOrigins` (and `https://www.stackyard.tools` only if `www` serves pages instead of redirecting). Keep `http://localhost:3000`.
- Remove `https://devstash-gamma-ashy.vercel.app` only after the old host redirects to the new one (step 6).

### 5. GitHub OAuth app

- GitHub → Settings → Developer settings → OAuth Apps → the production app: Homepage URL `https://stackyard.tools`, Authorization callback URL `https://stackyard.tools/api/auth/callback/github`.
- A GitHub OAuth app has one callback URL, so sign-in through the old host stops working from this moment; step 6 sends that host to the new one.

### 6. Old host

- Vercel → Domains: make `devstash-gamma-ashy.vercel.app` redirect to `https://stackyard.tools`, if Vercel allows it for the `.vercel.app` domain. If not, leave it serving and note that GitHub sign-in only works on `stackyard.tools`.

### 7. Docs

- `docs/stripe/prod.md`: the webhook URL (line 36) and the `NEXT_PUBLIC_APP_URL` value (line 58).
- `context/project-overview.md` if it names the production URL.
- History records stay as they are.

## Order

Do the steps in this order so production never points at a host that doesn't answer: 1 (DNS valid) → 2 (variable and redeploy) → 3, 4, 5 together → 6 → 7. Until step 2's deploy is live, the old host keeps working.

## Verification (on production, test cards only)

- `https://stackyard.tools` loads with a valid certificate; `www` and, if set, the old host redirect to it.
- GitHub sign-in on `stackyard.tools` returns to `/dashboard`.
- A file upload on `stackyard.tools` succeeds (R2 CORS); the browser console shows no CORS error.
- Upgrade on `stackyard.tools` opens Checkout; a canceled Checkout returns to `https://stackyard.tools/upgrade?checkout=canceled`.
- A test-card Checkout makes the Prod webhook deliver with `200` and the account turns Pro; cancel it afterwards in Manage billing.
- A forgot-password email (or a verify email) links to `https://stackyard.tools/...`.

## Out of scope / later

- **Email sending domain:** owning `stackyard.tools` makes it possible to verify it in Resend and set `EMAIL_FROM` to `Stackyard <noreply@stackyard.tools>`, which would let emails reach any inbox and email verification be turned on in production. It needs extra DNS records (SPF, DKIM, and optionally DMARC). Decide at start whether to include it.
- Renaming the Vercel project from `devstash` (cosmetic; the domain is what people see).
- Code changes: none expected. If any appear, they follow the usual test and build rules.
