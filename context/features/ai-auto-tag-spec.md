# AI Auto-Tagging

## Overview

Add AI-powered tag suggestions for items using the OpenAI "gpt-6-luna" model. Users click a "Suggest Tags" button in the tags area, and the AI returns 3-5 freeform tag suggestions based on the item's title and content. Each suggestion has accept/reject controls. Pro-only feature with both UI-level and server-side gating. If this is the first AI feature implemented, it also establishes the OpenAI foundation (client, server action, rate limit config) for subsequent AI features.

> **Model:** the course lesson names `gpt-5-nano`, which OpenAI shut down on 2026-12-11. `gpt-6-luna` is its listed replacement (see section 1 of `docs/ai-integration-plan.md`). Use `gpt-6-luna` wherever the lesson says `gpt-5-nano`.

## Requirements

- Create OpenAI client utility with `AI_MODEL = "gpt-6-luna"` constant (if not already created by a prior AI feature); every AI call passes `model: AI_MODEL`, no feature names a model of its own
- Use the standard openai SDK and keep it simple
- Create `generateAutoTags` server action with auth, Pro gating, Zod validation, rate limiting
- Add AI rate limit config (20 requests/hour per user) to existing rate limit utility (if not already added)
- Add "Suggest Tags" button (Sparkles icon, ghost variant) near the tags input in create item dialog and item drawer edit mode
- Display suggested tags as badges with accept (check) and reject (X) controls per tag
- Accepted tags get added to the item's tag list
- Tags are freeform (not limited to existing tags in the database)
- Truncate content to 2000 chars before API call
- Hide the Suggest Tags button for free users (Pro-only UI gating)
- Error handling via toast (Pro gating, rate limit, AI service errors)
- Follow existing patterns
- Unit tests for server action

## CRITICAL: OpenAI SDK & gpt-6-luna gotchas

The `openai` npm package v6+ has TWO different APIs. Use the **Responses API**, not Chat Completions. The lesson found that `gpt-5-nano` returned empty content through Chat Completions; `docs/ai-integration-plan.md` keeps the Responses API for `gpt-6-luna` too.

### Use the Responses API (NOT Chat Completions)

```typescript
// CORRECT — Responses API
const response = await client.responses.create({
  model: AI_MODEL, // "gpt-6-luna"
  reasoning: { effort: 'none' }, // tagging needs no reasoning tokens (billed as output)
  instructions: 'You are a developer tool assistant...',
  input: 'Suggest 3-5 tags for this snippet...',
  text: {
    format: { type: 'json_object' },
  },
});
const text = response.output_text; // <-- this is where the content is

// WRONG — Chat Completions API (returned empty content with gpt-5-nano)
const completion = await client.chat.completions.create({
  model: AI_MODEL,
  messages: [{ role: 'user', content: '...' }],
});
// completion.choices[0].message.content was "" (empty string)
```

### Key differences from Chat Completions

| Chat Completions | Responses API |
|---|---|
| `client.chat.completions.create()` | `client.responses.create()` |
| `messages: [{ role, content }]` | `instructions` (system) + `input` (user) |
| `response_format: { type: 'json_object' }` | `text: { format: { type: 'json_object' } }` |
| `completion.choices[0].message.content` | `response.output_text` |
| `max_tokens` / `max_completion_tokens` | not needed (or use `max_output_tokens`) |

### Other gotchas

- `reasoning.effort` on `gpt-6-luna` accepts `none`, `low`, `medium` (default), `high`, `xhigh`, `max`. Do NOT send `minimal` (a GPT-5 value): it is a 400. Use `none`.
- `max_tokens` is not supported; use `max_output_tokens` on the Responses API (the plan sets 150 for tags)
- With `gpt-5-nano`, `zodResponseFormat` structured output consumed excessive tokens and hit length limits, so the lesson used `json_object` and parsed manually. The plan says `gpt-6-luna` supports Structured Outputs (`responses.parse` + `zodTextFormat`); verify before switching
- The model may return `{"tags": ["a", "b"]}` OR `["a", "b"]` — handle both formats
- Always normalize tags to lowercase after receiving them

## Notes

- `OPENAI_API_KEY` already in `.env`
- `isPro` is available server-side via session but not passed to create/edit UI components — use server-side gating for enforcement, UI gating for button visibility requires passing `isPro` as a prop or fetching it client-side
- See `docs/ai-integration-plan.md` for full architectural context
- Update `context/project-overview.md` (Tech Stack table, architecture diagram) from `gpt-5-nano` to `gpt-6-luna` when the feature ships
