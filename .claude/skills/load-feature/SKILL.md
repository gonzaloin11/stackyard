---
name: load-feature
description: Load a spec from context/features/ into context/current-feature.md and set it In Progress.
disable-model-invocation: true
argument-hint: <spec file in context/features/>
---

# Load feature

Turns one spec in `context/features/` into the current feature in `context/current-feature.md`. This is step 1 (Document) of the workflow in `context/ai-interaction.md`.

## Steps

1. **Read the spec.** `$ARGUMENTS` names a file in `context/features/`. If it is empty, list that folder and ask which spec to load. Read the spec in full, then every file it references. Done when each reference is read or noted as missing (a spec can point at a file that does not exist).

2. **Record the outgoing feature.** Read `context/current-feature.md`. If its feature has no line under `## History` yet, ask the user what status it ended in, then append a History line for it. Done when the outgoing feature appears in History exactly once.

3. **Rewrite the top sections.** Replace everything above `## History` using the template below. Keep the file's existing heading style and indentation.

4. **Report.** Show the Goals list and any missing reference from step 1.

## Template

```markdown
# Current Feature

<Feature name>: <one sentence on what it delivers>. Spec: `context/features/<file>`.

## Status

In Progress

## Goals

- <one bullet per spec requirement, in spec order>

## Notes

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
