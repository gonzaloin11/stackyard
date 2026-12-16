# UI Review Fixes

## Overview

Fix the High and Medium findings from the 2026-12-16 Playwright UI review of the homepage and the app pages (demo user, 375, 768 and 1280 px). Every finding below was measured in the DOM, not read off a screenshot. Low findings are out of scope.

## Requirements

### High

1. **Homepage AI section clips its text below about 540 px.**
   - Seen at 375 px: in "Let AI do the filing", the h2, paragraph and all 4 list items end at x=520 while the page's `overflow-x-clip` edge is at 356. Fine at 768 and up.
   - Cause: the section grid in `src/components/home/AiSection.tsx` has only `lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]`. Below `lg` it gets one implicit `auto` column, about 503 px wide, sized by the `EditorMockup`'s min-content.
   - Fix: give the grid a one-column template below `lg` (`grid-cols-[minmax(0,1fr)]`), and add `min-w-0` to the mockup's wrapper if it still overflows.
   - Done when: at 375 px every text block in the section ends inside the viewport, and the mockup fits or scrolls inside its own box.

2. **Item cards cut long titles and descriptions with no ellipsis.**
   - Seen at every width, on `/items/*` and collection pages.

     | Width | Card | Overflow past card edge |
     | --- | --- | --- |
     | 1280 | "useDebounce and useLocalStorage hooks" | 43 px |
     | 1280 | "Context provider and compound components" | 66 px |
     | 768 | "Remove stopped containers..." | 50 px |
     | 375 | both snippet cards | up to 73 px |

   - Cause: `CardHeader`'s grid column sizes to the title's nowrap min-content, so the trigger's `truncate` never applies. The description then wraps at that wider width, and the card's `overflow-hidden` cuts both.
   - Fix in `src/components/items/ItemCard.tsx`: `min-w-0` on `CardTitle` (it is `flex`), and a `minmax(0,1fr)` column, or `min-w-0` on the header's first column.
   - Do not change the shared `src/components/ui/card.tsx`.
   - Done when: long titles end in "…" inside the card, and descriptions wrap at the card's width and clamp to 2 lines. Check `ImageCard` and the collection page's sections too.

### Medium

3. **Homepage has no social proof.**
   - No testimonials, counts, logos or stars anywhere on `/`.
   - Add one proof strip under the hero CTAs, built from content in `src/lib/constants/home.ts`.
   - Use only claims that are true today: no invented user counts, quotes or company logos.
   - **Needs a decision at start:** what to show. Options: what DevStash stores (7 types, AI tagging), "Free to start, no card needed", or the stack it's built on.

4. **Auth pages have no heading.**
   - `/sign-in` has 0 `h1`, `h2` or `h3` elements, because `CardTitle` renders a `<div>`.
   - Render the title as an `h1` on:
     - `src/app/(auth)/sign-in/page.tsx`
     - `register/page.tsx`
     - `forgot-password/page.tsx`
     - `src/components/auth/ResetPasswordPanel.tsx`
     - `src/components/auth/VerifyEmailPanel.tsx` (both titles)
   - Keep the look. Either pass `render`/`asChild` if the card supports it, or wrap the title in an `h1` and leave the `card-title` styling on the inner element.
   - Done when: each auth page has exactly one `h1` holding its title.

5. **Item card Favorite and Copy buttons are too close on mobile.**
   - At 375 px both are 24×24 (`size="icon-xs"`) with a 4 px gap (`gap-1`). Favorite changes data, so a missed tap does the wrong thing.
   - Fix in `ItemCard`'s footer: below `sm`, make both buttons at least 32 px or put at least 8 px between them. Desktop stays as is.
   - Files: `ItemFavoriteButton.tsx`, `ItemCopyButton.tsx` / `CopyIconButton.tsx`.
   - Done when: at 375 px each button is 32 px or more, or the gap is 8 px or more, and the footer still fits without wrapping the date.

6. **The keyboard highlight in menus is nearly invisible.**
   - In the New menu, the highlighted `menuitem` uses `focus:bg-accent`. That is `--accent` `oklch(0.269 0 0)` (38,38,38) on the popover (23,23,23): 1.18:1.
   - The same token drives highlighted rows in `src/components/ui/dropdown-menu.tsx`, `select.tsx` and probably the cmdk palette (`command.tsx`, check what it uses).
   - Fix: make the highlighted state at least 3:1 against `--popover` (WCAG 1.4.11). Either lighten the highlighted background or add a visible outline or ring on `[data-highlighted]`.
   - Changing `--accent` in the `.dark` block also changes ghost-button hovers and other `bg-accent` uses. If it is changed, check those. Otherwise scope the fix to menu, select and command items.
   - Done when: in the New menu, the collection card menu, the Settings selects, the Collections select and the Ctrl+K palette, the arrow-key-highlighted row measures 3:1 or more against its popup.

## Notes

- Source: UI review run 2026-12-16 with a Playwright agent (the `ui-reviewer` agent couldn't load its tools then; its `tools` line is now fixed).
- Measure at real CSS widths. The Playwright window runs at DPR 0.8, so set the viewport to 300, 614 and 1024 px to get `innerWidth` 375, 768 and 1280. Confirm with `getBoundingClientRect` before trusting a screenshot.
- Styling and markup only. Run `npm test` and `npm run build` as usual.
- Out of scope, from the same review (Low):
  - footer `/70` contrast
  - signed-in hero CTAs pointing to `/register`
  - small text-link targets
  - 32 px auth inputs on mobile
  - Files empty-state CTA
  - "Snippets2" / "Items7" accessible names
  - generic collection page title
  - dashboard stat label wrap and mobile row truncation
  - favorites row truncation
  - switch off-track contrast
  - faint focus halo (`ring-ring/50`)
  - faint input borders
