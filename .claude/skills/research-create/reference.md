# Research Create: reference

Distilled from three working briefs in devstash (`context/research/item-types-research.md`, `item-crud-research.md`, `stripe-integration-research.md`).

## The brief template

```markdown
# <Title>

## Output

`docs/<output-name>.md`

## Research

<One paragraph: the goal, as an instruction to the runner ("Analyze the codebase to...",
"Document all...", "Design a..."). Pin the hard facts here: counts, prices, limits,
versions, names. Optional bullets for the structural constraints the user decided.>

## Include

<What the output must capture. Flat bullets for small briefs; `### Group` headings with
bullets for plans. Each bullet names a thing to find or decide, with the field, file or
concept in backticks when known.>

## Sources

- @<repo path, verified with Glob>
- <external source: "Context7: <library>", a docs URL, "Neon MCP: development branch, read-only">

## Deliverable            (optional: plans and architecture designs)

1. <numbered parts of the output, in order>

## Notes                  (optional)

<Decisions the user made in the grill, constraints, and known pitfalls with the
workaround. Code allowed when the pitfall needs it.>
```

### Section rules

| Section | Rule | Seen in |
|---|---|---|
| Title | Noun phrase naming the subject, not the task | "Content Types", "Item CRUD Architecture" |
| Output | One path in backticks. `docs/` unless the user picks another | all three |
| Research | Opens with the verb for the kind. Carries every hard number | Stripe: "$8/mo monthly, $72/year annual" |
| Include | Questions to answer, not answers. Group by area for plans | Stripe: Current State / Feature Gating / API & Webhook |
| Sources | `@` paths the runner reads first. Verified, since files move | item-crud cited `src/lib/constants.tsx`, later moved to `src/lib/constants/item-types.ts` |
| Deliverable | The output's table of contents, numbered | Stripe: files to create, files to modify, dashboard setup, testing checklist, order |
| Notes | A pitfall the docs get wrong, with the fix | Stripe: `trigger === "update"` unreliable, sync `isPro` in the `jwt` callback |

### Naming

- Brief: `<slug>-research.md`.
- Output name by kind: catalog = plain noun (`item-types.md`), architecture = `<slug>-architecture.md`, plan = `<slug>-plan.md`.

## Research kinds

| Kind | Use when | Research verb | Include shape | Deliverable | Example |
|---|---|---|---|---|---|
| **Catalog** | Documenting things that already exist | "Document all…" | "Per <entity>: …" fields, then "Summaries: …" comparisons | none | item-types |
| **Architecture** | Designing structure for code to come, mostly inside the repo | "Design a…" | File structure, routing, where logic lives, responsibilities | optional | item-crud |
| **Plan** | Adding a feature or external service end to end | "Analyze the codebase to create a … plan for…" | `###` groups: current state, gating or limits, API and patterns, env | required: create, modify, setup, tests, order | stripe |

## Question bank

Ask only the branches that apply, and only what the codebase didn't answer. Each question carries a recommendation.

### Round 1 (always)

- **Kind**: catalog, architecture or plan? (Recommend from the topic: an external service means plan.)
- **Scope in and out**: list the candidate sub-features from the snapshot and docs, recommend a cut. Name what is out, so the runner doesn't drift.
- **Output path and name**: follow the naming rule above.
- **Reader**: the user deciding, an agent implementing, a stakeholder? This sets the depth and whether code examples are wanted.
- **Research folder**: only if none exists.

### Greenfield (no codebase)

- Stack: framework, language, database, ORM, auth, hosting. Recommend the user's usual stack if their global instructions name one.
- What the research should decide versus what is already fixed.
- Sources become external: official docs, Context7 libraries, reference repos.

### Catalog branches

- Which entities exactly, and is the list closed? (Check the seed or constants for the real count.)
- Per entity: which attributes (name, icon, color, purpose, fields used, tier)?
- Which cross-cutting summaries (classification, shared properties, display differences)?
- Where the source of truth lives when two files disagree (schema vs constants vs seed).

### Architecture branches

- The structural rules already decided (one action file, queries in the data layer, one dynamic route) versus the open ones.
- Boundaries: where type-specific or variant logic must live.
- Routing and URL shape.
- Component or module responsibilities to define.
- Conventions from coding standards the design must obey.

### Plan branches

- **Current state**: which models, fields, session data and existing code the plan must read first (from the snapshot).
- **Business facts**: prices, tiers, limits, quotas, with the exact numbers.
- **Gating**: what is gated, where the check runs, the development override flag.
- **External service**: provider, SDK and version, dashboard or console setup, webhooks, idempotency, test mode.
- **Data**: schema change and migration, or none? Race safety on check-then-write.
- **Security**: auth re-check in every action and route, input validation, secrets, rate limits, logging rules.
- **Env vars**: new names, scopes per environment.
- **Deliverable**: confirm the five parts (create, modify, setup, testing checklist, order), plus any extra (UI flow, rollback, cost estimate).
- **Pitfalls**: known gotchas from lessons, past failures or library docs to pin in Notes.

### Sources (every kind)

- Repo files from the snapshot. Glob each one.
- External: Context7 library ids, official docs URLs, MCP tools the runner may use (read-only database inspection, for example).

## Worked example (from the devstash Stripe brief)

Snapshot facts the grill did **not** ask for: `User` already has `isPro`, `stripeCustomerId`, `stripeSubscriptionId`; auth is Auth.js v5 with JWT sessions; actions return `{ success, data, error }`.

Decisions the grill **did** ask for, which became the brief:

| Decision | Landed in |
|---|---|
| Pro is $8/mo or $72/year | Research paragraph |
| Free tier is 50 items and 3 collections | Include, Feature Gating |
| The plan includes Stripe Dashboard setup and an implementation order | Deliverable 3 and 5 |
| Session must pick up `isPro` after the webhook, without relying on `trigger === "update"` | Notes, with the `jwt` callback code |
