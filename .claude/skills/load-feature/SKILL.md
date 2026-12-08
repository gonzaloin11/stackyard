---
name: load-feature
description: Start a feature from a spec in context/features/: check current-feature.md is clear, review History, check git status, offer a feature branch, then load the spec as In Progress.
disable-model-invocation: true
argument-hint: <spec file in context/features/>
---

# Load feature

Turns one spec in `context/features/` into the current feature in `context/current-feature.md`. This covers steps 1 (Document) and 2 (Branch) of the workflow in `context/ai-interaction.md`.

## Steps

1. **Pick the spec.** `$ARGUMENTS` names a file in `context/features/`. If it is empty, list that folder and ask the user which file they will work with. Read the spec in full, then every file it references. Done when each reference is read or noted as missing (a spec can point at a file that does not exist).

2. **Check that `current-feature.md` is clear.** Read `context/current-feature.md`. It is clear when its Status is Completed (or it holds no feature) and that feature already has a line under `## History`.
   - Status is In Progress: stop and ask the user whether to replace that feature. Replacing active work needs a yes.
   - Status is Completed but the feature has no History line: ask the user what status it ended in, then append a History line for it.

   Done when the outgoing feature appears in History exactly once, or the user chose to keep it.

3. **Review History and lessons.** Read the latest History entries. Find the shipped work this spec builds on: files it extends, setup it relies on, decisions it inherits. Then read the areas of `context/lessons.md` this spec touches (deploy, database, dependencies, ...) and carry each lesson that applies into Notes. Done when each dependency and applicable lesson is listed for the Notes section, or you confirmed there is none.

4. **Check git and offer a branch.** Run `git status --short --branch`. Tell the user the current branch and any uncommitted or untracked files. Then ask whether to create `feature/<feature-slug>` (or `fix/<slug>` for a fix), per `context/ai-interaction.md`. Create it only on a yes, with `git checkout -b`. Uncommitted changes move to the new branch with you; say so. Done when the user answered and, on a yes, `git status` shows the new branch.

5. **Rewrite the top sections.** Replace everything above `## History` using the template below. Status is always `In Progress`. Keep the file's existing heading style and indentation, and leave History untouched apart from step 2.

6. **Report.** Show the current branch, the Goals list, and any missing reference from step 1.

## Template

```markdown
# Current Feature

<Feature name>: <one sentence on what it delivers>. Spec: `context/features/<file>`.

## Status

In Progress

## Goals

- <one bullet per spec requirement, in spec order>

## Notes

- <shipped work this builds on, from step 3, each pointing at the file or History entry>
- <look reference: screenshot path, and "does not have to match exactly" if the spec says so>
- <out of scope: each sibling spec and what it covers>
- <project constraints this feature touches, each pointing at its source doc>
```

Goals carry every requirement in the spec and nothing more. Reword a requirement only to make it checkable, for example "(display only)" becomes "display only, no behavior".

## History line format

```markdown
- **YYYY-MM-DD — <Feature name>** (<Status>): <one sentence on what shipped>.
```

Use today's date. History runs earliest to latest, so append at the end.
