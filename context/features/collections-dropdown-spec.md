Replace the item forms' Collections checkbox list with a multi-select dropdown. The field appears in the New item dialog and in the item drawer's edit form. One trigger shaped like an input shows the selected collection names, joined with commas. It opens a list where collections are ticked and unticked; the list stays open while ticking. The data contract does not change: the server action, validation, queries, tests, form state and `CollectionsField` props (`id`, `value`, `onChange`, `error`) stay as they are.

This spec comes from a review of `docs/audit-results/COLLECTIONS_DROPDOWN_RISK.md` on 2026-12-15. All six risks there were tested on the throwaway branch `spike/collections-dropdown` (not committed) and settled with the user. The working spike code is below, so the build can start from `main` without that branch.

## Decisions per audit item (all settled 2026-12-15)

1. **Escape closes the parent Dialog/Sheet (High): not a problem, no guard.** Tested in the browser with the list open. In New item (nothing ticked, then one ticked) and in the drawer edit form (no change, then a change), Esc closed only the list. The dialog or drawer stayed open with no discard prompt. A second Esc with the list closed still asked "Discard this new item?" / "Discard your unsaved changes?". Do not add the `defaultPrevented` guard to `NewItemDialog.tsx` or `ItemDrawerProvider.tsx`.
2. **Accessibility (Medium): use Base UI `Select` with `multiple`, not `DropdownMenu`.**
   - **Verified:**
     - The trigger is `role=combobox`, `aria-haspopup=listbox`, `type=button`.
     - Its name is the label plus the selected names ("Collections DevOps, React Patterns"), through `aria-labelledby` on the label and an sr-only value span. The visible text is `aria-hidden`.
     - The hint is linked with `aria-describedby`, and the focus ring is visible.
     - ArrowDown opens the list on the first option. The list has `aria-multiselectable=true` and each option has `aria-selected`.
     - Space and Enter tick the focused option and keep the list open; neither submits the form.
     - Tab closes the list and moves on to Tags, keeping the ticks.
   - **Required fix:** the list (`role=listbox`) had no name. shadcn's `SelectContent` puts `role=listbox` on `SelectPrimitive.List` and forwards no props to it. Change `src/components/ui/select.tsx` so `SelectContent` sends `aria-labelledby` to the List, and pass the field's label id from `CollectionsField`. The list now reads "Collections". This is a hand edit to a generated file: running `shadcn add select` again would overwrite it.
   - **Not checked:** a real screen reader (NVDA or Narrator).
3. **Loading, empty and failed states (Medium): settled with 2 fixes.**
   - The whole `Select` reads the streamed promise with `use()` inside one `<Suspense>`, because the trigger needs the names. The promise comes from `CollectionOptionsProvider` / `AppShell`, which stay unchanged.
   - **Fix:** the fallback renders the placeholder bar (32 px, same as the trigger) **plus the hint line**, with sr-only "Loading collections". Measured: field 80 px before and after loading, Tags did not move.
   - **Empty or failed state:** the trigger is disabled and never opens. It reads "No collections yet" or "Couldn't load", and `EMPTY_MESSAGE` or `FAILED_MESSAGE` moves into the hint.
   - **Fix:** the sr-only value text says the same "No collections yet" / "Couldn't load", not "None selected".
   - **Accepted:** a disabled trigger can't be reached with Tab. Base UI hardcodes `tabIndex: disabled ? -1 : 0` (`select/trigger/SelectTrigger.js:131`). The checkbox list's message wasn't reachable with Tab either.
   - **Accepted, open note:** "Reload the page to try again" throws away typed text. The shipped checkbox version has the same gap, and no "Try again" button is in scope.
   - **The real failure path fired live:** the dev database dropped out and "Loading the collection options failed" was logged; the forms kept working. In the edit form, an item's existing collections stay in the value ("1 selected"), so a save doesn't drop them.
4. **Long names at 390 px and in the 448 px drawer (Medium): settled with 3 fixes.** Tested with names of 64 and 97 characters.
   - **Trigger:** names in options order (not tick order), at most 2 shown, `truncate`, then a non-truncating `+N`.
   - **Fix:** `[contain:inline-size]` on the trigger. Without it, the selected names set the trigger's minimum width. The dialog's `form` (a grid item, `min-width: auto`) widened to 529 px, the trigger to 886 px, and the page scrolled sideways at 390 px (`scrollWidth` 912). After the fix: page 390, form 326, trigger 307, "…+1" visible.
   - **Fix:** `*:first:min-w-0 *:first:shrink!` on `SelectItem`. shadcn wraps the row text in `ItemText` with `shrink-0 whitespace-nowrap`, so long names ran under the check mark and hid the count. They now end in "…" and the count stays visible.
   - **Fix:** `self-center` on the count, which sat slightly high.
   - The list is `max-h-60`, its width follows the trigger, and it stayed on screen at 390 px (x 33–339).
