# Token Store

## Overview

One shared helper for issuing an emailed-link token with a cooldown. Today email verification and password reset each hold their own copy of the same security race guard. This is item 6 of the code-scanner split audit (2026-12-14); items 1–5 and 9 shipped as Refactor splits (2026-12-15).

The duplicated code:

- `issueResendVerificationToken(email)` in `src/lib/email-verification.ts:57-80`
- `issuePasswordResetToken(email)` in `src/lib/password-reset.ts:39-62`

Line for line, both:

1. generate a raw token (`generateToken()`);
2. in one interactive `prisma.$transaction(..., { isolationLevel: "Serializable" })`:
   - read the newest `verificationToken` row for the identifier (`findFirst`, `orderBy: { expires: "desc" }`, `select: { expires: true }`);
   - return `false` when it was created less than a cooldown ago, taking its creation time as `expires - TTL`;
   - `deleteMany` every row for the identifier, then `create` the new row with `hashToken(token)` and `expires = now + TTL`;
3. return the raw token, or `null` while the cooldown is running.

Only the inputs differ:

| Caller | Identifier | TTL | Cooldown |
| --- | --- | --- | --- |
| Email verification resend | `verify-email:<email>` | 24 h | 60 s |
| Password reset request | `reset-password:<email>` | 1 h | 60 s |

**Why now:** this is the "check, then insert" guard from the lessons file ("Moving work into `after()` opens a check-then-insert race"). If one copy changes (TTL math, isolation level, the order of delete and create), the other keeps the old behaviour, and nothing fails until a race happens in production.

## Requirements

- Add `issueTokenWithCooldown(identifier, { ttlMs, cooldownMs })` in a new `src/lib/token-store.ts`. It returns `Promise<string | null>`: the raw token, or `null` while the cooldown runs. It moves the transaction body above unchanged:
  - `Serializable` isolation;
  - the cooldown check, then `deleteMany`, then `create`, in that order;
  - only the SHA-256 hash is stored;
  - a transaction Postgres aborts still throws to the caller.
- `issueResendVerificationToken` and `issuePasswordResetToken` stay exported with the same signatures. Each becomes a one-line call with its own identifier and constants (`TOKEN_TTL_MS`, `RESEND_COOLDOWN_MS` / `REQUEST_COOLDOWN_MS` stay in their modules). Callers (`resendVerificationLink`, `sendPasswordResetLink`) don't change.
- Keep `src/lib/tokens.ts` free of Prisma: its tests cover crypto only, with no database mock.
- Out of scope:
  - `createVerificationToken` (registration's first link). It has no cooldown and uses an array transaction, by decision (Auth audit fixes, 2026-12-10).
  - The partly repeated lookup by hash, prefix check and single-use `deleteMany` in `verifyEmailToken` (`email-verification.ts:39-45`) and `findResetToken` / `resetPasswordWithToken` (`password-reset.ts:27-34, 93-94`). The two flows differ after the lookup (verify on the link vs. read-only check then reset on submit), so a shared helper would save little.

## Tests

- New `src/lib/token-store.test.ts`. Mock `@/lib/prisma` the way `email-verification.test.ts` does (the `$transaction` mock calls an interactive callback with the same mocked client). Cover:
  - it runs one transaction with `{ isolationLevel: "Serializable" }`;
  - with no earlier row, it deletes by identifier, then creates one row with the hashed token and `expires = now + ttlMs`, and returns a 43-character token whose hash matches the stored one;
  - it returns `null` and writes nothing while the newest row is younger than `cooldownMs`, using fake timers at the boundary (just inside and just outside the cooldown);
  - an aborted transaction rejects with the same error.
- `src/lib/email-verification.test.ts` and `src/lib/password-reset.test.ts` keep passing unchanged. They mock `@/lib/prisma` and `$transaction`, which the new module uses too.
- List the new test file in `docs/test-files.md`.

## Verification

Run a concurrency check against the development branch, following the lessons file ("A race test against Neon passes on the buggy code"):

- Use a scratchpad `.mts` script with `file:///` imports and an inline `DATABASE_URL`.
- Warm the `pg` pool with 8 parallel transactions before firing the calls.
- Fire 8 parallel calls for each of `issueResendVerificationToken` and `issuePasswordResetToken`, for a throwaway email.
- Expect exactly 1 row per identifier and 7 aborted or `null` calls. Run it on `main` first to confirm the check finds what it should, then on the branch.
- Delete the throwaway rows afterwards.

Also run `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` (development `DATABASE_URL`).

No UI changes, so there is nothing to check in the browser beyond one forgot-password submit, which should still answer the same way.

## Notes

- **No behaviour change.** The same queries in the same order, with the same isolation level and the same error flow. Only the location changes.
- **Name:** `token-store.ts`, not `tokens.ts`: it owns the `VerificationToken` table writes, while `tokens.ts` stays pure crypto.
