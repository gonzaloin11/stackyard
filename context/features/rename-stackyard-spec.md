# Rename DevStash to Stackyard

## Overview

Rename the product from "DevStash" to "Stackyard" for the portfolio. Stackyard keeps the meaning: a farmyard where hay stacks are gathered and stored, plus a developer's "stack". The change is minimal and covers only what people see: the logo, page titles, homepage copy and emails. Internal ids that people never see keep `devstash`, because renaming them resets state or removes guards and gives no visible gain.

Sources: a ui-reviewer audit (visible text, checked in Playwright against `localhost:3000`) and a code-scanner audit (non-visual dependencies). Both ran on 2026-12-22 against `main` at `b13c12a`.

## Requirements

### 1. Visible brand (rename)

Replace the word `DevStash` with `Stackyard` in these places:

| File | What people see |
| --- | --- |
| `src/components/home/Logo.tsx:18` (text), `:9` (comment) | Wordmark in the homepage nav, all auth pages and the app top bar (`TopBar` passes `href="/dashboard"`) |
| `src/app/layout.tsx:17`, `src/app/page.tsx:11` | `title: "DevStash"` (root default and `/`) |
| 13 page titles `"<Page> · DevStash"` | `(auth)`: `sign-in`, `register`, `forgot-password`, `reset-password`, `verify-email`. `(app)`: `dashboard`, `profile`, `settings`, `upgrade`, `favorites`, `collections`, `collections/[id]`, `items/[type]` (template literal) |
| `src/components/home/Hero.tsx:29` | Hero paragraph (the sentence continues on line 30; swap only the word) |
| `src/components/home/DashboardPreview.tsx:11` (`label="...with DevStash"`), `:7` (comment) | Hero right panel caption |
| `src/components/home/HeroPanel.tsx:11` | Comment only |
| `src/components/home/AiSection.tsx:23` | AI section copy |
| `src/components/home/HomeFooter.tsx:37` | `© <year> DevStash. All rights reserved.` |
| `src/lib/email.ts:5` | `DEFAULT_FROM` display name (the `onboarding@resend.dev` address stays) |
| `src/lib/email.ts:36-38`, `:47-49` | Verify and reset email subjects and bodies |

Tests coupled to these strings:

- `src/lib/email.test.ts:37`: `from`.
- `src/lib/email.test.ts:85`: reset subject.
- `src/lib/email.test.ts:43,48` is a self-contained `EMAIL_FROM` fixture. Renaming it is optional.

Done when:
- `grep -rn "DevStash" src` finds only the test fixtures listed under "Keep" below.
- Every page title and the visible text read "Stackyard".

### 2. Keep as internal ids (do not rename)

| Id | Where | Why it stays |
| --- | --- | --- |
| `demo@devstash.io` | `src/lib/db/users.ts:9` (`DEMO_USER_EMAIL`), `prisma/seed-data.ts:27`, tests `account.test.ts:86,216`, `db/profile-queries.test.ts:49` | It is a login, not branding. The rows already exist on Neon development and production. If only the code changed, the existing demo row would lose its guards: anyone with the public password could change its password, delete it or start Checkout. A re-seed would also add a second demo user. Renaming it needs a manual `UPDATE users SET email = ...` on both branches, which the user runs. |
| `devstash:ratelimit` | `src/lib/rate-limit.ts:44`, test `rate-limit.test.ts:94` | Renaming resets every open rate-limit window once at deploy. The old keys expire on their own within about 2 h. |
| `devstash-customer-<id>` | `src/lib/billing.ts:88`, test `billing.test.ts:207` | A Stripe idempotency key. It only matters while `stripeCustomerId` is null. Renaming is harmless but invisible. |
| `devstash-<theme>` | `src/lib/editor-themes.ts:6`, test `editor-themes.test.ts:7-8` | A runtime-only Monaco theme id. User preferences store the short key (`vs-dark`), so renaming is safe but invisible. |
| Test fixtures | `auth.test.ts:83,88`, `billing.test.ts` (`devstash.test`), `app-url.test.ts`, `initials.test.ts`, `r2.test.ts` (bucket `"devstash"`), `items/[id]/file/route.test.ts:17` | Self-contained. They pass either way. |

