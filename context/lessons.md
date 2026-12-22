# Lessons

Errors, bugs and fixes hit while building DevStash. Each lesson is one real failure: the symptom as it showed up, the cause, the fix, and the rule that stops it happening again. Read the area you are about to work in before you start.

Add a lesson only when a session hit an error or bug and fixed it. Append it under its area (add a new area heading if none fits), newest last, in this format:

```markdown
### <Short name of the failure>

_YYYY-MM-DD_

- **Symptom:** <what showed up, with the shortest decisive error line quoted exactly>
- **Cause:** <the root cause>
- **Fix:** <what was done, with the commands or files>
- **Rule:** <what to do from now on>
```

---

## Deploy (Vercel)

### Vercel build fails at "Collecting page data" with `DATABASE_URL is not set`

_2026-12-08_

- **Symptom:** the first production deploy failed. The log shown in the Vercel UI was cut off at `> prisma generate`, which looked like the failing step. The real error came later: `Error: Failed to collect page data for /dashboard` caused by `Error: DATABASE_URL is not set` at `src/lib/prisma.ts:9`.
- **Cause:** the Vercel project had no environment variables. `.gitignore` excludes `.env*`, so no env file reaches Vercel. `next build` imports `src/lib/prisma.ts` while collecting page data for `/dashboard`, and it throws without `DATABASE_URL`.
- **Fix:** added `DATABASE_URL` (Neon production **pooled** URL, host contains `-pooler`) and `DIRECT_URL` (same URL without `-pooler`) in Vercel → Settings → Environment Variables, scoped to **Production** only, then redeployed.
- **Rule:** read a build log to its last line before diagnosing. Every env var the app or build reads must exist in Vercel before the first deploy; `.env*` files never ship.

### Vercel deploys do not run migrations

_2026-12-08_

- **Symptom:** the production Neon branch had no tables; `npx prisma migrate status` listed `20261206171513_init` as not yet applied.
- **Cause:** the build is `next build` only. Nothing runs `prisma migrate deploy` against production.
- **Fix:** applied it once from the local machine against the production **direct** URL: `DIRECT_URL="<prod direct url>" npx prisma migrate status`, then `... npx prisma migrate deploy`.
- **Rule:** every new migration in `prisma/migrations` needs `npx prisma migrate deploy` against production before or alongside the deploy that uses it. Run `migrate status` first to confirm the target host. If this moves into the build script (`prisma migrate deploy && next build`), keep `DIRECT_URL` scoped to Production so preview builds cannot migrate.
- **Update (2026-12-21):** `20261218181653_add_stripe_cancel_at` was believed applied but never reached production. GitHub sign-in then failed with `/api/auth/error?error=Configuration`; the Vercel log said `AdapterError` caused by `The column users.stripeSubscriptionStatus does not exist in the current database.` A first retry ran `npx prisma migrate status` in PowerShell with no `DIRECT_URL` set and reported `at "ep-bold-king-bbfsski5..."`, the development host, with "Database schema is up to date!". Fixed by running `migrate status` and `migrate deploy` with `DIRECT_URL` set to the production direct URL (`ep-billowing-mountain-bb6thod9`); a Neon schema diff of development against production then came back empty. After every production deploy that adds a migration, confirm it with a read of `_prisma_migrations` on production, and read the host on the `Datasource` line before trusting any `migrate` output.

### Production `/dashboard` returns "This page couldn't load" after a green deploy

_2026-12-08_

- **Symptom:** the deploy succeeded but `/dashboard` showed "A server error occurred" (`ERROR 241558638`).
- **Cause:** the freshly migrated production database was empty. `getCurrentUserId()` in `src/lib/db/users.ts` throws `Demo user demo@devstash.io not found` until auth replaces the demo-user lookup.
- **Fix:** ran `npx prisma db seed` with `DIRECT_URL` set to the production direct URL: 7 system item types, the demo user, 5 collections, 18 items. `/dashboard` returned HTTP 200.
- **Rule:** a new database (or Neon branch) needs the seed before the dashboard works. The demo user's password is the public dev one (`prisma/seed-data.ts`), so delete or rotate it in production before Auth.js ships.
- **Update (2026-12-11):** auth has replaced the demo-user lookup. `getCurrentUserId()` now returns the signed-in user's id from the session and redirects to `/sign-in` without one, so an empty database no longer throws there. A new database still needs the seed for the 7 system item types.

### Vercel blocks the deploy: commit author email is not valid

_2026-12-08_

- **Symptom:** after `git push origin main`, Vercel blocked the production deploy: `The commit author email (gonzaloin11@github.com) is not a valid email address.`
- **Cause:** the global Git config had `user.email = gonzaloin11@github.com`, an address that does not exist, so Vercel could not match the commit author to the GitHub account that owns the project.
- **Fix:** set the repo's email to the GitHub noreply address, `git config --local user.email "128091628+gonzaloin11@users.noreply.github.com"`, then pushed a new commit to trigger a new deploy.
- **Rule:** commits to this repo must use an email on the GitHub account (the noreply address above). Check with `git log -1 --format='%ae'` before pushing. Pushing alone does not redeploy a blocked commit; a new commit must follow the fix.

### Production Upgrade answers "Couldn't start checkout. Try again."

_2026-12-21_

- **Symptom:** Upgrade monthly on production showed "Couldn't start checkout. Try again." Stripe's request log had a `200` for `POST /v1/customers` and no `POST /v1/checkout/sessions`; the Vercel log said `Starting checkout failed Error: NEXT_PUBLIC_APP_URL is not set`.
- **Cause:** `NEXT_PUBLIC_APP_URL` had never been added to Vercel, and `getAppUrl()` (`src/lib/app-url.ts`) throws without it in production. `.env.production` didn't list it either, so copying that file across missed it. The email-verification and password-reset links read the same variable.
- **Fix:** added `NEXT_PUBLIC_APP_URL=https://devstash-gamma-ashy.vercel.app` to Vercel Production and redeployed without the build cache, since Next.js inlines `NEXT_PUBLIC_` values at build time. Checkout then opened.
- **Rule:** before a production test of a feature, compare the variables it reads (`.env.example`) with the names in Vercel Production; a variable present locally or in `.env.production` is not proof it is in Vercel. After adding a `NEXT_PUBLIC_` variable, redeploy.

## Database (Neon + Prisma)

### Neon development branch disappears after a day

_2026-12-07_

- **Symptom:** the development branch was gone and the app could not connect.
- **Cause:** the Neon Console default "Automatically delete branch after 1 day" was on when the branch was created.
- **Fix:** recreated the development branch from `production` without expiration and re-applied `20261206171513_init` with `prisma migrate deploy`.
- **Rule:** turn off branch expiration whenever you create a Neon branch that must last.

### `P1001: Can't reach database server` on a Neon host that is up

_2026-12-08_

