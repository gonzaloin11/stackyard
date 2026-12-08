---
name: implement-feature
description: Implement the feature in context/current-feature.md on a new feature branch: create the branch, build every Goal, then check type-check, lint, build and the browser. Stops before committing.
disable-model-invocation: true
argument-hint: [optional branch slug]
---

# Implement feature

Covers steps 2 (Branch) to 5 (Iterate) of the workflow in `context/ai-interaction.md`, for the feature that `/load-feature` put in `context/current-feature.md`. Invoking this command is the user's permission to create the branch and to change code. It is not permission to commit, merge or push: that is `/ship-feature`.

## Steps

1. **Read the feature.** Read `context/current-feature.md` in full, the spec it names, and every file the Goals and Notes point at. Read the docs the project tells you to read before data-fetching code (see `CLAUDE.md`, Architecture notes).
   - Status must be `In Progress`. If it is `Completed` or the file holds no feature, stop and tell the user to run `/load-feature` first.
   - Done when you can name, for each Goal, the files it touches.

2. **Create the branch.** Run `git status --short --branch`.
   - Already on a `feature/` or `fix/` branch for this feature: stay on it.
   - Otherwise run `git checkout -b feature/<slug>` (or `fix/<slug>` for a fix). Use `$ARGUMENTS` as the slug if it was given, else derive a kebab-case slug from the feature name.
   - Uncommitted changes move to the new branch with you. Name them in the report.
   - Done when `git status` shows the new branch.

3. **Implement every Goal.** Follow `context/coding-standards.md` and the existing patterns in the files you extend. Make the smallest change that meets each Goal, and nothing outside the spec.
   - Every database query filters by `userId` (`context/project-overview.md`, Security & Data Rules 1).
   - With `cacheComponents` on, uncached database reads sit inside `<Suspense>`.
   - Never delete a file without asking. Never run `prisma db push`; schema changes go through `prisma migrate dev`.
   - When Notes leave a decision open ("decide during implementation"), make it and write the decision back into Notes.
   - Done when each Goal maps to code you wrote.

4. **Check the code.** Run `npx tsc --noEmit`, `npm run lint`, then `npm run build`. Fix every error and run the check again. After 3 failed attempts at the same error, stop and explain it.
   - For each error or bug you fix in steps 3 to 5 that is not already in `context/lessons.md`, append a lesson there in the format at the top of that file. Plain typos caught by the first type-check do not count.

5. **Check the browser.** Start the production build with `npx next start -p 3123` in the background, open the changed page in Chrome, and compare it against each Goal and the look reference in Notes. Stop the server on port 3123 and close the tab when done.
   - If the page needs data the database lacks, say so. Re-seeding the development branch (`npx prisma db seed`) is fine when the seed is what changed.

6. **Report.** Show the branch, one line per Goal with how it was met, the files changed, the check results, any decision written into Notes, and the lessons added (or "none"). End with: run `/ship-feature` to commit, merge and push.
