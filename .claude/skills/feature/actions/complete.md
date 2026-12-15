# Complete Action

1. Stage all changes and commit with a descriptive message
2. Switch to main and merge the feature branch (no push yet)
3. Delete the local feature branch
4. Reset current-feature.md:
   - Change H1 back to `# Current Feature`
   - Clear Goals and Notes sections (keep placeholder comments)
   - Add feature summary to the END of History
5. If an error was encountered during the feature, add a lesson to `context/lessons.md` (the error and its fix), in that file's format
6. Commit the reset (and `context/lessons.md` if changed): `chore: reset current-feature.md after completing [feature]`
7. Push main to origin ONCE (single push with all changes)
8. If feature branch was previously pushed, delete it from origin
9. A brief explanation for non-technical stakeholders to understand what was shipped 