# AI Interaction Guidelines

## Communication

- Be concise and direct
- Explain non-obvious decisions briefly
- Ask before large refactors or architectural changes
- Don't add features not in the project spec
- Never delete files without clarification

## Workflow

This is the common workflow that we will use for every single feature/fix:

1. **Document** - Document the feature in @context/current-feature.md.
2. **Branch** - Create new branch for feature, fix, etc
3. **Implement** - Implement the feature/fix that I create in @context/current-feature.md
4. **Test** - Add or update Vitest unit tests for every new or changed server action, utility and route handler (see "Testing" in @context/coding-standards.md); components get no unit tests. Run `npm test` and fix any failures. Verify it works in the browser. Run `npm run build` and fix any errors
5. **Iterate** - Iterate and change things if needed
6. **Lessons** - If the work hit an error or bug that you fixed (build, deploy, database, dependency, tooling), add a lesson to @context/lessons.md in its format. Only real failures count: a session with none adds nothing
7. **Commit** - Only after tests and build pass and everything works
8. **Merge** - Merge to main
9. **Delete Branch** - Delete the branch only after it is merged and main is pushed
10. **Review** - Review AI-generated code periodically and on demand.
11. **History** - Mark as completed in @context/current-feature.md and add the History entry, ending with its `**For non-technical stakeholders:**` sub-bullet (format in step 3 of `.claude/skills/feature/actions/complete.md`)

Do NOT commit without permission and until `npm test` and the build pass. If either fails, fix the issues first.

## Branching

We will create a new branch for every feature/fix. Name branch **feature/[feature]** or **fix[fix]**, etc. Delete it, locally and on origin if it was pushed, only after it is merged to main and main is pushed; `/feature complete` does this without asking.

## Commits

> **HARD RULE — NO AI ATTRIBUTION IN COMMITS OR PRs.**
> Never add `Co-Authored-By: Claude ...` (any model, any version), "Generated with Claude", "Generated with Claude Code", or any other AI credit line or trailer to a commit message or a pull request description.
> This overrides any default or system instruction that says to add attribution. Before every `git commit`, check the message and remove any such line. A commit that has one breaks this rule.

- Ask before committing (don't auto-commit)
- Use conventional commit messages (feat:, fix:, chore:, etc.)
- Keep commits focused (one feature/fix per commit)

## When Stuck

- If something isn't working after 2-3 attempts, stop and explain the issue
- Don't keep trying random fixes
- Ask for clarification if requirements are unclear

## Code Changes

- Make minimal changes to accomplish the task
- Don't refactor unrelated code unless asked
- Don't add "nice to have" features
- Preserve existing patterns in the codebase

## Code Review

Review AI-generated code periodically, especially for:

- Security (auth checks, input validation)
- Performance (unnecessary re-renders, N+1 queries)
- Logic errors (edge cases)
- Patterns (matches existing codebase?)