- **Symptom:** `npx prisma migrate status` against production failed with `Error: P1001: Can't reach database server at ep-...neon.tech:5432`, while DNS resolved and a raw TCP connect to port 5432 succeeded.
- **Cause:** the production compute was suspended. Waking it took longer than Prisma's default 5 s connect timeout.
- **Fix:** appended `connect_timeout=30` to the connection URL's query string and re-ran; it connected.
- **Rule:** on P1001 against Neon, check TCP reachability, then retry with `connect_timeout=30` before suspecting credentials or the host.

### Moving work into `after()` opens a check-then-insert race

_2026-12-09_

- **Symptom:** after `requestPasswordReset` moved `sendPasswordResetLink` into `after()`, two forgot-password submits for the same email about 1 s apart left **2** live `reset-password:` rows in `verification_tokens` and sent 2 emails, despite the 60 s cooldown.
- **Cause:** the cooldown read (`findFirst`) and the `deleteMany` + `create` ran as separate statements. Before, the form waited for the whole request, so submits were serialized by the UI. With `after()` the action answers at once, so a second submit starts while the first is still between its read and its insert; both pass the check.
- **Fix:** `issuePasswordResetToken` in `src/lib/password-reset.ts` runs the read, delete and create in one interactive `prisma.$transaction(..., { isolationLevel: "Serializable" })`. Postgres aborts one of two racing transactions ("Transaction failed due to a write conflict or a deadlock"), which the caller logs. A successful reset also deletes every `reset-password:` row for the email. Re-run left 1 row.
- **Rule:** a "check, then insert" guard (cooldowns, limits, uniqueness not backed by a constraint) needs a constraint or a `Serializable` transaction. Re-check such guards whenever work moves off the request path (`after()`, queues), since the UI no longer serializes it.

### A race test against Neon passes on the buggy code

_2026-12-10_

- **Symptom:** a script firing 8 parallel `resendVerificationLink` calls on the development branch reported `1 token row(s), 1 send(s), 0 aborted` for the new `Serializable` code and also for the old unguarded code, which should have sent 8.
- **Cause:** the script's first queries opened the `pg` pool against a cold Neon compute. While connections were being opened, the 8 calls effectively ran one after another, so no two of them overlapped between the cooldown read and the insert.
- **Fix:** opened 8 connections first (8 parallel `prisma.$transaction(async (tx) => { await tx.user.count(); await sleep(300) })`), then fired the calls. Old code: `8 token row(s), 8 send(s)`; new code: `1 token row(s), 1 send(s), 7 aborted`.
- **Rule:** before trusting a concurrency check, run it against the old code and see it fail. Against Neon, open the pool's connections before firing the parallel calls.
- **Update (2026-12-15):** the warm-up itself can fail on a suspended compute: 8 parallel `prisma.$transaction` calls threw `P2028` `Transaction API error: Unable to start a transaction in the given time.` (default `maxWait` 2 s). Wake the compute with one plain query (`await prisma.user.count()`) first, and pass `{ maxWait: 15000 }` to the warm-up transactions only, never to the calls under test.
- **Update (2026-12-21):** a guard can also hide the bug the script targets. Two parallel `createItem` calls with one `fileKey` left 1 row before the unique index existed, because its `Serializable` transaction aborted one (`TransactionWriteConflict`). The race was real for `updateItem` (default isolation): two parallel replacements left 2 rows sharing the key, then 1 row and a P2002 after the index. Pick the code path that has no guard yet for the baseline.

### `prisma migrate dev` refuses to run from Claude's shell

_2026-12-21_

- **Symptom:** `npx prisma migrate dev --name item_file_key_unique` printed the unique-constraint warning, then `Error: Prisma Migrate has detected that the environment is non-interactive, which is not supported.`
- **Cause:** `migrate dev` needs a TTY to confirm warnings (and resets), and the Bash tool's shell has none.
- **Fix:** the user ran the same command in their own terminal and answered `y` to the warning; `migrate status` and a read of `_prisma_migrations` confirmed it.
- **Rule:** a migration is one command the user runs. Ask for it once the schema edit and the duplicate check are done, and say which prompt to accept and which to refuse (any reset).

### Development migration checksums differ by line endings

_2026-12-21_

- **Symptom:** before a new migration, the SHA-256 of `add_editor_preferences` and `add_stripe_cancel_at` didn't match their `checksum` in `_prisma_migrations` on the development branch, while `init` matched; `migrate dev` would have reported them as modified and offered a reset.
- **Cause:** Git checks migrations out with CRLF (`core.autocrlf=true`). `init` was applied from a CRLF copy and the other two from the LF files `migrate dev` wrote, so the stored checksums mix both endings.
- **Fix:** compared `sha256sum` of each file and of `tr -d '\r' <` the file against the stored checksums, then converted only the two LF-applied files to LF in the working tree (`sed -i 's/\r$//'`); Git saw no content change and `migrate dev` ran without a reset. The new `item_file_key_unique` was applied from an LF file too.
- **Rule:** before `migrate dev`, compare each migration's hash (as is and without CR) with `_prisma_migrations.checksum` and match the working tree to what was applied. Never accept a reset over a line-ending mismatch.

## Local environment

### Local `npm run build` fails with `DATABASE_URL is not set`

_2026-12-08_

- **Symptom:** `npm run build` failed at "Collecting page data" for `/dashboard` with `DATABASE_URL is not set`, although `src/.env` defines it.
- **Cause:** the env files live in `src/` (`src/.env`, `src/.env.production`). Next.js and `dotenv/config` load `.env` files from the project root only.
- **Fix:** loaded the file into the shell first: `set -a && . ./src/.env && set +a && npm run build` (Git Bash).
- **Rule:** load `src/.env` into the shell before any local build, seed or Prisma command that needs the database.
- **Update (2026-12-09):** the env files moved to the project root (`.env`, `.env.production`), where Next.js and `dotenv/config` load them on their own. The `set -a && . ./src/.env && set +a` workaround is no longer needed; run `npm run build`, `npx prisma db seed` and other Prisma commands directly. Keep env files at the root.

### Old dev server returns `Internal Server Error` after a dependency update

_2026-12-08_

- **Symptom:** `npm run dev` exited with `Another next dev server is already running` (port 3000, PID 4072), and that server answered `/dashboard` with `Internal Server Error`. Its log (`.next/dev/logs/next-development.log`) showed `Incompatible React versions: ... react: 19.3.0 / react-dom: 19.3.1` and `Cannot find module '...\node_modules\@tailwindcss\turbopack\dist\index.js'`. `npm run build` passed.
- **Cause:** the dev server was started before the dependency update. `npm install` replaced `node_modules` under it, so it kept old modules in memory and could no longer resolve the new ones.
- **Fix:** stopped it with `taskkill /PID 4072 /F`, then started a fresh dev server (`set -a && . ./src/.env && set +a && npm run dev`). Since 2026-12-09 the env files live at the project root, so plain `npm run dev` is enough.
- **Rule:** restart `npm run dev` after any `npm install` or dependency update. If the dev server errors while `npm run build` passes, read `.next/dev/logs/next-development.log` before you debug the code.

