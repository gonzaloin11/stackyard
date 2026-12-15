# Collections field: checkbox list vs multi-select dropdown (risk assessment)

_2026-12-15 · read-only code-scanner assessment · branch `feature/add-items-to-collections` (uncommitted at the time)_

## Context

The item forms' Collections field (New item dialog and the item drawer's edit form) is a bordered list of native checkboxes. Each row shows the collection name and "N items". Five rows show, then the list scrolls. "N selected" sits next to the label and the hint "Optional. Pick any number." below it. This followed the decision in `context/current-feature.md` and the reference `context/Screenshots/collections-checkbox-list.png`.

The alternative under consideration is a dropdown. One trigger that looks like an input shows the selected names comma-joined ("React Patterns, Interview Prep") with a chevron, and opens a popup where collections are ticked (multi-select). The hint stays below.

**Status: decided (2026-12-15): switched to a dropdown.** All six items were tested on a throwaway spike and settled; the decisions and results are in `context/features/collections-dropdown-spec.md`. In short: Escape with the list open closes only the list, so no parent guard was added (item 1); the field uses Base UI `Select` with `multiple`, and the listbox gets its name through a hand edit to `src/components/ui/select.tsx` (item 2); loading shows a placeholder of the same height, and the empty and failed states disable the trigger (item 3); long names truncate at 390 px and in the drawer (item 4); the default modal `Select` is kept (item 5). On item 5 the build found that a click on Save, Cancel or the dialog's close button with the list open closes the list and also acts, so no click is lost; Cancel and close still ask before discarding. The new reference is `context/Screenshots/collections-dropdown.png`. The findings below are kept as written.

**Files read:** 14 app files: CollectionsField, CollectionOptionsProvider, AppShell, ItemFieldInputs, NewItemDialog, ItemEditForm, ItemDrawer, ItemDrawerProvider, `ui/dialog`, `ui/sheet`, `ui/dropdown-menu`, `item-fields`, `types/collections` and `package.json`. FileUpload and CodeEditor were checked for focus and key handlers. Also read: the relevant `@base-ui/react@1.9.0` internals and Next's `app-index.js`.

**Findings:** 0 critical, 1 high, 3 medium, 2 low. These are decision risks, not defects in the current code.

## Verdict

**Moderate, not a quick UI-only win.** The data contract doesn't change: the server action, validation, queries, tests and form state stay as they are. The risk is that reading the Base UI code shows Escape inside the popup will most likely also close the New item dialog or the item drawer. That would trigger their discard prompts, or close them silently when there are no edits. Fixing it touches two parent components, not just `CollectionsField.tsx`.

- **Estimated size:** about 150–250 lines across 2–4 files, about half a day including browser checks.
- **Recommended primitive:** Base UI `Select` with `multiple`, added as `src/components/ui/select.tsx` through shadcn (base-nova). Don't use the existing `DropdownMenu` (see Medium 1).

## Ranked risks

| # | Risk | Severity |
| - | ---- | -------- |
| 1 | Escape in the popup closes the parent Dialog/Sheet and fires the discard prompts | High |
| 2 | Accessibility regression if built on Menu (`DropdownMenu`) instead of Select | Medium |
| 3 | The trigger must suspend while collections load; empty and failed states need a new home | Medium |
| 4 | Comma-joined names truncate at 390 px and in the 448 px drawer | Medium |
| 5 | The modal popup swallows the first click on Save/Cancel | Low |
| 6 | The documented decision in `current-feature.md` drifts | Low |

## High

### 1. Escape in the popup will probably also close the Dialog/Sheet and trigger the discard prompt

- **Where:**
  - `node_modules/@base-ui/react/floating-ui-react/hooks/useDismiss.js:109-118,475`
  - `node_modules/@base-ui/react/dialog/root/useDialogRoot.js:28,78`
  - `node_modules/next/dist/client/app-index.js:33`
  - Affected handlers: `src/components/items/NewItemDialog.tsx:64-85` and `src/components/items/ItemDrawerProvider.tsx:71-79`
