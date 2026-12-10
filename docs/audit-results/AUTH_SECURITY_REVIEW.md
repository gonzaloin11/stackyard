# Auth Security Review

**Last audit:** 2026-12-10
**Auditor:** auth-auditor subagent (sonnet)
**Files read:** 62 · **Findings:** 0 critical, 0 high, 3 medium, 0 low · **Known and accepted:** 10

## Summary
Auth core is solid: bcryptjs cost 12, CSPRNG 256-bit tokens stored as SHA-256, single-use consume-before-update, purpose-scoped identifiers, trusted base URL, fail-closed verification flag, server-side `auth()` in every profile action, no hash leaves the server. No critical or high issues found. Three medium gaps remain: sign-in timing leaks which emails exist, the verification-resend cooldown is a check-then-insert race, and account deletion has no server-checked confirmation. Most important fix: add a dummy bcrypt compare in `authorizeCredentials`, together with the rate limiting the team already knows is missing.

## Medium

### Sign-in timing reveals whether an email has a password account
- **Where:** `src/lib/credentials.ts:25`
- **Area:** Sign-in & registration
- **Evidence:** `if (!user?.password) return null;` runs before `await bcrypt.compare(parsed.data.password, user.password);` (line 27). Unknown emails and OAuth-only accounts return after one DB lookup. Existing credentials accounts pay a bcrypt cost-12 compare (hundreds of ms). Messages are identical (`INVALID_CREDENTIALS`), but timing is not. Confirmed by reading the code; `bcryptjs` has no built-in constant-time dummy.
- **Attack or failure:** attacker submits emails to `/sign-in` (server action) or `/api/auth/callback/credentials` and measures latency. Slow response means a registered password account. Enumeration also feeds targeted guessing and email bombing. Register's 409 already leaks this (accepted), but this works even if that is fixed.
- **Fix:** always run a compare:
  ```ts
  const DUMMY_HASH = "$2b$12$..."; // precomputed bcrypt hash at cost 12
  const hash = user?.password ?? DUMMY_HASH;
  const isValid = await bcrypt.compare(parsed.data.password, hash);
  if (!user?.password || !isValid) return null;
  ```
- **Risk of fix:** low, no behaviour change except equalised timing.

### Verification resend cooldown is not safe under concurrent requests
- **Where:** `src/lib/email-verification.ts:77-84` (with `createVerificationToken` at line 23)
- **Area:** Email verification
- **Evidence:** `resendVerificationLink` does `prisma.verificationToken.findFirst(...)`, compares to `RESEND_COOLDOWN_MS`, then calls `sendVerificationLink`. The delete+create in `createVerificationToken` is a plain `$transaction([...])` (default isolation), not `Serializable`, and no constraint backs the cooldown. Compare `issuePasswordResetToken` (`src/lib/password-reset.ts:59`) which uses `Serializable`, and `context/lessons.md` (the "check-then-insert" lesson).
- **Attack or failure:** attacker fires N parallel POSTs of the resend form for a victim's unverified email. All read "no recent token" before any insert and each sends an email. Result: up to N emails to the victim and burned Resend quota, bypassing the 1/min cooldown. Only the last link stays valid.
- **Fix:** mirror the reset flow: do the cooldown read, delete and create in one `prisma.$transaction(async tx => ..., { isolationLevel: "Serializable" })`, return `null` on cooldown, send the email only when a token was issued. Catch and log the aborted-transaction error.
- **Risk of fix:** low, same pattern already in use and tested for reset.

### Account deletion needs no server-checked confirmation or re-authentication
- **Where:** `src/actions/profile.ts:62`, `src/lib/account.ts:34`
- **Area:** Profile
- **Evidence:** `export async function deleteAccount()` takes no input; it only uses `currentUserId()` then `deleteUserAccount(userId)`. The only confirmation is the client-side `AlertDialog` (`src/components/profile/DeleteAccountDialog.tsx:42`), which is not enforced by the server.
- **Attack or failure:** anyone holding a valid session (stolen JWT cookie, an XSS elsewhere, an unattended browser) can permanently delete the account and all its items without knowing the password. Compare change password, which requires the current password.
- **Fix:** require the current password for credentials accounts (reuse `bcrypt.compare` as in `changeUserPassword`), and for GitHub-only accounts require a typed confirmation such as the account email, validated with Zod on the server. Pass it as `FormData` to `deleteAccount`.
- **Risk of fix:** low, small form change plus tests.