### Sourcing `.env` in bash prints secret values

_2026-12-09_

- **Symptom:** `set -a && . ./.env && set +a && npm run build` printed `./.env: line 6: <value>: command not found` for two lines, echoing the `AUTH_SECRET` and `AUTH_GITHUB_ID` values into the terminal.
- **Cause:** those lines are written `KEY= "value"` (space after `=`). dotenv trims the space, but bash reads it as an empty assignment followed by a command named after the value.
- **Fix:** the build itself passed, since it does not need those two variables. The exposed development `AUTH_SECRET` should be rotated (`npx auth secret`), and the lines rewritten as `KEY="value"`.
- **Rule:** never `source` an env file in bash to override `.env.production`; pass only the variables a command needs (`DATABASE_URL=... npm run build`). Write env lines as `KEY="value"` with no spaces around `=`.

### A one-off `tsx` script outside the repo can't import the app

_2026-12-10_

- **Symptom:** a script in the session scratchpad that imported `src/lib/password-reset.ts` failed three ways in a row: `Top-level await is currently not supported with the "cjs" output format`, then `Cannot find package 'dotenv'`, then `ERR_UNSUPPORTED_ESM_URL_SCHEME ... Received protocol 'c:'`.
- **Cause:** `tsx` treats a `.ts` file outside a `"type": "module"` package as CommonJS, Node resolves packages from the script's own folder (no `node_modules` there), and on Windows an absolute ESM import must be a `file:///` URL.
- **Fix:** named the script `.mts`, imported app modules as `file:///C:/Users/Hcins/devstash/src/...`, dropped `dotenv` and passed only the needed variable inline: `DATABASE_URL="$(grep '^DATABASE_URL=' .env | cut -d= -f2- | sed 's/^ *"//;s/" *$//')" npx tsx <script>.mts`.
- **Rule:** for a throwaway script against the dev database, use `.mts`, `file:///` imports and an inline `DATABASE_URL`; never source `.env`.
- **Update (2026-12-10):** bare package imports fail the same way: `import { PrismaPg } from "@prisma/adapter-pg"` in a scratchpad script threw `ERR_MODULE_NOT_FOUND: Cannot find package '@prisma/adapter-pg'`. Import packages by file too: `file:///C:/Users/Hcins/devstash/node_modules/@prisma/adapter-pg/dist/index.mjs`.

### A running dev server doesn't see a new Prisma column

_2026-12-15_

- **Symptom:** after `npx prisma migrate dev` and `npx prisma generate` added `editorPreferences` to `User`, the already-running `next dev` on port 3000 logged `PrismaClientValidationError` ... ``Unknown field `editorPreferences` for select statement on model `User`.`` on every page, while `npx tsc --noEmit` and the unit tests passed.
- **Cause:** the dev server had loaded the generated client in `src/generated/prisma` before it was regenerated and kept the old model in memory, so the query used a client that didn't know the column.
- **Fix:** the server couldn't be restarted from the session, so the change was checked on a production build instead: `DATABASE_URL="<development pooled url>" npm run build`, then `DATABASE_URL="<same>" AUTH_TRUST_HOST=true npx next start -p 3001`. Passing `DATABASE_URL` inline keeps `.env.production` from pointing either command at production.
- **Rule:** restart `npm run dev` after any migration or `prisma generate`, as after a dependency update. If it can't be restarted, verify on a build served on another port with the development `DATABASE_URL` passed inline.

### A stopped background dev server keeps running on Windows

_2026-12-18_

- **Symptom:** after a background `FEATURE_GATING_ENABLED=true npm run dev` was stopped, a new `npm run dev` exited with `You can access the existing server at http://localhost:3000, or run taskkill /PID 11104 /F to stop it`, and a browser check meant for gating off still showed the `PRO` tags and upgrade note of gating on.
- **Cause:** stopping the background shell ended Git Bash, but not the `next dev` node process tree under it (PID 2468 and its `start-server.js` child 11104), which kept serving port 3000 with the old inline environment.
- **Fix:** checked the process with `Get-CimInstance Win32_Process -Filter "ProcessId=11104"` (its start time matched the stopped server), ran `taskkill /PID 2468 /T /F`, then started the server again with the intended variable.
- **Rule:** to stop a dev server started in the background on Windows, kill its node tree (`taskkill /PID <next dev pid> /T /F`) and confirm port 3000 answers nothing. If `npm run dev` says a server is already running, check its start time before using it: it may carry an old inline environment.

### `npm run build` under a running dev server starts a Fast Refresh loop

_2026-12-21_

- **Symptom:** after a local `npm run build` while `next dev` kept running on port 3000, the browser console logged `[Fast Refresh] rebuilding` and `done` about every 250 ms, and the top bar's New menu closed as soon as it opened. No file in the project changed, and `.next/dev/logs/next-development.log` showed no compile.
- **Cause:** not confirmed. The build rewrites `.next` while the dev server is watching it; the dev server's HMR then kept telling the page to rebuild.
- **Fix:** stopped the dev server's node tree (`taskkill /PID <next dev pid> /T /F`) and started `npm run dev` again; a reload then logged one `[Fast Refresh] rebuilding` and no loop.
- **Rule:** stop `npm run dev` before a local `npm run build` and start it again after. If the browser shows a Fast Refresh loop with no file changing, restart the dev server before debugging the code.

## Next.js (Cache Components)

### Route handler's `try/catch` swallows the prerender bail-out

_2026-12-09_

- **Symptom:** `npm run build` passed but logged `Email verification failed Error: Route /api/auth/verify-email needs to bail out of prerendering at this point because it used nextUrl.searchParams.` with `digest: 'NEXT_PRERENDER_INTERRUPTED'`.
- **Cause:** with `cacheComponents`, Next tries to prerender `GET` route handlers. Reading `request.nextUrl.searchParams` throws a special error to stop that, and the handler read the query inside a `try/catch` that caught and logged it as a real failure.
- **Fix:** read the query (`const token = request.nextUrl.searchParams.get("token")`) before the `try` in `src/app/api/auth/verify-email/route.ts`. The rebuild logged nothing.
- **Rule:** in route handlers and server components, read request data (`searchParams`, `headers()`, `cookies()`) outside any `try/catch`, or rethrow Next's errors with `unstable_rethrow`. A build that passes but logs your own error message is a bug.

### `tsc` rejects a new page's `PageProps<"/route">`

_2026-12-09_