- **Evidence:**
  - Each popup closes on Escape in two ways: through a React `onKeyDown` (`dismiss.floating`, spread at `menu/root/MenuRoot.js:540`) and through a native `document` listener, `addEventListener(doc, 'keydown', closeOnEscapeKeyDown)` (useDismiss.js:475).
  - The child stops the parent with `event.stopPropagation()` (l.117-118) and with the tree check `hasBlockingChild` (l.109).
  - The Dialog belongs to no `FloatingTree`: there is no `FloatingTree` or `FloatingNode` anywhere under `dialog/`. Its only nesting guard is `escapeKey: isTopmost`, with `isTopmost = ownNestedOpenDialogs === 0`. That counts nested dialogs only, not menus or selects.
  - Next hydrates React into `const appElement = document;`. React's root listener and the Dialog's listener therefore sit on the same node, and `stopPropagation()` doesn't stop other listeners on the same node.
  - Likely sequence: the popup closes, then the Dialog/Sheet's own document listener calls `onOpenChange(false)`.
    - **Drawer edit form:** with ticked changes it shows `window.confirm("Discard your unsaved changes?")`. With no changes, it closes outright.
    - **New item:** it shows `"Discard this new item?"` once `collectionIds.length > 0` (l.81), and closes silently otherwise.
  - Today's AlertDialog inside the Sheet works only because a nested *dialog* is counted (`onNestedDialogOpen`, useDialogRoot.js:84-112). That is no evidence that a menu or select behaves the same.
- **Why it matters:** The checkbox list avoids all of this. The decision note in `context/current-feature.md` records exactly this reason: "nothing has to layer above the drawer". A dropdown brings back the overlay class of bugs `context/lessons.md` already logs for toasts.
- **Fix:**
  1. Confirm in the browser first: press Esc with the popup open, both in New item and in the drawer edit form.
  2. If confirmed, guard both handlers with the change details Base UI passes as the second argument (`createBaseUIEventDetails.js:27-48`; reason string `'escape-key'`, `reason-parts.js:26`). The popup's React handler runs first and calls `event.preventDefault()` (useDismiss.js:114-116).

  ```ts
  function handleOpenChange(open: boolean, details: { reason: string; event: Event }) {
    // A popup inside the form (Collections) already used this Escape
    if (!open && details.reason === "escape-key" && details.event.defaultPrevented) return;
  ```

  - **Side effect:** any other child that calls `preventDefault` on Esc (Monaco may) would also stop Esc from closing the form.
- **Risk of fix:** medium. It changes two parents' close paths, and both have discard prompts.

## Medium

### 2. Menu semantics are wrong for a form field; Select (multiple) fits

- **Where:** `src/components/ui/dropdown-menu.tsx:147-178`; `src/components/collections/CollectionsField.tsx:33-36`
- **Evidence:**
  - **Menu:** `DropdownMenuCheckboxItem` gives `menuitemcheckbox` items under a menu button. These are command semantics: screen readers announce "Collections, menu button", and the ticked state is only reachable once the menu is open. Menu does stay open while ticking (`MenuCheckboxItem.d.ts:62-65`, `closeOnClick` `@default false`).
  - **Today:** the field is `role="group"` with `aria-labelledby` and `aria-describedby`, plus native checkboxes. Every state is reachable with Tab and Space, with no focus code.
  - **Select:** Base UI `Select` supports `multiple` (`select/root/SelectRoot.d.ts:53-57`). It stays open while ticking (`select/item/SelectItem.js:114-117`: multiple commits without `setOpen(false)`) and gives listbox/option semantics with `aria-selected`.
  - **Installation:** there is no `select.tsx` or `popover.tsx` in `src/components/ui/`. The package exists at `node_modules/@base-ui/react/select`, so there is no new dependency, only the generated wrapper.
- **Why it matters:** Choosing Menu means rebuilding an accessibility regression the current design avoided on purpose.
- **Fix:** Add shadcn `select` (base-nova) and use it with `multiple`, a controlled `value={value}` and `onValueChange`.
  - Point the trigger at the label and the selected-names span with `aria-labelledby={`${labelId} ${valueId}`}`, so the selection is announced.
  - Keep `aria-describedby` on the trigger for the error and hint ids (CollectionsField.tsx:36). That works on a button or combobox.
- **Risk of fix:** low. It adds a generated file and changes nothing existing.

### 3. The trigger needs the option names, so the whole trigger must suspend

