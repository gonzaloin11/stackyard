---
name: research-create
description: Use when the user wants to create, stage, draft or write a research prompt or research file (the input a research run reads later), before running /research or /research-run. Also for "create-research", "research-create", "stage research on X", "research file for X", "I want to research X in this repo", in an existing repo or a brand-new one.
argument-hint: <topic>
---

# Research Create

Stages a research prompt file: the brief that `/research` (project runner) or `/research-run` (global runner) executes later. This skill writes **only** that brief. It never does the research itself and never touches source code.

A good brief comes from two things the runner can't get on its own: what the codebase already has, and what the user actually decided. So the order is fixed:

**map the codebase → grill the user in rounds → confirm the summary → write the file → hand off.**

No file is written before the user confirms the summary in Step 4. A brief drafted from assumptions is exactly the failure this skill exists to prevent: it silently picks the scope, the output, the deliverable and the user's decisions.

Templates, section rules, the question bank and worked examples are in [reference.md](reference.md). Read it before Step 3.

## Step 1: Locate the topic and the repo

1. Topic = `$ARGUMENTS`. If empty, ask "What do you want researched?" and stop until answered.
2. Find the research folder. Use the first that exists: `context/research/`, `docs/research/`, `research/`. If none exists, propose `context/research/` and ask in Round 1.
3. If the user's instructions (CLAUDE.md, global rules) forbid writing personal docs into this repo, ask where to stage the file instead.
4. Read every existing brief in the research folder: it is the house style. Match its headings, filename suffix and output folder.
5. Decide the repo state:
   - **Existing codebase**: source files exist (`src/`, `app/`, `lib/`, a manifest with dependencies).
   - **Greenfield**: empty repo, or docs only. Skip Step 2 and ask the stack questions from reference.md in Round 1.

## Step 2: Map the codebase (existing repos only)

Facts are your job, never the user's. Gather them before Round 1, in parallel:

- **Project docs**: `CLAUDE.md`, `AGENTS.md`, `README`, `context/*.md` (overview, coding standards, lessons, current feature), and the roadmap entry for the topic, if any.
- **Scanner**: if the repo defines a scanner agent (`.claude/agents/code-scanner.md` or similar), dispatch it scoped to the topic with the inventory prompt below. Otherwise dispatch an `Explore` subagent with the same prompt.
- **Components**: if the topic touches UI and the repo has a `list-components` skill, run it for the relevant subfolder.
- **Prior work**: `docs/` outputs and briefs on the same or neighbouring topics, and `git log --oneline -20 -- <topic paths>`.

Inventory prompt (fill in the topic):

```
Inventory only, no audit findings and no fixes. Topic: <topic>.
Report, with file:line evidence:
1. Code that already exists for this topic (models/schema fields, routes, actions, components, env vars, packages).
2. Code the topic will touch or depend on (auth/session access, validation, error-handling pattern, data layer).
3. What is missing entirely.
4. Conventions the topic must follow (where actions, queries, routes, tests live).
5. Docs or specs that mention the topic, and any referenced path that no longer exists.
Under 400 words.
```

Then post a short **codebase snapshot** (at most 12 lines: exists / missing / conventions / stale paths) before Round 1, so the user sees what the questions are based on.

## Step 3: Grill in rounds

Work the topic as a design tree. Each round asks the whole **frontier**: every decision whose prerequisites are already settled. A question that depends on an answer still open goes to a later round.

Format every round like this:

```
❓ **Q1** - **<title>**: <question, with the options and what the snapshot showed>

➡️ <recommended answer, grounded in the snapshot or project docs>

---

❓ **Q2** - ...
```

Word each question so "yes" accepts the recommendation. Then stop and wait.

- Round 1 always settles: **research kind** (catalog, architecture or plan, see reference.md), **scope in and out**, **output path**, and **who reads the output** (the user, an implementing agent, a stakeholder).
- Later rounds walk the branches for that kind in reference.md's question bank: Include groups, hard facts (prices, limits, versions), external services, Deliverable shape, known pitfalls for Notes, and Sources.
- Never ask what the codebase or docs already answer. State it in the question as a fact and ask only for the decision.
- Push on vague answers. "Make it secure" becomes "which of these 3 risks must the plan cover?".
- Stop when the frontier is empty: every branch visited, nothing silently assumed.

## Step 4: Confirm the shared understanding

Post a summary: title, kind, filename, output path, scope in and out, Include groups (one line each), Deliverable items, Notes (decisions and pitfalls), Sources. Ask: "Is this the brief? Yes writes the file." Changes reopen the matching branch. Write nothing until the answer is yes.

## Step 5: Write the brief

1. Filename `<slug>-research.md` in the research folder, unless the house style differs. If the file exists, show what would change and ask before overwriting.
2. Fill the template in reference.md. Leave out optional sections that have no content.
3. Verify every `@path` in Sources with Glob. Fix or drop any path that does not exist, and say which.
4. The brief asks questions; it does not answer them. Notes hold only decisions the user made in the grill, constraints and known pitfalls, never findings you guessed.

## Step 6: Hand off

Report the file path in one line, then the command to run it:

- If the repo has a project `research` skill: `/research <slug>-research`
- Otherwise: `/research-run <slug>-research`

Do not run the research unless the user asks.

## Red flags: stop and go back

| Thought | Reality |
|---|---|
| "I have enough context to draft it now" | The draft would encode your guesses as the user's decisions. Grill first. |
| "I'll write it and ask if they want changes" | That is the baseline failure. The file waits for Step 4. |
| "Grep is enough, skip the scanner" | Grep finds names. The inventory finds what is missing and what is stale. |
| "I'll ask about the stack" in an existing repo | Read the manifest. Ask only decisions. |
| "I'll put my findings in Notes to help the runner" | Notes = user decisions and pitfalls. Findings belong to the run. |
| "This source path is probably right" | Glob it. Briefs here already cite files that were moved. |