5. **The open list swallows the first click on Save/Cancel (Low): accept it.**
   - Keep `Select`'s default modal behaviour; don't pass `modal={false}`.
   - With the list open, the first click outside it only closes the list. Nothing is saved, sent or lost, and the Dialog ignores that click. A second click works.
   - Check in the browser during the build. Click Save with the list open: it closes the list, saves nothing and keeps the ticks; a second click saves. Do the same for Cancel and the dialog's close button.
6. **Decision docs drift (Low): update the docs in this build.**
   - `context/current-feature.md` already has no checkbox decision; the build's History entry records the switch.
   - Set the Status line of `docs/audit-results/COLLECTIONS_DROPDOWN_RISK.md` to decided: switched to a dropdown, with the results above.
   - Replace the `context/Screenshots/collections-checkbox-list.png` reference with a new screenshot of the dropdown (`collections-dropdown.png`). Ask before deleting the old png.
   - In the "Add items to collections" History entry, leave the old text as history.

## Files

- `src/components/ui/select.tsx`: new, from `npx shadcn@latest add select` (base-nova). Keep its `import { cn } from "cn"`, which is the project's `cn` package, like the other `ui/` files. Then hand-edit `SelectContent`:
  ```tsx
    alignItemWithTrigger = true,
    "aria-labelledby": ariaLabelledBy,
    ...props
  }: SelectPrimitive.Popup.Props &
  ...
            {/* The List, not the Popup, has role="listbox", so its name goes there */}
            <SelectPrimitive.List aria-labelledby={ariaLabelledBy}>{children}</SelectPrimitive.List>
  ```
- `src/components/collections/CollectionsField.tsx`: rewritten. This is the spike's final version; before committing, replace the `SPIKE:` comment and drop the needless `cn(...)` around the error class:
  ```tsx
  "use client";

  import { Suspense, use } from "react";
  import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
  import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
  import { Skeleton } from "@/components/ui/skeleton";
  import { cn } from "@/lib/utils";

  interface CollectionsFieldProps {
    // The label is `${id}-label`, the error `${id}-error` and the hint `${id}-hint`, as in ItemFormField
    id: string;
    value: string[];
    onChange: (collectionIds: string[]) => void;
    error?: string;
  }

  const EMPTY_MESSAGE = "No collections yet. Create one with New collection in the top bar.";
  const FAILED_MESSAGE = "Couldn't load your collections. Reload the page to try again.";
  const VISIBLE_NAMES = 2;

  // SPIKE: the item forms' Collections field as a multi-select dropdown (Base UI Select, multiple).
  // The trigger needs the option names, so the whole Select suspends on AppShell's promise.
  export function CollectionsField({ id, value, onChange, error }: CollectionsFieldProps) {
    const labelId = `${id}-label`;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span id={labelId} className="text-sm leading-none font-medium">
            Collections
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">{value.length} selected</span>
        </div>
        <Suspense fallback={<CollectionsSelectSkeleton id={id} error={error} />}>
          <CollectionsSelect id={id} labelId={labelId} value={value} onChange={onChange} error={error} />
        </Suspense>
      </div>
    );
  }

  // Same height as the trigger plus the hint line, so nothing below moves when the list arrives
  function CollectionsSelectSkeleton({ id, error }: Pick<CollectionsFieldProps, "id" | "error">) {
    return (
      <>
        <div aria-busy>
          <span className="sr-only">Loading collections</span>
          <Skeleton aria-hidden className="h-8 w-full" />
        </div>
        {error ? (
          <p id={`${id}-error`} className="text-xs text-destructive">
            {error}
          </p>
        ) : (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            Optional. Pick any number.
          </p>
        )}
      </>
    );
  }

  interface CollectionsSelectProps extends CollectionsFieldProps {
    labelId: string;
  }

  function CollectionsSelect({ id, labelId, value, onChange, error }: CollectionsSelectProps) {
    const options = use(useCollectionOptions());
    const valueId = `${id}-value`;
    const isUnavailable = options === null || options.length === 0;
    const hint = options === null ? FAILED_MESSAGE : options.length === 0 ? EMPTY_MESSAGE : "Optional. Pick any number.";
    const unavailableText = options === null ? "Couldn't load" : "No collections yet";

    // Options order, not tick order: `value` grows in the order the user ticks
    const selectedNames = (options ?? []).filter((option) => value.includes(option.id)).map((option) => option.name);
    const shownNames = selectedNames.slice(0, VISIBLE_NAMES).join(", ");
    const hiddenCount = selectedNames.length - VISIBLE_NAMES;

    return (
      <>
        <Select multiple value={value} onValueChange={(next) => onChange(next as string[])} disabled={isUnavailable}>
          <SelectTrigger
            aria-labelledby={`${labelId} ${valueId}`}
            aria-describedby={error ? `${id}-error` : `${id}-hint`}
            aria-invalid={error ? true : undefined}
            // Long names would otherwise set the trigger's minimum width and widen the dialog's form
            className="w-full [contain:inline-size]"
          >
            <span id={valueId} className="sr-only">
              {isUnavailable ? unavailableText : selectedNames.length > 0 ? selectedNames.join(", ") : "None selected"}
            </span>
            <span aria-hidden className="flex min-w-0 flex-1 items-center gap-1 text-left">
              {isUnavailable ? (
                <span className="text-muted-foreground">{unavailableText}</span>
              ) : selectedNames.length === 0 ? (
                <span className="text-muted-foreground">Choose collections</span>
              ) : (
                <>
                  <span className="min-w-0 truncate">{shownNames}</span>
                  {hiddenCount > 0 && <span className="shrink-0 text-muted-foreground">+{hiddenCount}</span>}
                </>
              )}
            </span>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} aria-labelledby={labelId} className="max-h-60">
            {(options ?? []).map((option) => (
              // SelectItem's text wrapper is shrink-0, so a long name would run under the check mark
              <SelectItem key={option.id} value={option.id} className="*:first:min-w-0 *:first:shrink!">
                <span className="min-w-0 flex-1 truncate">{option.name}</span>
                <span className="shrink-0 self-center text-xs text-muted-foreground tabular-nums">
                  {option.itemCount} {option.itemCount === 1 ? "item" : "items"}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {error ? (
          <p id={`${id}-error`} className={cn("text-xs text-destructive")}>
            {error}
          </p>
        ) : (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </>
    );
  }
  ```