- **Where:** `src/components/collections/CollectionsField.tsx:42-44,65`; `src/components/layout/AppShell.tsx:49`
- **Evidence:**
  - Today only the rows suspend: `use(useCollectionOptions())` sits inside `<Suspense fallback={<CollectionRowsSkeleton />}>`.
  - Popups mount their content only when open, so a `use()` in the popup alone would suspend on open. But the comma-joined label needs `options` to map ids to names, so the trigger itself must call `use()` inside a `<Suspense>`, with a skeleton trigger as fallback.
  - That works, because there is one promise from context and the popup doesn't suspend again.
  - The edit form could show names early from `item.collections`, but New item has none, so keep one path.
- **Why it matters:** If the trigger isn't under Suspense, it either throws to the nearest boundary (the whole form) or shows ids.
- **Fix:**
  - Put Root, Trigger and Popup inside one inner component under the existing `<Suspense>`.
  - Derive the trigger text in **options order**, not `value` order. `toggle` appends (l.72), so the text would otherwise follow tick order.
  - For an empty list (`options.length === 0`) or a failed load (`null`, l.67-69), render a disabled trigger reading "No collections yet" or "Couldn't load", and move `EMPTY_MESSAGE` or `FAILED_MESSAGE` into the hint slot. Never open an empty listbox.
- **Risk of fix:** low.

### 4. One-line trigger truncates at 390 px and in the drawer

- **Where:** `src/components/ui/dialog.tsx:56` (`max-w-[calc(100%-2rem)]`, `p-4`); `src/components/items/ItemDrawer.tsx:36` (`w-full`, `sm:max-w-md`); `src/components/items/ItemEditForm.tsx:119` (`p-6`)
- **Evidence:** The available content width is:
  - about 326 px in New item at 390 px;
  - about 342 px in the drawer at 390 px;
  - about 400 px in the 448 px drawer.

  Collection names can be up to 100 characters (`createCollectionSchema`), so two names fill the line.
- **Why it matters:** Comma-joined names truncate after one or two entries, and "N selected" next to the label becomes the only reliable count.
- **Fix:**
  - Put `min-w-0 truncate` on the names span plus a non-truncating `+N` suffix ("React Patterns, Interview… +2"), and keep the full list in the accessible name.
  - Cap the popup with `max-h-60`.
  - The popup width follows the trigger (`w-(--anchor-width)`, dropdown-menu.tsx:43), so the rows need `truncate` too.
- **Risk of fix:** low.

## Low

### 5. Modal popup swallows the first click on Save/Cancel

- **Where:** `node_modules/@base-ui/react/menu/store/MenuStore.js:19` (`modal ... ?? true`); `menu/positioner/MenuPositioner.js:238` (InternalBackdrop)
- **Evidence:** Menu, and Select by default, render an internal backdrop while open, so a click on Save closes the popup instead of pressing Save.
- **Why it matters:** It costs one extra click and is otherwise harmless. The Dialog ignores that click: its `outsidePress` closes only on its own backdrop (useDialogRoot.js:65-73), and presses inside the React tree are marked as inside (useDismiss.js:505-512).
- **Fix:** Accept it, or pass `modal={false}` and re-test outside clicks.
- **Risk of fix:** low.

### 6. The documented decision needs updating if you switch

- **Where:** `context/current-feature.md` Notes ("Decided (2026-12-15): a plain checkbox list, not a dropdown… nothing has to layer above the drawer").
- **Fix:** Rewrite the decision and its reason, and replace the `collections-checkbox-list.png` reference.
- **Risk of fix:** low.

## Answers by question

1. **Layering and portals: safe.**
   - Nested portals mount inside the parent's portal node: `resolvedContainer = containerProp ?? parentPortalNode ?? document.body` (`floating-ui-react/components/FloatingPortal.js:64`). The popup is therefore a sibling of the Dialog/Sheet popup, not inside the `overflow-y-auto` containers (NewItemDialog.tsx:160, ItemEditForm.tsx:119), so it isn't clipped.
   - The positioner is `isolate z-50` (dropdown-menu.tsx:35) and comes later in the DOM than the Dialog/Sheet popup's `z-50` (dialog.tsx:56, sheet.tsx:56), so it paints above them.
   - The Dialog's focus manager treats nested portal nodes as inside (`FloatingFocusManager.js:345-350`), so the popup isn't made inert.
   - Sonner sits above everything; per the lesson, the toast is top-center, away from this field.