- **Symptom:** after adding `src/app/(auth)/reset-password/page.tsx`, `npx tsc --noEmit` failed: `Type '"/reset-password"' does not satisfy the constraint 'AppRoutes'.`
- **Cause:** the global `PageProps` / `LayoutProps` route types are generated by Next into `.next/types`. They only list routes that existed the last time `next dev`, `next build` or `next typegen` ran, so a brand-new route is unknown to a standalone `tsc`.
- **Fix:** ran `npx next typegen`, then `npx tsc --noEmit` passed.
- **Rule:** after adding a route that uses `PageProps` or `LayoutProps`, run `npx next typegen` before `npx tsc --noEmit`. `npm run build` regenerates the types itself.
- **Update (2026-12-12):** a stale route breaks `tsc` too: `.next/types/validator.ts(75,39): error TS2307: Cannot find module '../../src/app/(app)/favorites/page.js'`, for a page not in `src/app` that an earlier run left in `.next/types`. `npx next typegen` cleared it. Run it whenever `tsc` errors point into `.next/types`.

### Awaiting `params` in a dynamic page breaks instant navigation

_2026-12-12_

- **Symptom:** `/items/[type]` built and rendered, but `next dev` logged on the first visit to a type: `Error: Route "/items/[type]": Next.js encountered URL data during prerendering or a navigation.` with "`params` or `searchParams` accessed outside of `<Suspense>`".
- **Cause:** the page did `const { type } = await params` at its top level. With `cacheComponents` and partial prefetching, every link to a route shares one prefetched shell, so URL data read above any `<Suspense>` boundary can't be part of it. `generateStaticParams` does not help: a static param is still specific to one URL.
- **Fix:** the page no longer awaits `params`; it passes the promise to `ItemsByTypeContent`, which awaits it inside the page's `<Suspense>` (fallback: heading and grid skeletons) and calls `notFound()` for unknown types. Fresh loads and client navigation logged no URL-data error afterwards.
- **Rule:** in a dynamic route, never `await params` or `searchParams` in the page or layout body. Pass the promise down to the component that needs it and await it there, inside `<Suspense>` (`node_modules/next/dist/docs/messages/instant-shell-url-data.md`).

## React state

### A drawer in the shared app layout stays open after browser Back

_2026-12-12_

