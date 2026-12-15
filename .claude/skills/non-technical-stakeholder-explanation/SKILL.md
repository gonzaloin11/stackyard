---
name: non-technical-stakeholder-explanation
description: Explain any technical thing in plain language for a non-technical stakeholder - architecture, design decisions, UI choices, code, config, functions, utilities, database schema or queries, server actions, API routes, auth, caching, tests, dependencies, build or deploy steps, error messages, review findings, options to choose between. Use when Gonzalo invokes /non-technical-stakeholder-explanation, or asks "explain this for a non-technical stakeholder", "what does X mean in plain English", "I don't understand X", "explain like I'm not a developer".
argument-hint: <thing to explain: a term, file, function, decision, diff, finding or list of options>
---

# Non-technical stakeholder explanation

Turn something technical into an explanation a non-technical stakeholder (a product owner, a manager, a client) can follow, repeat to someone else and make a decision from.

## Input

`$ARGUMENTS` names what to explain. It can be:

- a term or concept ("server actions", "React cache", "Suspense", "JWT session")
- a file, function, utility, component, route or query (`src/lib/db/items.ts`, `getCurrentUserId`)
- config (`next.config.ts`, env vars, `vitest.config.mts`, Vercel settings)
- a database thing (a table, a relation, a migration, a cascade rule, an index)
- a decision, a set of options, a review or audit finding, a diff, an error message
- "this", "the last answer" or nothing: explain the most recent technical content in the conversation

If it is ambiguous which thing is meant, pick the most likely one from the conversation and say in one line which one you explained.

## Before writing

1. Ground it in the real thing. If it names code, config or a schema, read it first (Read, Grep). In a project with context docs (for example `CLAUDE.md`, `context/project-overview.md`, `context/lessons.md`), use them for the why. Never explain from the name alone, and never invent behaviour, numbers or history.
2. Find the job it does for the user or the business. Every explanation hangs on that, not on how it works inside.

## How to write it

Write in plain, full sentences. This overrides any terse or compressed response style that is active in the session (for example caveman mode): the reader is not a developer.

- No jargon without a translation. When a technical word must appear (because the stakeholder will hear it again), give it once with a one-line meaning in brackets, then use it consistently.
- One everyday analogy at most per item, and only if it is accurate (a waiter, a queue at a counter, a filing cabinet, a receipt). Drop it if it distorts.
- Short sentences, active voice, concrete examples from this product ("when you click Save on a new snippet…") rather than abstractions.
- Say what is true now. If something is planned, unbuilt or unverified, say so.
- Keep code identifiers out of the stakeholder text. If the developer needs them, put them in the "Where it lives" line only.

## Output format

For one thing:

**<Name in plain words>**
- **What it is:** one or two sentences.
- **What it does for users:** what someone using the product sees or gets, or "nothing visible: it works behind the scenes to …".
- **Why we do it this way:** the reason, including the alternative we avoided, if there was one.
- **Cost or risk:** what it costs (speed, money, effort, complexity) or what could go wrong, in plain terms. Write "None worth mentioning" if so.
- **How we know it works:** tests, checks or what was verified. Skip if not applicable.
- **Where it lives:** file paths or names, for the developer. One line.

For several things (options, findings, a list of changes): one block per item in the format above, numbered, then a final **In short** line that says which one is recommended or what matters most, and why, in one sentence.

For a decision between options, add to each block:
- **If we pick this:** what changes for users and for the team.

Length: as short as the thing allows. A single term needs only the first three bullets. Don't pad.

## Don'ts

- Don't lecture on general computing (what a server is) unless asked.
- Don't hedge everything; be clear about what is known.
- Don't recommend or change anything beyond explaining, unless asked.
