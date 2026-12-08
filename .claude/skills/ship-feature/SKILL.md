---
name: ship-feature
description: Finish the current feature branch: close it out in current-feature.md, check lint and build, commit, fast-forward merge into main, push main, and delete the branch.
disable-model-invocation: true
argument-hint: [optional commit message]
---

# Ship feature

Covers steps 6 to 11 of the workflow in `context/ai-interaction.md`: record lessons, commit, merge to main, delete the branch, and record the feature as completed. Invoking this command is the user's permission to commit, merge, push `main` and delete the feature branch. Nothing else is authorized: no force push, no rebase without asking, no change to the remote `master` branch.

## Steps

1. **Pre-flight.** Run `git status --short --branch`.
   - The current branch must start with `feature/` or `fix/`. If it is `main` or anything else, stop and tell the user.
   - List the changed and untracked files. Stage only files that belong to this feature. If an untracked file looks unrelated (for example `.claude/settings.json`, or `.env*`), leave it out and name it in the report. If you cannot tell, ask.
   - Done when you know exactly which paths to stage.

2. **Close out `context/current-feature.md`.** Set Status to `Completed`. If `## History` has no line for this feature yet, append one at the end in this format, with today's date:

   ```markdown
    - **YYYY-MM-DD — <Feature name>** (Completed): <one sentence on what shipped>.
   ```

   Keep the file's existing indentation. Done when the feature appears in History exactly once.

3. **Record lessons.** List every error or bug this branch hit and fixed, from implementation through this command (a failed build, a deploy or migration error, a peer-dependency conflict, a check that failed before it passed). For each one with no lesson yet in `context/lessons.md`, append a lesson under its area in the format at the top of that file. A branch that hit no error adds nothing.
   - Done when every fixed error on this branch has exactly one lesson, or you confirmed there were none.

4. **Verify.** Run `npm run lint`, then `npm run build`. If either fails, stop, show the shortest decisive error, and do not commit. The project rule is: never commit until the build passes.

5. **Commit on the feature branch.** Stage the paths from step 1, plus `context/current-feature.md`, plus `context/lessons.md` when it changed. Use `$ARGUMENTS` as the commit message if it was given. Otherwise write a conventional commit (`feat:`, `fix:`, `chore:`, ...) with a short body that says what changed and why.
   - **Hard rule:** the message must not contain `Co-Authored-By`, "Generated with Claude", or any other AI credit line. Check the message before you run `git commit`.

6. **Merge into main.** Run these in order:

   ```bash
   git checkout main
   git pull --ff-only origin main
   git merge --ff-only <branch>
   ```

   History on `main` is linear. If the fast-forward fails, because `main` moved, stop and ask the user whether to rebase the branch onto `main`. Do not create a merge commit without asking.

7. **Push.** Run `git push origin main`. If the push is rejected, stop and report. Never force-push.

8. **Delete the branch.** Run `git branch -d <branch>` (lowercase `-d`, so git refuses if the branch is not merged). If `git ls-remote --heads origin <branch>` shows the branch on the remote, also run `git push origin --delete <branch>`.

9. **Report.** Show the commit hash and subject, the pushed range (for example `fa8e4f7..a383d3a`), the deleted branch, the lessons added (or "none"), and any files left uncommitted.
