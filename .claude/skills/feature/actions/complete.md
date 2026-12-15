# Complete Action

1. Stage all changes and commit with a descriptive message
2. Switch to main and merge the feature branch (no push yet)
3. Reset current-feature.md:
   - Change H1 back to `# Current Feature`
   - Clear Goals and Notes sections (keep placeholder comments)
   - Add the feature's History entry to the END of History: the technical summary, then an indented sub-bullet
     `   - **For non-technical stakeholders:** ...` with 3-5 plain sentences on what shipped, what users see
     and why it matters, no code names (style: the `non-technical-stakeholder-explanation` skill)
4. If an error was encountered during the feature, add a lesson to `context/lessons.md` (the error and its fix), in that file's format
5. Commit the reset (and `context/lessons.md` if changed): `chore: reset current-feature.md after completing [feature]`
6. Push main to origin ONCE (single push with all changes)
7. Only now, with the branch merged and main pushed, delete the feature branch without asking: locally with
   `git branch -d` (never `-D`), and from origin too if it was ever pushed
8. End the reply with the same "For non-technical stakeholders" text written to History in step 3 