2. **Escape:** see High 1.
   - Outside clicks inside the form close only the popup, because the Dialog ignores clicks inside its React tree and on targets other than its backdrop.
   - Still check "click outside both while the popup is open" in the browser.
3. **Focus and keyboard:**
   - Focus moves into the popup and returns to the trigger on close.
   - Arrow keys move, Space and Enter tick, and the popup stays open (Menu `closeOnClick` is false; Select multiple has no `setOpen(false)`).
   - Tab leaves the popup and closes it.
   - Trigger buttons default to `type="button"` (`internals/use-button/useButton.js:183-184`), so they never submit the form.
   - FileUpload and CodeEditor have no conflicting key handlers. Monaco uses `fixedOverflowWidgets` (CodeEditor.tsx:146) with hovers off.
4. **Accessibility:** see Medium 2. The native group exposes every state without opening anything. A dropdown hides the state behind an interaction, so the trigger's accessible name must carry the selection.
5. **Suspense:** see Medium 3. `router.refresh()` creates a new promise (AppShell.tsx:49). It runs in a transition, so React keeps the shown trigger instead of flashing the fallback, the same as today.
6. **Truncation:** see Medium 4.
7. **Blast radius:**
   - **Unchanged:**
     - `src/actions/items.ts`, `src/lib/validations/items.ts`, `src/lib/db/items.ts` and `src/lib/db/collections.ts`.
     - All `*.test.ts` files. No test imports `CollectionsField`, and Vitest runs `.test.ts` only, so components are untested.
     - `CollectionOptionsProvider` and `AppShell`.
     - The form state: `collectionIds: string[]`, `onCollectionsChange`, `sameIdSet` (order-insensitive, `src/lib/item-fields.ts:112-116`) and `collectionIds.length > 0` (NewItemDialog.tsx:81).
     - `CollectionsField`'s props (`id`, `value`, `onChange`, `error`) can stay identical, so `ItemFieldInputs.tsx:138-143` doesn't change.
   - **Changes:**
     - `CollectionsField.tsx` (rewrite) and a new `src/components/ui/select.tsx`.
     - If the Escape bubbling is confirmed, also `NewItemDialog.tsx` and `ItemDrawerProvider.tsx`.
     - Docs: `context/current-feature.md`.
8. **Ranked risks:** see the table above.

## Needs a human look before deciding

- **Escape (useDismiss.js:97-120 vs useDialogRoot.js:78).** The Escape conclusion comes from reading the code, not from running it. Spend about 10 minutes in the browser:
  1. Open the popup in New item and press Esc.
  2. Open the popup in the drawer edit form and press Esc, once with a ticked change and once without.

  If only the popup closes, the High item drops to nothing and the change becomes "UI-only, moderate-small". If the guard sketch is used, also check that Esc inside Monaco still closes the dialog.
- **Outside click.** Click outside both the popup and the Dialog/Sheet while the popup is open. Pointerdown closes the popup and its backdrop before the click lands, but this wasn't traced to a confident answer; check it in the browser.

## Checked and clean

- **Security:** the change touches no data path. Ownership is still enforced on the server (`assertOwnCollections`, `src/lib/db/items.ts:187,229`), whatever the UI sends.
- **Performance:** no new query. The picker keeps reading the one streamed promise.

## Not reported (by design)

- Unrelated findings in the scanned files, which were out of scope.
- A search box in the picker (Combobox). Nobody asked for one, and Combobox is overkill for a short list.

## Recommendation for the review session

Run the Escape check above (on a throwaway branch with shadcn `select` added) before deciding:

- **If only the popup closes:** the switch is a contained rewrite of `CollectionsField.tsx` plus the generated `select.tsx`.
- **If the discard prompts fire:** the switch also needs the `defaultPrevented` guard in `NewItemDialog.tsx` and `ItemDrawerProvider.tsx`, which is the real cost.
- **If the goal is only a more compact field:** keeping the checkbox list is the zero-risk option.
