# UI Layout Fixes

## Overview

Fix the findings from the 2026-12-22 Playwright UI review: sidebar active state, the GitHub button on register, page-title consistency, touch targets, homepage mobile navigation, and the small type in the item drawer and Markdown editor. Every number below was measured in the DOM as the demo user (desktop at an effective 1800 px, mobile in a 390 px iframe), not read off a screenshot.

## Requirements

### High

1. **Sidebar links show no active state.**
   - On `/dashboard`, `/items/snippets`, `/items/prompts`, `/collections` and a collection page, every type link, every sidebar collection link and "View all collections" had `aria-current` unset, a transparent background and weight 400.
   - Only Favorites highlights (`SidebarFavoritesLink.tsx`: `isActive` from `usePathname()`, `aria-current="page"`, background `lab(15.2)`, weight 500).
   - `/dashboard` has no sidebar entry, so nothing can show it as current.
   - Fix: apply the same `isActive` + `aria-current="page"` pattern in `SidebarTypes.tsx` (match `/items/<segment>`), `SidebarCollections.tsx` (match `/collections/<id>`) and the "View all collections" link (match `/collections` exactly).
   - **Needs a decision at start:** how `/dashboard` is shown as current. Options: a "Dashboard" link above Favorites, or nothing.
   - Done when: on each route above, exactly one sidebar link has `aria-current="page"` and the active background, in the expanded sidebar and the collapsed rail.

2. **Item drawer type is small next to the code editor.**
   - The drawer is 448 px wide (`sm:max-w-md` in `ItemDrawer.tsx`). Measured in view mode:

     | Element | Now | Source |
     | --- | --- | --- |
     | Type label ("Prompt") | 12px / 500 | drawer header |
     | Section headings (Content, Collections, Tags) | 12px / 500, muted | `DrawerSection` in `ItemDrawerParts.tsx` (`text-xs`) |
     | Date card labels (Last used, Updated) | 12px, muted | `DateCard` (`text-xs`) |
     | Tag and collection badges | 12px / 500 | `BadgeList` |
     | Action bar buttons (Favorite, Pin, Copy, Edit, Delete) | 12.8px, 28 px high | `ItemDrawerActions` (`size="sm"`) |
     | Editor header (Write, Preview, language, Optimize, Explain) | 12px | `MarkdownEditor.tsx`, `CodeEditor.tsx` |
     | Markdown preview body | 14px / 1.65 | `.markdown-preview` in `globals.css` |
     | Code blocks inside the preview | 12px / 18px | `.markdown-preview pre code` |
     | Title, description | 20px / 600, 14px | unchanged |

   - Monaco follows the user's editor font size (default 12px) and stays as is.
   - Suggested changes:
     - Section headings: `text-sm` (14px), keep weight 500 and muted color.
     - Type label, date labels, badges: 13px (`text-[13px]`) or `text-sm`.
     - Action bar buttons: default size (32 px, 14px) instead of `sm`.
     - Markdown preview body: 15px with line-height 1.65; code blocks inside it: 13px / 20px.
     - Drawer width: `sm:max-w-lg` (512 px), or `sm:max-w-xl` (576 px) from `lg`, so the larger type keeps a comfortable line length.
   - **Needs a decision at start:** the drawer width, and whether the preview body is 15px fixed or follows the editor font size preference.
   - Done when: no text in the drawer (outside Monaco) is below 13px, section headings are 14px, and the drawer has no horizontal overflow at 390 px.

3. **Markdown editor's Write textarea is smaller than its own preview.**
   - In edit mode, notes and prompts show content in a 12px / 18px Geist Mono textarea (`MarkdownEditor.tsx` line 132: `font-mono text-xs leading-[18px]`), while Preview renders the same text at 14px / 1.65 in Geist.
   - The other fields in the same form (title, description, tags) are 14px.
   - Fix: make the textarea 14px or 15px with line-height about 1.6, matching the preview size chosen in item 2. Keep `font-mono` only if it is a deliberate choice; Markdown prose reads better in the sans font.
   - Check New item as well as the drawer edit form; both use `MarkdownEditor`.
   - Done when: the Write textarea and the Preview body have the same font size, and the textarea's min and max heights (120 px, 400 px) still apply.

### Medium

4. **`/register` has no GitHub button.**
   - `/sign-in` renders `GitHubSignInForm`; `/register` renders none.
   - Fix: add `GitHubSignInForm` with the same "or" divider as on `/sign-in`. GitHub sign-in creates an account on first use, so the label can stay "Sign in with GitHub" or read "Sign up with GitHub" (pick one at start).
   - Done when: `/register` has one GitHub button that starts the GitHub flow, and the form layout matches `/sign-in`.

5. **`/dashboard` breaks the page-title pattern.**
   - Its h1 "Dashboard" is 16px / 400; every other `(app)` page's h1 is 24px / 600. "Recent collections" and "Pinned" h2s are 14px / 500, so the page title reads like a section label.
   - The document title is "DevStash"; other pages use "<Page> · DevStash".
   - Fix: use the shared page-title style and set the page metadata title to "Dashboard".

6. **Page titles start at a different x on each page.**
   - h1 left edge: dashboard 442, items and collections 452, favorites 580, profile and settings 644.
   - Cause: each page centers its own max-width container.
   - Fix: one shared `PageHeader` (title size, weight, top spacing) and a container with one left edge. If forms (profile, settings) stay narrower, keep them left-aligned under the same edge rather than centered.
   - Done when: the h1 left edge is the same on every `(app)` page at 1440 px and at 390 px.

7. **Small touch targets at 390 px.**
   - Card title links 22 px high, tag chips 22 px (e.g. "react" 39×22), collection card "Actions" button 28×28, `/favorites` rows 20 px high.
   - Fix: at least 32 px tall below `sm` (padding or a larger hit area, not larger text). `/favorites` rows at least 36 px.
   - Done when: each of these measures 32 px or more at 390 px (36 px for favorites rows).

8. **Homepage has no mobile navigation.**
   - At 390 px, Features and Pricing have a 0×0 box and nothing replaces them; only the logo and the CTA remain.
   - Fix: a menu button below `sm` (Base UI menu or sheet) holding Features, Pricing and Sign in, or keep the two anchors visible as compact text links.
   - Done when: at 390 px both sections are reachable from the nav with no horizontal overflow.

### Low

9. **`/favorites` keeps an empty section's full height.** With 0 favorite collections, the Collections section still takes about 300 px. Collapse an empty section to its heading and one line.

## Notes

- Source: `ui-reviewer` agent run plus a font-size pass on the item drawer, 2026-12-22, demo user (Pro). Screenshot of the snippet drawer: `.playwright-mcp/drawer-snippet.png`.
- The Playwright window runs at DPR 0.8 and can't shrink below about 488 px: measure 390 px in a same-origin iframe and confirm with `getBoundingClientRect`.
- Styling and markup only, except item 4 (an existing component on a new page). Run `npm test` and `npm run build` as usual.
- Not checked in the review: `/upgrade` (redirects Pro users to Settings), the New menu, the Ctrl+K palette, contrast and focus rings, the collection detail layout.
- Out of scope: leftover demo collections "test4", "react2" and "react" (data, not layout).
