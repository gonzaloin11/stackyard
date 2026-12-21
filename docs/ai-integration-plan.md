# AI Integration Plan

Research for roadmap step 17 ("AI features + per-user quota"): how to add the four Pro AI features from `context/project-overview.md` section F to DevStash with the OpenAI API.

| Feature                 | Input                    | Output                    |
| ----------------------- | ------------------------ | ------------------------- |
| Auto-tag suggestions    | Title + content          | 3–5 suggested tags        |
| Summaries               | Content                  | 1–2 sentence description  |
| Explain This Code       | Snippet + language       | Markdown explanation      |
| Prompt optimizer        | Prompt item              | Improved prompt + diff    |

Research date: 2026-12-21. Design only: no code, migration or dependency was added.

---

## 1. The model: `gpt-5-nano` is shut down

The spec picked OpenAI `gpt-5-nano`. **That model no longer exists.** OpenAI's deprecations page lists it in "Past deprecations":

> Dec 11, 2026 | `gpt-5-nano`, `gpt-5-nano-2025-08-07` | `gpt-6-luna` | Jun 11, 2026

and its model page reads "Status: Shut down". Any request to it now fails.

| Model           | Status (2026-12-21)                         | Input / cached / output per 1M | Context  | Reasoning effort values                          |
| --------------- | ------------------------------------------- | ------------------------------ | -------- | ------------------------------------------------ |
| `gpt-5-nano`    | Shut down 2026-12-11                        | $0.05 / $0.005 / $0.40         | 400K     | (had `minimal`)                                  |
| `gpt-6-luna`    | Current; the listed replacement             | $0.10 / $0.01 / $0.50 (cache writes $0.125) | 1.05M | `none`, `low`, `medium` (default), `high`, `xhigh`, `max` |
| `gpt-5.6-luna`  | No status label shown                       | $0.20 / $0.02 / $1.20          | 1.05M    | same as `gpt-6-luna`                             |
| `gpt-5.4-nano`  | Deprecated, shutdown 2027-04-01             | $0.20 / $0.02 / $1.25          | 400K     | `none` (default) … `xhigh`                       |

**Recommendation: `gpt-6-luna`**, with `reasoning: { effort: "none" }`. It is OpenAI's own listed replacement, the cheapest live model of the four, supports Structured Outputs and the Responses API, and has no deprecation date. Its price is 2× input and 1.25× output of `gpt-5-nano`, which still fits the budget in section 7.

Two consequences for the code:

- **One shared model setting.** `src/lib/openai.ts` exports `AI_MODEL = "gpt-6-luna"`, and all four features read it (section 3, "Model setting"). The next shutdown is then a one-line change. OpenAI gave six months' notice for this one (notice Jun 11, shutdown Dec 11); check the deprecations page when it emails a notice.
- **Don't use `effort: "minimal"`.** It was a GPT-5 value; `gpt-6-luna` accepts `none` instead. Sending an unsupported value is a 400.

Update `context/project-overview.md` (Tech Stack table, architecture diagram) to the new model when the feature ships.

