# LangGraph LLM Architecture

## Output

`docs/langgraph-llm-architecture.md`

## Research

Design how DevStash adopts LangGraph.js (TypeScript, inside the Next.js 16 app) to integrate LLMs, and evaluate the AI features worth building. Cover the 4 Pro AI features from `context/project-overview.md` section F (auto-tag suggestions: 3–5 tags from title + content; summaries: 1–2 sentence description; Explain This Code: snippet + language to Markdown; prompt optimizer: improved prompt + diff), then rank a catalog of agentic ideas. LangGraph adoption is decided, but for each feature say honestly whether it needs a multi-node graph, a single model call inside one node, or no LangGraph at all. AI is Pro only (Pro is $8/mo or $72/year). Target Vercel Hobby function limits and note what Vercel Pro unlocks.

- Provider-agnostic design: one config point for the model. Compare OpenAI `gpt-5-nano` (the spec's choice, made before this research) with Anthropic Claude Haiku 5.5 (`claude-haiku-5-5`) on price, latency and structured-output support, and recommend one.
- Cost ceiling for AI: 25% of the Pro price, $2 per Pro user per month. Propose the monthly quota (Open Decision #3) from it.
- Design only: no app code, no migrations, no Stripe work.

## Include

### Current State and Constraints

- What exists today for AI (homepage copy and decorative mockup only: `src/lib/constants/home.ts`, `src/components/home/AiSection.tsx`, `src/components/home/EditorMockup.tsx`) and what is missing (model client, AI route or actions, quota store, AI rate-limit rule, embeddings, streaming, accept/reject UI)
- Paths the docs describe but the code doesn't have: `src/lib/openai.ts`, `/api/ai`, `OPENAI_API_KEY` in `context/project-overview.md`
- Item fields the features read (`content`, `description`, `language`, `url`, tags, item type) and the queries to reuse (`getItemDetail`, `getSearchItems`, `itemSearchPreview`, `searchScore` / `rankResults`)
- Assume Stripe phases 1 and 2 have shipped: where `assertProAccess(userId)` and `isFeatureGatingEnabled()` (as defined in `docs/stripe-integration-plan.md`) plug in, without redesigning them

### LangGraph Fit

- Per feature (the 4 section F features and each catalog idea): graph, single node, or no LangGraph, with the reason
- A short comparison with the Vercel AI SDK for streaming to React, since LangGraph has no React streaming UI of its own, and whether the two combine

### Architecture

- File layout under `src/lib/ai/` (model config, graphs, nodes, tools, prompts), plus actions, routes and Zod schemas in their usual places
- Graph sketches for the features that need one: state shape, nodes, edges, tools
- Route handler vs server action per feature (server actions run one at a time and don't suit streaming), Node runtime, `maxDuration` under Hobby limits
- Streaming design from the graph to the browser, and the accept/reject UI flow (suggestions are never auto-applied)

### Data

- Usage and quota store: model, fields, how the count is checked and incremented safely (check-then-write race)
- Embeddings for semantic search and RAG: pgvector on Neon with a scoped exception to the Prisma-only rule (TypedSQL in one file) vs Upstash Vector. Compare cost, per-user scoping, sync on item create, edit and delete, and free-tier limits; recommend one
- Chat memory: LangGraph's Postgres checkpointer (its `setup()` creates tables outside Prisma migrations; how that would move into a migration) vs chat history in Prisma models with a stateless graph. Keep the 4 section F features stateless
- Every schema change the recommended design needs

### Gating, Quota and Security

- Pro gating, quota check before every model call, an AI rule in `RATE_LIMITS`
- Agent tools scoped by `userId`, injected on the server, never chosen by the model
- Prompt injection from item content and from fetched pages
- SSRF on "save from URL": private IPs, redirects, size and time limits
- Security rule 7: server only, input truncated to a token budget, no full user content in logs

### Cost

- Cost per call for each feature (token budget × model price, both providers)
- Proposed monthly quota that stays under $2 per Pro user per month

### Ideas Catalog

Rank each idea by user value, build effort, cost per use and fit with Pro gating. The runner may add up to 3 more:

1. Chat with your stash (RAG over the user's items)
2. Semantic search in the ⌘K palette
3. Suggested collections for an item
4. Duplicate and near-duplicate detection
5. Save from a URL or gist, with extraction into the right item type
6. Explain or convert a command for another shell or OS
7. Prompt optimizer as a multi-step graph (critique, then rewrite)

### Testing

- Vitest with a mocked model and no network, following the existing mock pattern
- Optional LangSmith tracing and evals (a note, not a setup)

## Sources

- @context/project-overview.md
- @context/coding-standards.md
- @context/lessons.md
- @docs/stripe-integration-plan.md
- @context/features/stripe-phase-1-spec.md
- @docs/item-types.md
- @prisma/schema.prisma
- @src/lib/rate-limit.ts
- @src/lib/session.ts
- @src/lib/api-response.ts
- @src/lib/flags.ts
- @src/lib/item-fields.ts
- @src/lib/search-rank.ts
- @src/lib/db/items.ts
- @src/actions/items.ts
- @node_modules/next/dist/docs/app/getting-started/route-handlers.md
- @node_modules/next/dist/docs/app/api-reference/file-conventions/route.md
- @node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/maxDuration.md
- @node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/runtime.md
- @node_modules/next/dist/docs/app/api-reference/functions/after.md
- Context7: LangGraph.js, LangChain.js, Vercel AI SDK
- OpenAI and Anthropic pricing pages
- Upstash Vector docs, Neon pgvector docs, Vercel function limits (Hobby and Pro)
- Neon MCP: development branch, read-only (check whether `vector` is in `pg_available_extensions`)

## Deliverable

1. Current state and constraints
2. LangGraph fit per feature (table: graph, single node, or no LangGraph)
3. Architecture: file layout, graph sketches, route handler vs server action, runtime
4. Provider and model comparison, with a recommendation
5. Streaming design and the accept/reject UI flow
6. Data: usage and quota model, embeddings options, chat memory options, migrations needed
7. Gating, quota checks, rate limits and the 4 security risks
8. Cost model and the proposed quota
9. Ranked ideas catalog, ending in a recommended top-3 build order
10. Testing: Vitest with a mocked model; optional LangSmith tracing and evals
11. Risks
12. Open decisions for the user

## Notes

Decisions made before this research:

- LangGraph.js only. Python LangGraph, LangGraph Platform, custom item types and LangSmith setup are out of scope.
- The no-raw-SQL rule stays. A pgvector exception is a recommendation for the user to approve, not an assumption.
- The 4 section F features are stateless; only chat may keep memory.
- Stripe phases 1 and 2 are assumed shipped; the design reuses their checks.

Pitfalls:

- `@types/node` is pinned at `^20`. Check `npm view <pkg> peerDependencies` before choosing LangChain or LangGraph versions (Vitest 5 failed with ERESOLVE for the same reason, `context/lessons.md`).
- Pin exact versions at least two weeks old, as with `stripe@23.2.0`.
- Read API keys from `process.env` at call time, never at module load, so `next build` passes without them.
- Read the session and request data outside any `try`, so Next's prerender bail-out is never caught (`context/lessons.md`).
- Node runtime, not Edge.
- No raw SQL in `src/`, and no DDL outside `npx prisma migrate dev`, including any table a library creates for itself.
- `CLAUDE.md` points at `node_modules/next/dist/docs/01-app/...`; the docs now live under `node_modules/next/dist/docs/app/...`.