### 3. Out of scope

- Docs and history: `context/current-feature.md` History, `context/lessons.md`, `context/features/*`, `context/research/*` and `docs/*` plans. These are dated records of the past.
- Living docs: `CLAUDE.md:1`, `context/project-overview.md`, `.claude/agents/*.md`, `.claude/skills/**`, `.env.example` comments. Rename them later only if wanted.
- `prototypes/homepage/` (static mockup, not served).
- Generic lowercase "stash" copy: "Search your stash...", "Loading your stash...", "Welcome back to your stash.", "Couldn't load your stash..." in `SearchTrigger`, `CommandPalette`, `SearchLoading`, `SearchResults`, `fetch-search-items.ts`, `api/search-items/route.ts` and the sign-in page, plus their tests.
  - These read as a generic noun, not the brand.
  - **Needs a decision at start:** keep "stash", or change it (for example "Search your stack...").

### 4. Outside the code (user's checklist, not part of this branch)

These were not changed. Each needs a decision, and the user makes it in the relevant dashboard.

- **Vercel project and domain** (`devstash-gamma-ashy.vercel.app`). Keeping it avoids all of the steps below. A domain change needs all four updates together, then a redeploy:
  - `NEXT_PUBLIC_APP_URL` in Vercel (inlined at build).
  - The Stripe Prod webhook endpoint `we_1Up7VM1oj6HSvkYHFkSEHa9L`.
  - The R2 bucket CORS `AllowedOrigins`.
  - The GitHub OAuth callback URL.
- **Stripe product "DevStash Pro"** in both sandboxes. It shows on Checkout and the portal. Rename it in the dashboard; the price ids stay the same, so no code change.
- **`EMAIL_FROM`** in `.env` and Vercel, if it overrides the default display name.
- **GitHub repo** `gonzaloin11/devstash`. GitHub redirects old URLs. Check that the Vercel Git link follows the rename.
- **Local folder** `C:\Users\Hcins\devstash`. Keep it: Claude's project memory and the Playwright MCP allowed roots are keyed on this path.
- **R2 bucket name.** Keep it: renaming means copying every object.
- **`src/app/favicon.ico`.** Open it to check whether its art shows "DS".

## Notes

- **Logo width:** "Stackyard" is 9 characters against 8, so the wordmark is slightly wider. The top bar column is `lg:w-60` (240 px), which leaves room. Check the homepage nav at 390 px.
- **Merge conflicts:** 3 auth pages (`sign-in`, `register`, `forgot-password`) also have uncommitted edits on `feature/component-refactors`. Expect small conflicts on their `metadata` lines when both branches merge. Finish or commit component-refactors first, then branch the rename from the updated `main`.
- **Verification:**
  - `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` (development `DATABASE_URL`, dev server stopped first).
  - In the browser: the tab title on `/`, `/sign-in` and `/dashboard`; the logo in the nav and top bar; the hero, AI section and footer copy; no horizontal overflow at 390 px.

### Work already done in this session (2026-12-22), before the spec was requested

- The two audits above ran and changed nothing.
- A git worktree was created at `C:\Users\Hcins\devstash-stackyard` on a new branch `feature/rename-stackyard` from `main` (`b13c12a`):
  - Its `node_modules` is a junction to `C:\Users\Hcins\devstash\node_modules`.
  - `src/generated` was copied in.
- In that worktree, `sed 's/DevStash/Stackyard/g'` ran on the 23 files in Requirement 1. That is 34 lines, including all of `email.test.ts`, but not `auth.test.ts`.
- **Nothing was tested, built or committed.** The test, type-check and lint run was stopped before it started.
- To resume, pick one:
  - Review the diff (`git -C C:/Users/Hcins/devstash-stackyard diff`) and continue from verification.
  - Discard it and start clean: `git worktree remove --force C:/Users/Hcins/devstash-stackyard` then `git branch -D feature/rename-stackyard`. Remove the junction first, so the main repo's `node_modules` is never touched: `cmd //c rmdir C:\Users\Hcins\devstash-stackyard\node_modules`.