## Known and accepted
- `prisma/seed-data.ts:29`: public demo password `12345678` becomes a live login wherever the seed runs, production included; `prisma/seed.ts` has no environment guard. Medium. Recorded in `current-feature.md` (Auth phase 2, "Not addressed by decision") and `context/lessons.md`.
- `src/lib/validations/auth.ts:13`: bcrypt 72-byte limit counted in characters (`.max(72)`); `bcryptjs` truncates silently (`truncates()` in `node_modules/bcryptjs/index.js:322`). Medium. Recorded in Auth phase 2.
- Whole app: no rate limiting on sign-in, register, forgot password, resend or change password (password guessing at bcrypt cost, email bombing through Resend). High by the rubric. Recorded in Auth phase 2, email verification and forgot password entries.
- `src/app/api/auth/register/route.ts:30`: 409 reveals registered emails. Medium. Recorded in Auth phase 3 and forgot password entries.
- `src/lib/password-reset.ts:98`, `src/lib/account.ts:26`: JWT sessions are not revoked after a password reset or change (no password-changed timestamp checked in a `jwt` callback). Medium. Recorded in the forgot password entry. Trade-off: JWT sessions are stateless, so old cookies stay valid until expiry.
- `src/lib/password-reset.ts:51`: anyone can request a new reset link every 60 s, cancelling the live one. Low. Recorded in the forgot password entry.
- `src/lib/email-verification.ts:70`: resend timing differs for existing accounts (email sent inline). Medium. Recorded in the email verification entry.
- `src/app/api/auth/register/route.ts:16`: no `Content-Type` check on register. Low. Recorded in Auth phase 2.
- `src/lib/auth-redirect.ts:5`: `safeCallbackUrl` does not reject control characters; safe while Auth.js's default `redirect` callback is used (checked: `src/auth.config.ts` sets no custom `redirect`). Low. Recorded in Auth phase 3.
- `src/lib/flags.ts:7`: with `EMAIL_VERIFICATION_ENABLED="false"` anyone can register any email unverified; local `.env` sets this. Recorded in the verification toggle entry (documented behaviour).

## Needs a human look
- `src/lib/db/users.ts:30` (`getCurrentUserId`): dashboard components (`StatsOverview`, `DashboardItems`, `SidebarCollections`, `RecentCollections`) call it and show the demo user's data to every signed-in account; `src/proxy.ts` is the only gate. Out of audit scope (dashboard data), and the data is public seed data today. It becomes a cross-user leak as soon as real items exist unless replaced by `session.user.id`. Not a finding now.
- `src/lib/auth-adapter.ts:10`: `user.email.toLowerCase()` would throw if GitHub returns no email. I did not verify what Auth.js's GitHub provider passes to `createUser` for accounts without a visible email. Availability only (sign-in error), not a security issue if it throws.
- Production state: whether the production DB still holds the seeded demo user and whether `EMAIL_VERIFICATION_ENABLED` is `"false"` in Vercel cannot be read from the repo.

