# Session User Data: Quality Fixes

## Overview

Low-severity findings from the Session User Data review (2026-12-11).

## Requirements

- **Comment wording (low):** the comment in `src/lib/db/users.ts` says "Callers render in the (app) layout". Only the sidebar callers do; the 3 dashboard callers render in the page. Suggested wording: "The sidebar callers render in the (app) layout…".
- **Stale doc (low):** `.claude/agents/code-scanner.md:35` still calls the demo-user lookup in `getCurrentUserId()` the stand-in for auth. That lookup no longer exists. The rule there only applies while `src/auth.ts` is absent, so it has no effect, but the text is out of date.
- **Old lesson (low):** in `context/lessons.md:45` the cause reads "until auth replaces the demo-user lookup". Auth has now replaced it. It is a history entry, so an "Update" line is enough if you want one.