- **Symptom:** the item drawer opened on `/items/snippets` was still open, showing the same snippet, after browser Back loaded `/dashboard`.
- **Cause:** `ItemDrawerProvider` renders in `AppShell`, inside the `(app)` layout, which stays mounted between pages so the sidebar keeps its state. Its `isOpen` state survived the route change too.
- **Fix:** the provider reads `usePathname()` and, during render, closes the drawer when the path differs from the one it stored (React's "adjust state when a prop changes" pattern, no effect). Back then closed it.
- **Rule:** client state kept in `src/app/(app)/layout.tsx` or `AppShell` outlives page changes. Anything that belongs to one page (open dialogs, drawers, selections) must reset on a `usePathname()` change.

## UI (shadcn / sonner)

### A toast blocks the item drawer's buttons

_2026-12-12_

- **Symptom:** after saving an item, clicking Edit in the drawer timed out in Playwright: `<li ... data-sonner-toast="" ...> from <section ... aria-label="Notifications alt+T"> subtree intercepts pointer events`.
- **Cause:** sonner's default position is bottom right, the same corner as the item drawer's action bar. The toast sits above the sheet, so it covered Edit and Save for its 4 s, longer while hovered.
- **Fix:** `<Toaster theme="dark" position="top-center" />` in `src/app/layout.tsx`.
- **Rule:** place toasts away from the drawer (right side, actions at the bottom). After adding an overlay (toast, popover, banner), click the controls under it while it is visible.

### A second top bar button pushes "New item" off-screen on phones

_2026-12-15_

- **Symptom:** after adding "New collection" next to "New item", the dashboard at 390 px scrolled sideways and "New item" was cut off at the right edge. Measured: header children 119 + 225 + 80 px plus gaps and padding = 488 px.
- **Cause:** the search box's wrapper (`w-full max-w-md`) is a flex item, and a flex item's default `min-width: auto` keeps it at its input's intrinsic width (about 225 px), so it couldn't shrink. Two labelled buttons then no longer fit.
- **Fix:** `min-w-0` on the search wrapper in `src/components/layout/TopBar.tsx`, and both buttons icon-only below `sm` (`<span className="hidden sm:inline">` for the label, `aria-label` on the trigger so the accessible name stays). At 390 px the bar then measured 390 px wide.
- **Rule:** a flex child that holds an input or long text needs `min-w-0` to shrink. After adding anything to the top bar, measure `document.documentElement.scrollWidth` at 390 px.

## UI (cmdk command palette)

### cmdk keeps a weak item match above an exact collection match

_2026-12-15_

- **Symptom:** in the command palette, typing `devops` and pressing Enter opened the prompt "Documentation generator" instead of the DevOps collection. The DOM order was `Items: Documentation generator`, `Items: Deploy with migrations`, ..., `Collections: DevOps`, although the scores were 0.026 against 0.9998.
- **Cause:** cmdk 1.1.1 sorts items inside a group, but its group sort looks groups up by their `useId` (`[cmdk-group][data-value="<id>"]`) while the DOM carries the group's value (its heading), so groups never move. Enter picks the first item in the DOM, which is in the first rendered group.
- **Fix:** `shouldFilter={false}` on the palette's `Command`. `rankResults` and `searchScore` (`src/lib/search-rank.ts`) filter and sort, and `SearchResults` renders the group with the best match first. `devops` then selected the collection.
- **Update (2026-12-15):** cmdk's fuzzy score was also too loose for ranking on its own: `test` matched letters scattered through long titles and previews, and a mid-word hit (`debounce` in `useDebounce`, 0.168) scored the same as a typo (`dockr` in `Docker`, 0.168), so no threshold separates them. `searchScore` now matches each word by tier (title start, title word start incl. camelCase, inside the title, tag, type, preview word start) and uses cmdk's score only as a title-only typo fallback (words of 4+ letters, score at least 0.08).
- **Rule:** with cmdk and more than one group, don't rely on its built-in sorting across groups. Rank the results yourself and check which item is selected after typing a query that should favour the second group.

### Ctrl+K can't close a cmdk palette it opened

_2026-12-15_

- **Symptom:** pressing Ctrl+K a second time left the palette open; a Playwright wait for the dialog to detach timed out with the focus still in `[cmdk-input]`.
- **Cause:** cmdk's `vimBindings` (on by default) treat Ctrl+J/K/N/P as list navigation and call `preventDefault()`. The global shortcut handler skips events that are already `defaultPrevented` (so Monaco can keep its own Ctrl+K chords), so it never saw the second press.
- **Fix:** `vimBindings={false}` on the palette's `Command` in `src/components/search/CommandPalette.tsx`; the arrow keys still move through the results.
- **Rule:** when a global shortcut must also work inside a cmdk list, turn off `vimBindings` or pick a key cmdk doesn't bind.

## Auth (Auth.js)

### GitHub sign-in fails with `OAuthAccountNotLinked`

_2026-12-10_

- **Symptom:** "Sign in with GitHub" reached GitHub and came back to `/sign-in?error=OAuthAccountNotLinked` ("This email already uses another sign-in method"). The dev log (`.next/dev/logs/next-development.log`) showed `[auth][error] OAuthAccountNotLinked: Another account already exists with the same e-mail address.`
- **Cause:** the same email had been registered with email and password first. That `users` row had no `github` row in `accounts`, and Auth.js refuses to link by email unless `allowDangerousEmailAccountLinking` is set. The code was fine.
- **Fix:** deleted the credentials user on the development branch; GitHub sign-in then created a new user and linked it.
- **Rule:** when OAuth sign-in fails, read the dev log and check `users` and `accounts` for the email before touching code. Do not enable `allowDangerousEmailAccountLinking` while email verification can be off: anyone could register a victim's email with a password and receive the victim's later GitHub sign-in.

### A deleted user stays signed in

_2026-12-10_

- **Symptom:** after deleting a user from the database, reloading `/dashboard` still showed that user's name and email in the sidebar.
- **Cause:** JWT sessions are self-contained. Nothing compared `token.sub` to `users`; the proxy only checks that the cookie decodes, and `SidebarUser` reads name and email from the token.
- **Fix:** a `jwt` callback in `src/auth.ts` calls `keepTokenIfUserExists` (`src/lib/session-user.ts`), which returns `null` when the user is gone, and `RequireSession` redirects `/dashboard` to `/sign-in`.
- **Rule:** with JWT sessions, a database change to a user (delete, password reset) does not reach existing sessions unless a callback checks it. Database checks go in `src/auth.ts`, never in the edge-safe `src/auth.config.ts`. In server components `auth()` can't write cookies, so anything stored in the token there (a "last checked" time) is never saved.

### GitHub sign-in fails on a new domain: callback saved with a double slash

_2026-12-22_

- **Symptom:** "Sign in with GitHub" on `stackyard.tools` didn't complete. The app sent `redirect_uri=https://stackyard.tools/api/auth/callback/github`, while the OAuth app's only Redirect URI read `https://stackyard.tools//api/auth/callback/github` with "Allow wildcard matching" off.
- **Cause:** the Homepage URL had been saved as `https://stackyard.tools/` and the callback path was pasted after it. With strict matching, GitHub rejects a `redirect_uri` that differs from the registered one by a single character. Nothing was cached.
- **Fix:** set the Redirect URI to `https://stackyard.tools/api/auth/callback/github` and the Homepage URL to `https://stackyard.tools` at github.com/settings/applications/4099811, then reloaded the page to confirm both saved. A fresh sign-up reached `/dashboard`.
- **Rule:** when OAuth fails after a URL change, compare the `redirect_uri` in the authorize URL (click the button and read the GitHub URL) with the app's registered value character by character. Write base URLs with no trailing slash.

## Rate limiting (Upstash)

### A rate-limit check by IP never blocks in a curl test

_2026-12-10_

- **Symptom:** 4 `POST /api/auth/register` requests, with a limit of 3 per hour by IP, all answered `409 Conflict`; none answered 429.
- **Cause:** the test loop sent `x-forwarded-for: 198.51.100.$((RANDOM%200+20))0`, computed per request, so every request had its own IP and its own bucket. The code was fine.
- **Fix:** set the IP once before the loop (`IP=198.51.100.77`) and reused it; the 4th request answered `429 Too Many Requests` with `retry-after`.
- **Rule:** when testing a keyed limit by hand, fix every key part (IP, email, user) before the loop, and check that the limited request differs from the ones before it.

## File storage (Cloudflare R2)

### Browser uploads to R2 fail with a CORS error

_2026-12-13_

- **Symptom:** the first file upload showed "Upload failed. Try again." The browser console said `... has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource.`
- **Cause:** the browser PUTs the file straight to R2 through a presigned URL, a cross-origin request with non-safelisted headers (`Content-Type`, `Content-Disposition`), so it needs a preflight. The bucket had no CORS policy for `PUT`.
- **Fix:** in R2 > bucket > Settings > CORS Policy (JSON tab): `AllowedOrigins` `http://localhost:3000` and `https://devstash-gamma-ashy.vercel.app`, `AllowedMethods` `["PUT"]`, `AllowedHeaders` `["Content-Type", "Content-Disposition"]`, `MaxAgeSeconds` 3600. The next upload worked. Downloads and previews need no `GET` rule: they reach R2 by a redirect that links and `<img>` follow without CORS.
- **Rule:** any new origin that uploads (a custom domain, a Vercel preview URL) must be added to the bucket's CORS policy, and any new header signed into the PUT must be added to `AllowedHeaders`. When an upload fails, read the browser console before the server log: the PUT never reaches the app.

### The app's R2 key can't change the bucket's CORS policy

_2026-12-22_

- **Symptom:** `npx tsx scripts/add-r2-cors-origin.ts https://stackyard.tools`, a dry run that starts with `GetBucketCors`, exited with `Access Denied`. In the Cloudflare dashboard the bucket's CORS section first showed only an "Add" button, as if no policy existed, while `/api/v4/accounts/<id>/r2/buckets/devstash-files/cors` returned the rule.
- **Cause:** the app's R2 API token has object read/write only; bucket configuration needs an admin token. The dashboard renders the CORS section before its policy request returns.
- **Fix:** edited the policy in the Cloudflare dashboard (bucket `devstash-files` → Settings → CORS Policy → Edit, JSON editor), adding `https://stackyard.tools` and keeping the rest, then read it back from the same API. An upload on `stackyard.tools` answered `PUT` 200 with `Access-Control-Allow-Origin: https://stackyard.tools`.
- **Rule:** change R2 CORS in the dashboard or with a separate admin token; never widen the app's token for it. Read the policy back after saving, and wait for the section to load before concluding there is no policy.

## Billing (Stripe)

### Two webhook events for one customer race and one answers 500

_2026-12-19_

- **Symptom:** `stripe trigger customer.subscription.updated` forwarded `customer.subscription.created` and `.updated` together; `stripe listen` showed `[500] POST http://localhost:3000/api/webhooks/stripe` for one of them, and the dev log said `Stripe webhook sync failed Error: [req_cZ78C2LlIgNaGL] No such subscription: 'sub_1UoWp40ahhqh2SJGxlmwrjql'`.
- **Cause:** the route handled both events in parallel. Both found no DevStash user for the customer, both called `cancelActiveSubscriptions`, and both listed the same subscription as live. The first cancel won; Stripe answered the second with `resource_missing`, which the route turned into a 500.
- **Fix:** `cancelActiveSubscriptions` (`src/lib/billing.ts`) treats an error with `type: "StripeInvalidRequestError"` and `code: "resource_missing"` from `subscriptions.cancel` as already canceled; any other error still throws. A second trigger logged no error.
- **Rule:** Stripe sends related events at the same time, so any webhook side effect must be safe to run twice in parallel. Test webhooks with `stripe trigger`, which fires several events at once, not only with single-event unit tests.

### The Stripe account has no Test mode for production testing

_2026-12-21_

- **Symptom:** following a course video that switches to "Test mode" for production testing, the account switcher offered only the existing sandbox; "Salir del entorno de prueba" did nothing, and "Crear entorno de prueba" and "Administra entornos de prueba" were disabled.
- **Cause:** Stripe doesn't support Argentina as a business country, so the account is sandbox-only: no live side, no classic Test mode and no second sandbox. Sharing the local sandbox with production would break billing, because the webhook cancels subscriptions of customers its database doesn't know.
- **Fix:** created a second Stripe account in the same organization; it opened in its own sandbox, renamed **Prod** (`acct_1Up7L01oj6HSvkYH`). Product, prices, webhook endpoint and portal were created there, and its keys went to Vercel Production. Full map in `docs/stripe/prod.md`.
- **Rule:** one Stripe environment per database. Never put the local sandbox key in Vercel or the Prod key in `.env`; check the switcher header reads **Prod** before changing anything for production.

## Tooling (Stripe CLI)

### `stripe` not found right after installing it

_2026-12-19_

- **Symptom:** after `winget install --id Stripe.StripeCli` succeeded ("Path environment variable modified; restart your shell"), the VS Code terminal answered `stripe : El término 'stripe' no se reconoce como nombre de un cmdlet`.
- **Cause:** winget added the package folder to the user `Path`, but the open terminal, and every new tab VS Code starts, inherits the `Path` VS Code itself started with.
- **Fix:** reloaded `Path` in the terminal: `$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + [Environment]::GetEnvironmentVariable('Path','Machine')`; `stripe version` then printed `1.57.0`.
- **Rule:** after installing a CLI, reload `Path` in each open terminal or restart VS Code; a new terminal tab is not enough.

### `stripe listen` exits: `must specify events to forward`

_2026-12-19_

- **Symptom:** `stripe listen --forward-to localhost:3000/api/webhooks/stripe` printed `must specify events to forward using --events, --all-snapshot, or --all-thin` and exited, so a `stripe trigger` run right after reached nothing.
- **Cause:** Stripe CLI 1.57.0 no longer forwards every event by default.
- **Fix:** listed the 6 event types the route handles: `stripe listen --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,customer.subscription.paused,customer.subscription.resumed --forward-to localhost:3000/api/webhooks/stripe`.
- **Rule:** start `stripe listen` with `--events` set to `SYNCED_EVENTS` in `src/app/api/webhooks/stripe/route.ts`, and keep the two lists the same. Its `whsec_` secret stays the same between runs, so `.env` needs it once.

## AI (OpenAI)

### `json_object` answers 400 when only the instructions say JSON

_2026-12-21_

- **Symptom:** "Suggest tags" showed an error toast; the dev server logged `Suggesting tags failed { name: 'BadRequestError', status: 400, ... }`. A scratch call printed the reason: `Response input messages must contain the word 'json' in some form to use 'text.format' of type 'json_object'.` The unit tests, which mock the SDK, all passed.
- **Cause:** with `text.format: { type: "json_object" }`, the Responses API checks `input` for the word "json". `instructions` named JSON; `input` held only the delimited item.
- **Fix:** `buildTagInput` (`src/lib/ai/tags.ts`) ends with the static line "Answer with the JSON object described in your instructions.", with a unit test. The next real call answered 4 tags in 2.5 s.
- **Rule:** with `json_object`, put the word JSON in `input`, not only in `instructions`. Mocked SDK tests can't catch request-shape errors: make one real call per new AI request before merging, and read `status`, `code`, `param` and `message` of a `BadRequestError` in a scratch script (the app logs metadata only).

## Testing (Vitest)

### Vitest cannot import `next-auth`: `Cannot find module '.../next/server'`

_2026-12-09_

- **Symptom:** a test importing `CredentialsSignin` from `next-auth` failed to load: `Error: Cannot find module 'C:\Users\Hcins\devstash\node_modules\next\server' imported from ...\next-auth\lib\env.js`.
- **Cause:** `next-auth` imports `next/server` without a file extension. Node's ESM resolver rejects that; Next's bundler accepts it.
- **Fix:** `server: { deps: { inline: ["next-auth"] } }` in `vitest.config.mts`, so Vite resolves the import instead of Node.
- **Rule:** when a test fails to import a Next-adjacent package with "Cannot find module", inline that package in `server.deps.inline` rather than mocking it away.

### Playwright can't upload a file from the scratchpad

_2026-12-13_

- **Symptom:** `browser_file_upload` refused a fixture: `File access denied: ...\scratchpad\fixtures\big.png is outside allowed roots. Allowed roots: c:\Users\Hcins\devstash\.playwright-mcp, c:\Users\Hcins\devstash`.
- **Cause:** the Playwright MCP server only reads files under the project folder.
- **Fix:** copied the fixtures to `.playwright-mcp/fixtures/`, which `.playwright-mcp/.gitignore` (`*`) keeps out of git, and uploaded from there.
- **Rule:** put browser-test fixtures in `.playwright-mcp/`, never elsewhere in the repo.

### Playwright's viewport won't go below 488 px

_2026-12-15_

- **Symptom:** after `browser_resize` to 390 × 844, `innerWidth` and `document.documentElement.clientWidth` still read `488`, and a navigation reset the page to 488 again, so a 390 px layout check measured the wrong width.
- **Cause:** the Playwright MCP browser runs as a headed Chrome window, which has a minimum window width; `setViewportSize` below it does not take effect.
- **Fix:** measured inside a same-origin iframe: `browser_evaluate` appends `<iframe src="/dashboard" style="position:fixed;width:390px;height:800px">`, waits for `onload` plus a few seconds, then reads `f.contentDocument.documentElement.scrollWidth` and element rects. It reported `clientWidth: 390`.
- **Rule:** after resizing below 500 px, check `innerWidth` before trusting a mobile measurement; if it didn't follow, measure in a 390 px iframe.

### A Playwright screenshot `clip` captures the wrong area

_2026-12-15_

- **Symptom:** `page.screenshot({ clip })` with the New item dialog's `getBoundingClientRect()` values saved a picture of the dashboard's right half, with the dialog cut off at the left edge.
- **Cause:** the Playwright MCP Chrome window runs at Windows display scaling, so `devicePixelRatio` is `0.8`. The screenshot `clip` did not line up with the CSS pixels the page reported.
- **Fix:** read `devicePixelRatio`, multiplied every `clip` value by it (`x * 0.8`, `y * 0.8`, ...) and passed `scale: 'css'`; the second screenshot framed the dialog and the open list.
- **Rule:** before a clipped screenshot, check `devicePixelRatio`; when it isn't 1, scale the clip by it, then look at the saved image before using it.
- **Update (2026-12-15):** an element screenshot fails the same way: `browser_take_screenshot` with `target: 'nav[aria-label="Pagination"]'` saved a 1151 × 32 image that was all black, at `devicePixelRatio` `0.8`. Scrolling the element into view and taking a plain viewport screenshot (`page.screenshot({ scale: 'css' })`) showed the pager correctly.
- **Update (2026-12-16):** plain screenshots mislead too. After `browser_resize` to 1440 × 900 the page reported `innerWidth` 1800 and `innerHeight` 1125 (DPR 0.8), and both a full-page and a viewport screenshot of the homepage showed about 600 px of empty space below the footer and no fixed nav. The DOM was fine: `documentElement.scrollHeight` 4094 equalled the footer's bottom, and `getBoundingClientRect` put the header at `top: 0`. Before chasing a layout bug seen only in a screenshot, measure it with `getBoundingClientRect` / `elementFromPoint`.

### A native `confirm` stops a `browser_run_code_unsafe` script

_2026-12-15_

- **Symptom:** a script that clicked Cancel and then read the page returned no result, only `Modal state: "confirm" dialog with message "Discard this new item?"`; a following `browser_handle_dialog` failed with `can only be used when there is related modal state present`, so the script's measurements were lost.
- **Cause:** the discard prompts use `window.confirm`. The MCP server reports the dialog and ends the script call, and the `page.on('dialog')` handler the script had added stayed registered and dismissed later prompts on its own.
- **Fix:** removed the handler (`page.removeAllListeners('dialog')`) and replaced `window.confirm` in the page with a stub that records the message and returns `false`; each step then returned its state plus the list of prompts asked.
- **Rule:** when a scripted browser check can trigger `confirm`, stub `window.confirm` in the page and assert on the recorded messages; never add a `page.on('dialog')` handler inside a script. A navigation removes the stub, so set it again after each `goto`.

### Playwright can't check New item's type radios

_2026-12-15_

- **Symptom:** a script picking the File type in New item failed: `Error: locator.check: Element is outside of the viewport`, with the locator resolved to `<input type="radio" value="file" class="sr-only" name="new-item-type"/>`, even with `{ force: true }`.
- **Cause:** `ItemTypePicker` renders native radios with `sr-only` and styles their labels as the pills. The 1 px clipped input has no point Playwright can click, so `check()` fails and the dialog stays open with nothing picked.
- **Fix:** clicked the pill's label instead: `dialog.locator('label', { has: page.locator('input[value=file]') }).click()`. The type switched and the file upload and Create worked.
- **Rule:** to pick an item type in a scripted test, click the label that holds the radio, never `check()` the `sr-only` input.

### `getByRole` can't see the page behind an open dialog

_2026-12-15_

- **Symptom:** after saving a collection rename and reopening Edit, a script waiting for the new title failed: `TimeoutError: locator.waitFor: Timeout 30000ms exceeded.` on `getByRole('heading', { name: 'Zz Fix Renamed' })`, although the page's `<h1>` already read `Zz Fix Renamed`.
- **Cause:** a Base UI modal dialog hides everything outside it from the accessibility tree (`aria-hidden`), and role locators only match accessible elements. The rename had worked.
- **Fix:** read the page with a CSS locator (`page.locator('main h1')`) while the dialog was open. With cacheComponents, `main` can also hold the previous route kept hidden (`display: none`), so scope the locator or check visibility.
- **Rule:** while a dialog is open, assert on page content with CSS locators, or close the dialog first; use role locators only inside the dialog.

### Claude in Chrome typing adds a character to password fields

_2026-12-15_

- **Symptom:** on `/settings`, Change password answered `Current password is incorrect` for the right password. Reading the inputs showed `len: 16` in all three fields for 15-character passwords; on `/sign-in`, Chrome autofill had also put a saved email in front of the typed one (`Invalid email address`).
- **Cause:** the Claude in Chrome `type` action, after a click and `ctrl+a Delete` on a password field, left one extra character in each value; autofill fills sign-in fields before typing starts. The form and action were fine.
- **Fix:** set each value with the native setter and an `input` event in `javascript_tool` (`Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true }))`), then clicked submit; the change saved ("Password updated.").
- **Rule:** in Claude in Chrome, check `value.length` of typed fields before submitting, or set values through the native setter. Don't blame the app for a credentials error until the field values are confirmed.

### `setOffline` closes the Playwright page mid-script

_2026-12-16_

- **Symptom:** a `browser_run_code_unsafe` script that called `page.context().setOffline(true)` to make the Pin save fail stopped with `TimeoutError: locator.getAttribute: Timeout 30000ms exceeded.`, and the next call failed with `Error: locator.allInnerTexts: Target page, context or browser has been closed`.
- **Cause:** not confirmed. Taking the whole browser context offline against `next dev` closed the MCP page instead of failing only the server action; the app code was not involved (the same failure path worked afterwards).
- **Fix:** navigated to a fresh page and failed only the server action: `page.route('**/*', (route) => route.request().method() === 'POST' && route.request().headers()['next-action'] ? route.abort() : route.continue())`, then `page.unrouteAll({ behavior: 'ignoreErrors' })`. The error toast and rollback showed as expected.
- **Rule:** to test a failed save in a scripted browser check, abort the server action request with `page.route` (match the `next-action` header) instead of `setOffline`. To fail only a later click, count the matched requests and abort the one you want; Next sends server actions one at a time.

### Playwright can't open a static HTML prototype

_2026-12-16_

- **Symptom:** checking `prototypes/homepage/index.html`, `browser_navigate` to the `file:///` URL failed with `Error: Access to "file:" protocol is blocked.`, and starting a throwaway server with `npx --yes http-server` was denied by the permission check.
- **Cause:** the Playwright MCP server blocks the `file:` protocol, and downloading and running a package that isn't in `package.json` needs the user's approval.
- **Fix:** served the folder through Playwright itself: `page.route('http://proto.test/**', (route) => route.fulfill({ path: '<folder>/' + new URL(route.request().url()).pathname.slice(1) }))`, then `page.goto('http://proto.test/index.html')`. Pages, CSS, JS and same-origin iframes loaded; Google Fonts came from the network.
- **Rule:** to view a static file in Playwright, fulfill a fake origin with `page.route` instead of `file://` or an ad hoc server. For hand checks the user has Live Server (`ritwickdey.liveserver`) in VS Code.

### A held server action never finishes after `page.goBack()`

_2026-12-16_

- **Symptom:** a race test held the New item save with `page.route` for 4 s, pressed Back, then waited for the save to finish. The save never landed: the request log showed `failed net::ERR_ABORTED`, no row was written, and the test checked nothing.
- **Cause:** both pages had been opened with `page.goto`, so `page.goBack()` loaded a new document and the browser cancelled the pending fetch. With in-app navigation first (a sidebar link, then `history.back()`), the request survived, but Next applied the Back only after the pending server action finished, so the dialog stayed open for the whole save.
- **Fix:** reached the page through a client-side link and used `page.evaluate(() => history.back())`; the request was no longer aborted and "Item created" showed. The race the test targeted (a save finishing after Back had closed its dialog) could not be produced, because Next holds the Back until the action ends.
- **Rule:** in a race test around server actions, reach the page by client-side navigation and go back with `history.back()`, never `page.goto` + `page.goBack()`. Log `requestfailed` for `next-action` requests, and confirm the delayed request actually completed before trusting the result.

### A contrast check reads Tailwind colors as `lab()`, not `rgb()`

_2026-12-16_

- **Symptom:** a script measuring the highlighted menu row against its popup reported `bgVsPopup: 1.01` and `ringVsPopup: null` for every popup, although the ring was in the CSS. The raw values were `lab(15.204 0 0)` and `lab(7.78201 -0.0000149012 0)`.
- **Cause:** Chrome returns Tailwind 4's `oklch()` tokens from `getComputedStyle` as `lab()`. The script parsed the numbers as `rgb` channels and its ring regex only matched `oklch(` and `rgb(`, so the lightness was misread and the ring was never found.
- **Fix:** matched `lab\([^)]*\)` in `boxShadow` and converted the lightness to luminance (`Y = ((L + 16) / 116) ** 3` for `L > 8`, else `L / 903.3`; neutral grays only). The ring then measured 3.79:1 against the popup.
- **Rule:** before computing contrast from `getComputedStyle`, print one raw color value and parse the format the browser actually returns. For tinted colors, convert the full `lab()` value, not only its lightness.

### Playwright clicks and keys stop reaching the page

_2026-12-21_

- **Symptom:** in the Playwright MCP browser, `locator.click()` on the top bar's New button left `aria-expanded="false"`, and `page.keyboard.press` and `page.mouse.click` did nothing either. Capture listeners for `pointerdown`, `click` and `keydown` on `document` recorded no event at all, while `page.evaluate` and `page.goto` worked and the console showed no error. Closing the browser with `browser_close` helped for one sign-in only.
- **Cause:** not confirmed. Playwright's trusted input (CDP `Input.dispatch*`) stopped arriving in that headed window; the app was fine, since a DOM click opened the menu.
- **Fix:** drove the page from inside it: `locator.evaluate((el) => el.click())` for buttons, menu items and radio labels, and the native value setter plus an `input` event for text fields (as in the Claude in Chrome lesson); every check then ran.
- **Rule:** when a Playwright click "does nothing", record `pointerdown` / `click` on `document` first. If no event arrives, the harness lost input: switch to DOM clicks and the native setter, and don't debug the app.

### Fake timers don't fire `AbortSignal.timeout`

_2026-12-21_

- **Symptom:** a test for `fetchSearchItems`' 10 s timeout used `vi.useFakeTimers()` and `vi.advanceTimersByTimeAsync(10_000)`, and failed: the fetch never aborted.
- **Cause:** Node's `AbortSignal.timeout` runs on internal timers that Vitest's fake timers don't replace.
- **Fix:** `vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal)`, then `controller.abort()` in the test and an assertion that it was called with `10_000`.
- **Rule:** to test an `AbortSignal.timeout`, stub it with a controller's signal; fake timers only cover `setTimeout` and friends.

### A Playwright code script can't read a local file

_2026-12-22_

- **Symptom:** `browser_run_code_unsafe` code that read a password from the scratchpad failed with `ReferenceError: require is not defined`, and with `await import("node:fs")` it failed with `ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING`.
- **Cause:** the MCP server runs the code in a VM context with no `require` and no dynamic import.
- **Fix:** a `node -e` script wrote the Playwright code, with the secret embedded, to `.playwright-mcp/register-test.js` (gitignored); `browser_run_code_unsafe` ran it with `filename`, and the file was deleted right after. The secret never appeared in a tool call.
- **Rule:** to give browser code a value from disk, generate the code file and pass `filename`; delete the file once it has run.

## Dependencies

### ESLint 10 breaks `eslint-config-next` peer dependencies

_2026-12-08_

- **Symptom:** Vercel's install logged `npm warn deprecated eslint@9.39.5`. After upgrading to `eslint@10.16.0`, lint passed but `npm ls` reported `eslint@10.16.0 invalid` for `eslint-plugin-import`, `eslint-plugin-jsx-a11y` and `eslint-plugin-react`.
- **Cause:** `eslint-config-next` 16.5.1 bundles those plugins, and they declare `eslint` peer ranges ending at `^9`. A fresh install can fail with ERESOLVE.
- **Fix:** reverted to `eslint@^9`; the deprecation warning is harmless because ESLint is not part of the shipped app.
- **Rule:** upgrade ESLint's major version only when `npm ls` shows no invalid peers under `eslint-config-next`. Run `npm ci` after any dependency change to catch peer errors before Vercel does.

### `npm install -D vitest` fails with ERESOLVE on `@types/node`

_2026-12-09_

- **Symptom:** `npm install -D vitest @vitest/coverage-v8` failed: `npm error ERESOLVE could not resolve` with `peerOptional @types/node@"^22.0.0 || >=24.0.0" from vitest@5.1.2`.
- **Cause:** the project pins `@types/node@^20`. Vitest 5 dropped 20 from its optional peer range; Vitest 4 (`^20.0.0 || ^22.0.0 || >=24.0.0`) still accepts it.
- **Fix:** installed `vitest@^4.1.12` and `@vitest/coverage-v8@^4.1.12`; `npm ls` shows no invalid peers.
- **Rule:** before installing a dev tool's latest major, check `npm view <pkg>@<major> peerDependencies` against `@types/node`. Move to Vitest 5 only together with a deliberate `@types/node` bump.

## Linting (React Compiler)

### `react-hooks/static-components` rejects an icon picked by a function

_2026-12-14_

- **Symptom:** `npx eslint src/components/items` failed on `FileRow.tsx`: `error  Error: Cannot create components during render`, pointing at `<Icon ... />` after `const Icon = fileIcon(item.fileName);`.
- **Cause:** the React Compiler lint rule `react-hooks/static-components` treats a component returned by a function call during render as a component created during render, which would reset its state on every render. A property lookup (`meta?.icon ?? File`, as in `ItemCard`) passes; a call doesn't, even when the function only returns an imported Lucide icon.
- **Fix:** rendered the icon with `createElement(fileIcon(item.fileName), { "aria-hidden": true, className })` in `src/components/items/FileRow.tsx`, keeping the tested `fileIcon` helper. Lint passed.
- **Rule:** to render a component chosen at runtime, look it up by property or render it with `createElement`; don't assign the result of a call to a capitalized variable and render it as JSX.

## Accounts & security

### Authenticator setup key exposed in a screenshot

_2026-12-08_

- **Symptom:** a screenshot of Vercel's "Authenticator App" setup screen, showing the QR code and the plain-text setup key, was shared in the session.
- **Cause:** the setup key is the TOTP secret itself; anyone holding it can generate valid 2FA codes.
- **Fix:** closed the setup without completing it, reopened authenticator setup to get a new key, and enrolled with that one.
- **Rule:** crop or describe 2FA setup screens and recovery codes; share them with no one, including an AI session. If a secret is exposed before enrolment finishes, restart enrolment to get a new key.