- **Docs:** `docs/audit-results/COLLECTIONS_DROPDOWN_RISK.md` (Status line) and the new screenshot, per item 6.
- **Unchanged:**
  - `ItemFieldInputs.tsx`, `NewItemDialog.tsx`, `ItemEditForm.tsx`, `ItemDrawerProvider.tsx`, `CollectionOptionsProvider.tsx`, `AppShell.tsx`.
  - `src/actions/items.ts`, `src/lib/validations/items.ts`, `src/lib/db/items.ts`, `src/lib/db/collections.ts`, `src/lib/collection-options.ts`, `src/lib/item-fields.ts`.
  - All `*.test.ts` files.

## Testing

- No new unit tests: the change is a client component and a shadcn wrapper. Components get no unit tests (`context/coding-standards.md`), and no action, utility or route handler changes. `npm test` must still pass unchanged.
- `npx tsc --noEmit`, `npm run lint` and `npm run build` (development `DATABASE_URL`) must be clean. `/dashboard`, `/items/*` and `/profile` must stay partial prerender.
- **Browser (Playwright, demo user):** repeat the spike checks.
  - **Esc:** in New item and in the drawer edit form, with and without a change.
  - **Keyboard:** Tab in, ArrowDown, Space and Enter tick, Tab out.
  - **Item 5:** a click on Save, Cancel or close with the list open.
  - **Long names:** at 390 px, measured in a 390 px iframe as in the lesson, and in the 448 px drawer. Use 2 throwaway collections with long names, deleted afterwards by a scratchpad script limited to the demo user and those names.
  - **Saving:** create an item with 2 collections, and edit one to swap a collection. Check the dashboard counts, and delete the test item.
  - **Loading, empty and failed:** a temporary change to `loadCollectionOptions`, reverted before committing.
  - No console errors.

## Out of scope / open notes

- A "Try again" for the failed state (it would call `router.refresh()`); this gap exists today too.
- **Found during the spike:** a create submitted while the dev database was unreachable stayed on "Creating" for over 30 s, with no timeout and no error. Server actions have no time limit; this exists on `main`.
- **Not verified:** the shipped checkbox list may widen New item at 390 px with a long collection name, from the same `truncate` inside a flex row. This build replaces it.
- A search box in the list (Combobox): not asked for.