## Passed checks
- **Passwords:** hashed with bcryptjs cost 12 (`src/lib/password.ts:4`, `prisma/seed-data.ts:33`); every write path uses it: register `src/app/api/auth/register/route.ts:33`, reset `src/lib/password-reset.ts:99`, change `src/lib/account.ts:27`, seed `prisma/seed.ts:54`.
- **Passwords:** verification uses `bcrypt.compare` (`src/lib/credentials.ts:27`, `src/lib/account.ts:23`), never `===`.
- **Passwords:** policy enforced server-side with Zod: register route `route.ts:21`, reset action `src/actions/auth.ts:128`, change action `src/actions/profile.ts:39`; min 8, max 72 (`src/lib/validations/auth.ts:10-13`).
- **Passwords:** no hash reaches a client. `authorizeCredentials` returns only id/email/name/image (`credentials.ts:32`); `getProfileUser` strips `password` and returns `hasPassword` (`src/lib/db/users.ts:25-26`); the `session` callback copies only `token.sub` (`src/auth.config.ts:20-23`); register selects `id,name,email` (`route.ts:34`).
- **Sign-in:** one generic message for unknown email, wrong password and OAuth-only (`credentials.ts:25-28`, `src/lib/auth-errors.ts:2`); `EmailNotVerified` thrown only after the compare passes (`credentials.ts:30`).
- **Sign-in:** email trimmed and lowercased by one schema used for register, sign-in and reset (`src/lib/validations/auth.ts:8`); OAuth path lowercased in `src/lib/auth-adapter.ts:10-11`; `allowDangerousEmailAccountLinking` is not set anywhere (grep).
- **Email verification:** token is `randomBytes(32)` (`src/lib/tokens.ts:8`), stored as SHA-256 hex (`tokens.ts:13`), shape-checked before DB (`tokens.ts:17`).
- **Email verification:** 24 h expiry set at creation (`email-verification.ts:30`) and checked at use (line 48); token deleted before `emailVerified` is set (lines 44-50), so replay fails; a new link replaces older ones (line 28).
- **Email verification:** purpose scoped by `verify-email:` prefix check (line 41); link base from `NEXT_PUBLIC_APP_URL`, never the Host header (`src/lib/app-url.ts:5-10`); `isEmailVerificationEnabled()` is on unless exactly `"false"` (`src/lib/flags.ts:7`).
- **Password reset:** same CSPRNG/hash tokens, 1 h TTL (`password-reset.ts:10`), `reset-password:` prefix check (line 33); GET page only reads (`checkPasswordResetToken`, line 82, called from `ResetPasswordPanel.tsx:34`); consumption on form POST with delete-first (line 93); `referrer: "no-referrer"` on the page (`reset-password/page.tsx:9`).
- **Password reset:** request answers identically and does the work in `after()` (`src/actions/auth.ts:114-121`); cooldown and one live token under `Serializable` (`password-reset.ts:43-60`); all other reset tokens deleted after reset (line 103) and after password change (`account.ts:29`); only accounts with a password get a link (`password-reset.ts:70`).
- **Profile:** every action calls `auth()` and uses `session.user.id` (`src/actions/profile.ts:30-33, 36, 63`); `ProfileContent.tsx:17-20` does the same; no user id comes from form data.
- **Profile:** change password verifies the current password server-side and rehashes (`account.ts:23-28`); demo account guarded on the server in both change and delete (`account.ts:19, 37`); delete removes tokens, items, then the user and signs out (`account.ts:39-53`, `profile.ts:75`).
- **Cross-cutting:** `callbackUrl` limited to same-origin paths, rejecting `//` and `/\` (`src/lib/auth-redirect.ts:5-7`), applied in `SignInPanel.tsx:23`, `actions/auth.ts:62,77`; `proxy.ts:11` builds the callback from the pathname only.
- **Cross-cutting:** action and route errors are generic strings; `error.message` is only logged (`actions/auth.ts:99,140`, `register/route.ts:51`, `verify-email/route.ts:22`). Action results follow `{ success, data, error }`.
- **Cross-cutting:** no secrets in tracked files; `.gitignore:34-35` ignores `.env*` except `.env.example`, which holds empty values. No `'use client'` file imports prisma, email, tokens or password modules (grep of `src/components`). Verify-email route is a GET that reads the query outside `try` and only redirects; register route validates body with Zod.

## Not checked (handled by NextAuth or Next.js)
- CSRF on Auth.js endpoints (`/api/auth/signin`, `signout`, `callback/*`): Auth.js double-submit token.
- CSRF on server actions (`src/actions/auth.ts`, `src/actions/profile.ts`): Next.js Origin/Host comparison.
- Session cookie flags, prefixes, chunking; JWT encryption (JWE) with `AUTH_SECRET`, expiry and rotation: Auth.js defaults, no cookie or `jwt` overrides in `src/auth.ts` / `src/auth.config.ts`.
- GitHub OAuth state, PKCE, nonce: Auth.js.
- Open redirect in the default `redirect` callback: Auth.js (no custom callback configured).
- Account linking by email: Auth.js refuses unless `allowDangerousEmailAccountLinking` is set (it is not).