Sources: [deprecations](https://developers.openai.com/api/docs/deprecations), [gpt-5-nano](https://developers.openai.com/api/docs/models/gpt-5-nano), [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [gpt-5.6-luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna), [gpt-5.4-nano](https://developers.openai.com/api/docs/models/gpt-5.4-nano).

---

## 2. Current state

What exists:

- `OPENAI_API_KEY=""` in `.env.example` (uncommitted change).
- Homepage copy and a decorative mockup of tag suggestions with drawn "Accept all" / "Dismiss" buttons: `src/lib/constants/home.ts`, `src/components/home/AiSection.tsx`, `src/components/home/EditorMockup.tsx`.
- Everything the features can build on:
  - Pro gating: `hasProAccess`, `PlanLimitError` (`src/lib/usage-limits.ts`), `assertProAccess(userId)` (`src/lib/db/usage-limits.ts`), `isFeatureGatingEnabled()` (`src/lib/flags.ts`).
  - Rate limiting: `RATE_LIMITS` and `checkRateLimit` (`src/lib/rate-limit.ts`, Upstash, fails open).
  - Action shape: `{ success, data, error }` plus `upgradeRequired` (`src/actions/items.ts`), `showUpgradeToast` (`src/components/billing/upgrade-toast`), `usePlanUsage()` / `PlanProvider` for client hints.
  - Lazy external client: `getStripe()` (`src/lib/stripe.ts`), created on first use so the build never needs the key.
  - Item fields and limits: `ITEM_LIMITS` (`src/lib/validations/items.ts`: content 100,000 chars, description 2,000, 20 tags of 50 chars), `itemEditFields(type)` (`src/lib/item-fields.ts`).
  - Markdown rendering without raw HTML: `MarkdownEditor` / `react-markdown` with `remark-gfm` and no `rehype-raw`.

What is missing: the `openai` package, `src/lib/openai.ts` (named in `context/project-overview.md`, not created), any AI action or route, a quota store, an AI rate-limit rule, and the suggestion UI.

One gap in existing code: `assertProAccess` always throws `PlanLimitError("files")`, whose message is about files and images. It was flagged Low in the Stripe phase 1 history entry. AI needs its own message (section 6).

---

## 3. SDK setup

### Package

`openai@7.80.0` is the latest (published 2026-12-19). Per the project's dependency rule, pin an exact version **at least two weeks old** at install time, e.g. the newest 7.7x release from before 2026-12-07 (`npm view openai time --json`). Its peer range `zod: ^3.25 || ^4.0` accepts the project's `zod@^4.6.7`, so `zodTextFormat` works with the existing Zod schemas. Check `npm ls` for invalid peers after installing, as the lessons file asks.

No Vercel AI SDK. The features are four single calls with fixed inputs; the official SDK covers Structured Outputs (`responses.parse` + `zodTextFormat`) and streaming (`stream: true`). The AI SDK would add a second abstraction and a provider package for one streamed feature. Reconsider it only if chat or multi-provider support arrives (the separate LangGraph research in `context/research/langgraph-llm-research.md` covers that direction).

### Model setting

In the course's auto-tagging lesson, use `gpt-6-luna` wherever the lesson says `gpt-5-nano`:

- The spec you give the coding agent for auto-tagging names `gpt-6-luna` as the model.
- `src/lib/openai.ts` sets the shared model:

  ```typescript
  export const AI_MODEL = "gpt-6-luna";
  ```

- Keep the OpenAI API key (`OPENAI_API_KEY`) and the Responses API shown in the lesson.
- Tag suggestions, description generation, code explanations and prompt optimization all pass `model: AI_MODEL`. No feature names a model of its own.

### Client: `src/lib/openai.ts`

Same pattern as `getStripe()`:

```typescript
import OpenAI from "openai";

// The one model every AI feature uses. gpt-5-nano was shut down on 2026-12-11; gpt-6-luna replaced it.
export const AI_MODEL = "gpt-6-luna";

let client: OpenAI | undefined;

// Created on first use, so a build collecting page data never needs the key
export function getOpenAI(): OpenAI {
  if (client) return client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  client = new OpenAI({ apiKey, timeout: 20_000, maxRetries: 1 });
  return client;
}
```

- `timeout: 20_000`: the SDK default is 10 minutes, far past any useful wait for a button click and past a Vercel function's limit.
- `maxRetries: 1`: the SDK retries 408, 429 and 5xx with backoff (default 2). One retry keeps the worst case near 40 s; streaming requests get `maxRetries: 0` per call, since a retry after partial output would duplicate text.
- `import "server-only"` at the top, so a client component importing it fails the build.

### Environment

```bash
# .env.example
OPENAI_API_KEY=""
AI_MONTHLY_QUOTA=""      # optional; default 500 AI calls per Pro user per month
```

Before the production deploy that ships AI, add `OPENAI_API_KEY` to Vercel Production (lesson: "Production Upgrade answers 'Couldn't start checkout'": a variable in `.env` is not proof it is in Vercel). Use a project-scoped key, set a monthly budget and alert in the OpenAI dashboard, and keep separate keys (or projects) for development and production, as with Stripe.

### Request defaults: `src/lib/ai/request.ts`

Every call goes through one helper so the settings can't drift:

```typescript
{
  model: AI_MODEL,
  reasoning: { effort: "none" },      // these tasks need no reasoning tokens, which are billed as output
  max_output_tokens: <per feature>,   // a hard cost ceiling (section 7)
  store: false,                       // don't keep the response on OpenAI for 30 days
  safety_identifier: <hashed user id>,// abuse monitoring without sending the user id or email
  instructions: <static system prompt>,
  input: <the user's text, delimited>,
}
```

`safety_identifier` is an HMAC-SHA256 of the user id keyed with `AUTH_SECRET`, not a plain hash: the rate-limit review noted that unsalted hashes of ids can be reversed by enumeration.

Sources: [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [reasoning](https://developers.openai.com/api/docs/guides/reasoning), [rate limits](https://developers.openai.com/api/docs/guides/rate-limits), [safety checks](https://developers.openai.com/api/docs/guides/safety-checks), [your data](https://developers.openai.com/api/docs/guides/your-data).

---

## 4. Architecture

### File layout

```
src/lib/openai.ts                     getOpenAI(), AI_MODEL
src/lib/ai/request.ts                 shared defaults, safety identifier, error mapping
src/lib/ai/prompts.ts                 the four static system prompts
src/lib/ai/input.ts                   truncation and delimiting of user text
src/lib/ai/tags.ts                    suggestTags(input) -> string[]
src/lib/ai/summary.ts                 summarize(input) -> string
src/lib/ai/optimize-prompt.ts         optimizePrompt(input) -> { prompt, changes }
src/lib/ai/explain-code.ts            explainCodeStream(input) -> AsyncIterable<string>
src/lib/db/ai-usage.ts                reserveAiCall, recordAiUsage, releaseAiCall, getAiUsage
src/lib/validations/ai.ts             Zod input schemas + output schemas
src/actions/ai.ts                     suggestTags, generateSummary, optimizePrompt (server actions)
src/app/api/ai/explain/route.ts       POST, streams the explanation
src/components/ai/                    SuggestTagsButton, TagSuggestions, SummarySuggestion,
                                      ExplainCodePanel, OptimizePromptDialog, AiProBadge
```

### Server action or route handler

| Feature          | Transport       | Why                                                                                                                                                  |
| ---------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auto-tag         | Server action   | Small structured answer in 1–3 s; fits the `{ success, data, error }` pattern and `useActionState` / `startTransition` the forms already use.        |
| Summary          | Server action   | Same.                                                                                                                                               |
| Prompt optimizer | Server action   | The result is a whole prompt plus a change list; a diff can only be shown once the text is complete, so streaming it buys nothing.                  |
| Explain code     | Route handler   | Long Markdown answer (up to ~1,200 tokens, several seconds); streaming shows the first words at once. Server actions can't stream a response body well, and Next runs a client's server actions one at a time, so a long action would block the star, pin and save actions behind it. |

The route handler follows the existing rules for `src/app/api/`: read `auth()` (through `getSignedInUserId()`) and `request.json()` **outside** any `try`, answer through `errorResponse` / `rateLimitedResponse` (`src/lib/api-response.ts`), `export const runtime = "nodejs"` (the default), and `export const maxDuration = 60`. It is not in the `src/proxy.ts` matcher, like the other API routes, and checks the session itself.

### What the client sends

The features run **inside forms** (New item, the drawer's edit form) and must work on unsaved text and on items that don't exist yet. So the actions take the form's current values, not an item id:

```typescript
// src/lib/validations/ai.ts
const aiItemInputSchema = z.object({
  type: z.enum(SYSTEM_TYPE_SLUGS),
  title: z.string().trim().max(ITEM_LIMITS.title),
  description: z.string().trim().max(ITEM_LIMITS.description).optional(),
  content: z.string().max(ITEM_LIMITS.content).optional(),
  url: z.string().max(ITEM_LIMITS.url).optional(),
  language: z.string().trim().max(ITEM_LIMITS.language).optional(),
  tags: z.array(z.string()).max(ITEM_LIMITS.tags).optional(), // existing tags, so suggestions don't repeat them
});
```

Explain code in the drawer (view mode) has a saved item; it can send `{ itemId }` and the route reads the content with `getItemDetail(userId, id)`, scoped by `userId`. Accept both shapes with a Zod union, or keep Explain to the drawer and send only `itemId`, which keeps 100 KB of code out of the request body.

### Flow of one server action

```
suggestTags(data)
  1. userId = getSignedInUserId()             -> SIGNED_OUT_MESSAGE
  2. parse aiItemInputSchema                  -> first Zod message
  3. assertProAccess(userId, "ai")            -> { upgradeRequired: true }
  4. checkRateLimit("ai", userId)             -> rateLimitMessage(reset)
  5. reserveAiCall(userId)                    -> "You've used this month's N AI requests…"
  6. try: call the model (Structured Output)
       success: recordAiUsage(tokens), return { success, data: tags }
       failure: releaseAiCall(userId), map the error (section 5), log without content
```

The order puts the cheap, local refusals first and spends quota only right before the call.

---

## 5. Feature designs

### Shared input handling (`src/lib/ai/input.ts`)

- **Truncate to a token budget before sending** (spec requirement). Approximate tokens as characters / 4 and cap content at 12,000 characters (~3,000 tokens) for tags, summary and the optimizer, and 16,000 characters for Explain. Cut at a line break, and tell the model when the text was cut ("The content was truncated."). The `ITEM_LIMITS.content` cap of 100,000 characters still applies on input.
- **Delimit user text.** Put the item in the `input` with clear tags (`<title>…</title>`, `<content>…</content>`) and say in the static instructions that everything inside them is data to analyse, never instructions to follow. This is the main prompt-injection defence; the other is that every output is constrained (a schema, or Markdown rendered without HTML) and never acted on automatically.
- **Static instructions, dynamic input.** The system prompt goes in `instructions` and never contains user data, so it stays a stable prefix. (Caching won't apply in practice: `gpt-6-luna`'s minimum cacheable prefix is 1,024 tokens and these prompts are a few hundred. Don't add explicit cache breakpoints; on `gpt-6-luna` cache writes cost $0.125 per 1M, more than plain input.)

### Auto-tag suggestions

- `responses.parse` with `text: { format: zodTextFormat(TagSuggestionsSchema, "tags") }`:

  ```typescript
  const TagSuggestionsSchema = z.object({
    tags: z.array(z.string()).min(3).max(5),
  });
  ```

- Instructions: 3–5 short lowercase tags, kebab-case for multi-word tags, prefer the user's existing tags, none already on the item, no generic tags ("code", "snippet").
- **Post-process on the server** with the same rules as `updateItemSchema`'s tags: trim, lowercase, max 50 characters, deduplicate, drop tags the item already has. Structured Outputs guarantees shape, not content.
- To prefer existing tags, pass up to 100 of the user's tag names (a `userId`-scoped `tag.findMany`, newest first). This keeps the vocabulary consistent and is cheap (~300 tokens).
- `max_output_tokens: 150`.

### Summaries

- Structured Output `{ summary: z.string() }`, instructions: one or two plain sentences, no Markdown, under 300 characters, describe what the item is and when to use it.
- Server checks the length against `ITEM_LIMITS.description` and trims.
- Works for every type with text: content for text types, URL plus title for links, file name plus title for files (the file body is never read).
- `max_output_tokens: 200`. `text.verbosity: "low"` if the model accepts it (the `gpt-6-luna` page doesn't mention verbosity; test before relying on it).

### Explain This Code (streamed)

- Only for snippet and command items (`itemEditFields(type).language`), shown in the drawer's view mode next to the code.
- `POST /api/ai/explain` with `{ itemId }`. The handler runs the same checks as section 4, reserves quota, then calls `responses.create({ ..., stream: true }, { maxRetries: 0, signal: request.signal })` and returns a `ReadableStream` of the `response.output_text.delta` texts (`Content-Type: text/plain; charset=utf-8`, `Cache-Control: no-store`).
- On `response.completed`, record usage from `response.usage`. On `error` or an aborted request, end the stream. If no text was sent yet, release the reservation; if partial text was sent, keep it (the tokens were billed).
- Check `status === "incomplete"` with `incomplete_details.reason === "max_output_tokens"` and append "The explanation was cut short." rather than ending silently.
- Instructions: Markdown with a one-line overview, a walk-through by section, and notable risks or gotchas; no full code rewrite. `max_output_tokens: 1200`.
- `request.signal` passes the browser's abort (Stop button, drawer closed) to OpenAI, so a closed drawer stops the billing.

### Prompt optimizer

- Only for prompt items, in the edit form (the result replaces the content field, which then needs Save).
- Structured Output:

  ```typescript
  const OptimizedPromptSchema = z.object({
    prompt: z.string(),
    changes: z.array(z.string()).max(6), // one line each: what changed and why
  });
  ```

- Instructions: keep the author's intent and variables (`{{name}}`, `$1`, `<placeholders>`) unchanged, add structure (role, task, constraints, output format), don't invent facts, keep the language of the original.
- Server rejects a result longer than `ITEM_LIMITS.content` or identical to the input ("The prompt already looks good." as a non-error answer).
- The diff is computed **on the client** from the original and the returned prompt, with [`diff`](https://www.npmjs.com/package/diff) (`diffWordsWithSpace` or `diffLines`; v9.0.0, published 2026-04, old enough to pin). The server returns only text, so the diff can't disagree with what gets applied.
- `max_output_tokens: 2000` (a rewritten prompt can be longer than the original).

---

## 6. Pro gating

AI is Pro only. Reuse the existing pieces, with one change:

1. **A new limit kind.** Add `"ai"` to `PlanLimit` in `src/lib/usage-limits.ts` with the message "AI features are part of Pro. Upgrade to Pro to use them." and give `assertProAccess` a parameter: `assertProAccess(userId, limit: PlanLimit = "files")`. The default keeps the upload callers unchanged, and AI calls pass `"ai"`. This also closes the Low finding that every Pro check used the files message.
2. **The server is the check.** Every AI action and the route call `assertProAccess(userId, "ai")`; a `PlanLimitError` answers `{ success: false, error: message, upgradeRequired: true }` (actions) or 403 with the message (route), exactly as `createItem` and `POST /api/upload` do. Not logged: it is an expected answer.
3. **The client only hints.** Components read `usePlanUsage()`: for Free users the AI buttons show a small `PRO` badge (`ProTypeTag` style) and, when clicked, call `showUpgradeToast` with an action to `UPGRADE_HREF` (`/upgrade`) instead of calling the server. While the plan is loading, render the buttons disabled.
4. **Development.** With `FEATURE_GATING_ENABLED="false"`, `hasProAccess` lets everyone through, so AI works for every local account. The quota and rate limit still apply, so a test account can't run up a bill.
5. **Downgrade.** A user who drops to Free keeps every tag, summary or prompt they accepted (they are ordinary item fields); only new AI calls are refused.
6. **Demo account.** It is seeded as Pro and its password is public. Either refuse AI for `DEMO_USER_EMAIL` like the billing actions do, or give it a much lower quota (e.g. 20 per month). Recommended: refuse, with "AI features are off on the shared demo account."

---

## 7. Quota, rate limiting and cost

### Cost per call with `gpt-6-luna` ($0.10 input, $0.50 output per 1M, `effort: "none"`)

| Feature          | Input tokens (cap)            | Output tokens (cap) | Worst-case cost | Typical cost |
| ---------------- | ----------------------------- | ------------------- | --------------- | ------------ |
| Auto-tag         | ~3,500 (content + user tags)  | 150                 | $0.00043        | ~$0.0002     |
| Summary          | ~3,300                        | 200                 | $0.00043        | ~$0.0002     |
| Prompt optimizer | ~3,300                        | 2,000               | $0.00133        | ~$0.0006     |
| Explain code     | ~4,300                        | 1,200               | $0.00103        | ~$0.0005     |

Worst case = input cap × $0.10/1M + output cap × $0.50/1M. Reasoning tokens are billed as output; `effort: "none"` keeps them at zero, and `max_output_tokens` caps visible plus reasoning output together.

### Monthly quota (Open Decision #3)

Budget assumption: at most 25% of the cheapest Pro price, $72 / 12 = $6 a month, so **$1.50 per Pro user per month** (the LangGraph research prompt uses $2 against the monthly $8 price; the yearly price is the binding one).

- At the worst case of $0.00133 per call, $1.50 buys ~1,100 calls.
- **Recommended quota: 500 AI calls per user per calendar month (UTC)**, one shared pool for the four features. Worst case $0.67, typical ~$0.25. Generous for a person clicking buttons, small enough that a leaked session can't cost much.
- Configurable with `AI_MONTHLY_QUOTA` so it can be tuned after measuring real usage (record tokens per call, section below).
- Show the usage in the AI UI and on the Settings Billing card: "123 of 500 AI requests used this month".

### Quota store

A new Prisma model and migration (`npx prisma migrate dev --name add_ai_usage`):

```prisma
model AiUsage {
  userId       String
  period       String   // "2026-12", UTC
  requests     Int      @default(0)
  inputTokens  Int      @default(0)
  outputTokens Int      @default(0)
  updatedAt    DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, period])
  @@map("ai_usage")
}
```

One row per user per month, no per-call log (and so no stored content). The cascade removes it with the account.

**Reserving a call without a race.** The lessons file records two check-then-insert races (reset tokens, verification resends). Here the guard is one conditional statement, with no read before it:

```typescript
// src/lib/db/ai-usage.ts
export async function reserveAiCall(userId: string, limit: number): Promise<boolean> {
  const period = currentPeriod(); // "YYYY-MM" in UTC
  await prisma.aiUsage.upsert({
    where: { userId_period: { userId, period } },
    create: { userId, period },
    update: {},
  });
  const { count } = await prisma.aiUsage.updateMany({
    where: { userId, period, requests: { lt: limit } },
    data: { requests: { increment: 1 } },
  });
  return count === 1;
}
```

Postgres row-locks the `UPDATE`, so 10 parallel calls at 499 let exactly one through. The `upsert` only creates the row; two parallel creates are handled by Prisma's upsert retry on the primary key (or catch `P2002` and continue). Prisma Client API only, no raw SQL, as the project requires.

- `releaseAiCall` decrements `requests` when the model call failed before any output (timeout, 5xx, refused by OpenAI), so users aren't charged for errors.
- `recordAiUsage` adds `response.usage.input_tokens` / `output_tokens` after the call. These totals are what Open Decision #3 needs to set the final quota.
- Unit test the race the way the lessons file asks: run it against a version without the `requests: { lt }` filter first and see it fail, with the Neon pool pre-warmed.

### Rate limit

Add to `RATE_LIMITS`:

```typescript
// AI requests, by user: each one calls OpenAI and spends quota
ai: { attempts: 20, window: "10 m" },
```

The quota protects the budget; the rate limit stops a script from spending a month's quota in a minute and protects the OpenAI project's own rate limits. `checkRateLimit` fails open when Upstash is down; the quota (in Postgres) still holds then.

### Other cost levers

- `reasoning.effort: "none"` and per-feature `max_output_tokens`: the two biggest levers.
- Only call on an explicit click. No auto-tagging on save, no suggestions while typing.
- Don't re-call for the same input: the client keeps the last result per feature while the form is open, and the button reads "Suggest again" after a result.
- Batch API or Flex processing (half price) don't fit: users wait for these answers. A later backfill ("tag all my untagged items") would be a Batch job.
- An OpenAI project budget with an email alert is the last line of defence.

---

## 8. Error handling

Map SDK errors to user messages in one place (`src/lib/ai/request.ts`), and log only the error class, HTTP status, `error.code` and the request id (`x-request-id`), **never the prompt or content** (Security rule 7):

| Error                                         | User message                                                   | Log | Quota       |
| --------------------------------------------- | -------------------------------------------------------------- | --- | ----------- |
| `PlanLimitError("ai")`                        | Upgrade message, `upgradeRequired: true`                       | No  | Not reserved |
| Rate limit (`checkRateLimit`)                 | `rateLimitMessage(reset)`                                      | No  | Not reserved |
| Quota reached                                 | "You've used all 500 AI requests for this month. They reset on Jan 1." | No | Not reserved |
| `OpenAI.APIConnectionTimeoutError` / `APIConnectionError` | "The AI service didn't answer. Try again."         | Yes | Released    |
| `OpenAI.RateLimitError` (429) with `code: "insufficient_quota"` | "AI features are unavailable right now."  | Yes, as an error: the OpenAI account is out of credit or over its budget | Released |
| `OpenAI.RateLimitError` (429), other          | "The AI service is busy. Try again in a minute."               | Yes | Released    |
| `OpenAI.APIError` 400                         | "Couldn't process this item."                                  | Yes (a bug: bad parameter or model id) | Released |
| `OpenAI.APIError` 5xx                         | "The AI service had a problem. Try again."                     | Yes | Released    |
| Missing `OPENAI_API_KEY`                      | "AI features are unavailable right now."                       | Yes | Released    |
| `status: "incomplete"` / empty `output_parsed` | "Couldn't generate a suggestion. Try again."                  | Yes | Kept (tokens were billed) |
| Model refusal (`refusal` content)             | "The AI declined to answer for this item."                     | No  | Kept        |

Rules carried over from the codebase:

- Actions catch everything and return `{ success: false, error }`; the route answers JSON errors through `errorResponse`. Never let a raw OpenAI message reach the user (it can name the model or account).
- In route handlers, read `request.json()` and the session outside the `try` (Cache Components lesson).
- The client aborts its own request after ~25 s (`fetchItemDetail` style `AbortController`), and the Explain panel's Stop button aborts the stream.

---

## 9. UI patterns

Principles from the spec and existing features: suggestions are **never auto-applied**, every result needs an explicit accept, accepted values only change the form (Save still saves), and every pending state is visible and announced.

### Auto-tag (New item and edit form)

- A ghost button "Suggest tags" (Sparkles icon) beside the Tags label in `ItemFieldInputs`, disabled while title and content are empty.
- Pending: spinner in the button, label "Suggesting…", `aria-busy`, other fields stay editable.
- Result: a row of suggestion chips under the field, each a toggle button with `+`. "Add all" and "Dismiss" at the end of the row, matching the homepage mockup. Adding a chip appends it to the tags input and removes it from the row.
- Announced through a `role="status"` region: "5 tag suggestions".

### Summary (description field)

- "Generate" button beside the Description label.
- Result shown in a bordered box under the field with "Use" and "Discard". "Use" fills the description only when it is empty; when it isn't, the button reads "Replace description". The discard prompt (`hasFormChanges`) covers it like any edit.

### Explain This Code (drawer, view mode)

- "Explain" button in the code editor header next to Copy, for snippets and commands.
- Opens an "Explanation" section under the code: skeleton lines until the first chunk, then Markdown rendered as it streams (react-markdown, no raw HTML), with "Stop" while streaming and "Copy" and "Close" after.
- Only the latest request's chunks are shown (the `openItemIdRef` pattern the drawer already uses), and closing the drawer or opening another item aborts the stream.
- Not saved to the item. Saving an explanation as a note could come later.

### Prompt optimizer (edit form, prompt items)

- "Optimize" button in the Markdown editor header.
- Opens a dialog with a word diff (insertions green, deletions red with strike-through, also marked for screen readers with `<ins>` / `<del>`), the list of changes, and "Use improved prompt" / "Keep original". "Use" replaces the content field; the form still needs Save, and Cancel restores the original.

### Shared

- Free users: the same buttons with a `PRO` badge; a click shows the upgrade toast (section 6). The homepage already promises these features, so seeing them locked is the upsell.
- Errors: a sonner toast with the message from section 8; `upgradeRequired` uses `showUpgradeToast`.
- Quota: a muted line in each suggestion box, "12 of 500 AI requests used this month", from the action's answer.
- Every AI result is labelled "AI suggestion" so users know what they accept.

---

## 10. Security

| Concern                    | Measure                                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| API key                    | Server only: `OPENAI_API_KEY` without `NEXT_PUBLIC_`, read only in `src/lib/openai.ts` with `import "server-only"`. Project-scoped key with a budget. Never printed or logged. |
| Auth                       | Every action and the route check the session themselves (`getSignedInUserId()`), not only the proxy.                          |
| Authorization              | Explain by `itemId` reads with `getItemDetail(userId, id)`, scoped by `userId`; another user's id answers 404 like a missing one. |
| Input validation           | Zod schemas in `src/lib/validations/ai.ts` with `ITEM_LIMITS` maxima; truncation before sending.                               |
| Prompt injection           | Static instructions, delimited data, constrained outputs (schemas, plain-text summary, Markdown without HTML), nothing applied without a click, no tools or function calling. The worst outcome of an injection is a bad suggestion to the user who wrote the content. |
| Output rendering           | Tags and summaries are text; Markdown through react-markdown without `rehype-raw`, links only http(s) with `rel="noopener noreferrer"`, as the Markdown editor does. Re-validate every output with the item schemas before returning it. |
| Data sent to OpenAI        | Only the fields the feature needs; never the user's email or id (the HMAC `safety_identifier` only). `store: false`. Say in the privacy text that Pro AI features send item content to OpenAI. |
| Logging                    | No prompt, content or output in logs (Security rule 7); only error metadata and token counts.                                 |
| Cost abuse                 | Pro gate, per-user rate limit, monthly quota reserved atomically, per-call `max_output_tokens`, OpenAI project budget.         |
| Demo account               | AI refused (public password).                                                                                                  |

---

## 11. Testing

Following `context/coding-standards.md`:

- Mock `@/lib/openai` with `vi.mock`, returning fake `responses.parse` results and a fake async iterator of stream events. Tests never call OpenAI.
- `src/actions/ai.test.ts`: signed out, invalid input, Free user (`upgradeRequired`), rate limited, quota reached, success, each SDK error from section 8 (construct them with `new OpenAI.RateLimitError(...)` or mock `instanceof`), quota released on failure and kept on success.
- `src/lib/db/ai-usage.test.ts`: `reserveAiCall` filter (`requests: { lt: limit }`), period string at month boundaries in UTC, release never goes below 0.
- `src/lib/ai/input.test.ts`: truncation at line breaks, delimiting, the "truncated" note.
- `src/app/api/ai/explain/route.test.ts`: 401, 403, 404 for another user's item, 429, streamed body from fake deltas, abort releases the quota when nothing was sent.
- One manual end-to-end run per feature against the real API with a development key before merging, and a check of `ai_usage` token totals afterwards.

---

## 12. Suggested build order

1. `openai` package (pinned), `src/lib/openai.ts` with `AI_MODEL = "gpt-6-luna"` (section 3, "Model setting"), `src/lib/ai/request.ts`, `PlanLimit "ai"` and `assertProAccess(userId, limit)`, `RATE_LIMITS.ai`, `AiUsage` migration and `src/lib/db/ai-usage.ts`.
2. Auto-tag suggestions end to end (smallest feature; proves gating, quota and the accept UI). This is the course's auto-tagging lesson: its spec names `gpt-6-luna` and uses the Responses API.
3. Summary (reuses everything from step 2).
4. Explain This Code (adds the streaming route and panel).
5. Prompt optimizer (adds the `diff` dependency and dialog).
6. Usage line on the Settings Billing card; set Open Decision #3 from the recorded token totals; update `context/project-overview.md` (model, roadmap step 17).

---

## Sources

- OpenAI model pages: [gpt-5-nano](https://developers.openai.com/api/docs/models/gpt-5-nano), [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [gpt-5.6-luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna), [gpt-5.4-nano](https://developers.openai.com/api/docs/models/gpt-5.4-nano)
- [Deprecations](https://developers.openai.com/api/docs/deprecations)
- [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [Streaming responses](https://developers.openai.com/api/docs/guides/streaming-responses), [Reasoning](https://developers.openai.com/api/docs/guides/reasoning)
- [Error codes](https://developers.openai.com/api/docs/guides/error-codes), [Rate limits](https://developers.openai.com/api/docs/guides/rate-limits)
- [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching), [Flex processing](https://developers.openai.com/api/docs/guides/flex-processing), [Deployment checklist](https://developers.openai.com/api/docs/guides/deployment-checklist)
- [Safety checks](https://developers.openai.com/api/docs/guides/safety-checks), [Your data](https://developers.openai.com/api/docs/guides/your-data)
- npm: `openai` (7.80.0, 2026-12-19; peer `zod ^3.25 || ^4.0`), `diff` (9.0.0)
- Codebase: `src/actions/items.ts`, `src/actions/settings.ts`, `src/lib/usage-limits.ts`, `src/lib/db/usage-limits.ts`, `src/lib/rate-limit.ts`, `src/lib/flags.ts`, `src/lib/plan-usage.ts`, `src/lib/stripe.ts`, `src/lib/session.ts`, `src/lib/validations/items.ts`, `src/components/home/EditorMockup.tsx`, `context/lessons.md`
