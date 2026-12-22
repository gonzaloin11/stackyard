# Component Refactors

## Overview

The split candidates and duplicate-code findings from the `src/components/` scan of 2026-12-22 (`docs/audit-results/COMPONENTS_REFACTOR_SCAN.md`), in one feature, one branch and one session. Structure only: large components break into smaller ones, and repeated markup moves into shared components, a hook and small utilities.

Nothing users see changes, except four drift fixes:

- Suggest tags, Generate and Explain keep keyboard focus while they wait, as Optimize already does, and all four AI buttons say they are busy (section 1).
- Sign-in, register and reset password move the cursor to the first field with an error when a submit fails the browser check, as change password already does (section 8).
- The item drawer and edit form show the same file icon as the files list (section 9).
- The collection card's menu, header, drawer and item card stars render through one component, so they can't drift (section 9).

Line numbers are from commit `9ca2557`. They move as earlier sections land, so find each block by its content.

Build the sections in order:

1. AI action button: one `AiActionButton` for the 4 AI buttons.
2. Editor split: `MonacoEditor` and `EditorTabList` out of `CodeEditor`, shared with `MarkdownEditor`.
3. AI suggestion pieces: `TagSuggestionList` and `DescriptionSuggestion`.
4. Field ids: `fieldIds()` and `FieldMessage` for the item and collection form fields.
5. Item form split: the file fields and the content field out of `NewItemDialog`, `ItemEditForm`, `FileUpload` and `ItemFieldInputs`.
6. Command palette split: `SearchResults` and `SearchLoading` out of `CommandPalette`.
7. Shared dialogs and cards: `ConfirmDeleteDialog`, `OptionSelect`, `CardHeading`, `useBillingRedirectAction`, and the settings card split.
8. Form validation: one `useFormValidation` for the 4 auth and settings forms, all moving focus to the first invalid field.
9. Small cleanups.

### Checks

After each section, run `npm test`, `npx tsc --noEmit` and `npm run lint`. Run `npm run build` (development `DATABASE_URL` inline, dev server stopped first) and the browser checks once at the end.

### Rules for every section

- Keep every element id, `aria-*` wiring, `key`, `<Suspense>` boundary and `"use client"` placement as it is, unless the section says otherwise.
- A component that moves keeps its exported name and props; update its imports.
- No new hook with a single caller (global React rules). Split those components into components only.
- Server components stay server components.

## 1. AI Action Button

### Overview

The same ghost AI button is written 4 times, and the copies have drifted:

- `src/components/items/TagsField.tsx:85-97` (Suggest tags)
- `src/components/items/DescriptionField.tsx:87-101` (Generate)
- `src/components/items/OptimizePromptButton.tsx:30-44` (Optimize)
- `src/components/items/ExplainCodeButton.tsx:31-43` (Explain)

Only Optimize has `focusableWhenDisabled`, so the other three disable themselves while pending and keyboard focus drops to the page (recorded as an unfixed Low in the auto-tagging and description summary History entries). Only Suggest tags and Generate set `aria-busy`.

### Requirements

- New `src/components/items/AiActionButton.tsx` (client):
  - Props: `Omit<ComponentProps<typeof Button>, "type" | "variant"> & { isPending: boolean }`; `size` defaults to `"xs"`.
  - Renders `<Button type="button" variant="ghost">` with `disabled={disabled || isPending}`, `focusableWhenDisabled` defaulting to `isPending`, `aria-busy={isPending}` and `className={cn(AI_ACTION_CLASS, className)}`.
  - Icon first: `Loader2` with `animate-spin` while pending, else `Sparkles`, both `aria-hidden`. Then `children`.
  - `ref` passes through as a prop (React 19), for `OptimizePromptButton`'s `buttonRef`.
- The 4 buttons use it:
  - Each keeps its label text, `aria-label`, `title` and `onClick`.
  - `DescriptionField` keeps its sr-only " description with AI" span as a child.
  - `ExplainCodeButton` keeps `size={hasExplanation ? "icon-xs" : "xs"}` and hides the word once there is an explanation.
  - `OptimizePromptButton` and `ExplainCodeButton` keep `className="my-0"`.
  - `OptimizePromptButton` passes `focusableWhenDisabled` explicitly, so it stays focusable while an accept is saving.
- The default `focusableWhenDisabled = isPending` keeps a button that is disabled for missing content out of the tab order, as today.
- `AI_ACTION_CLASS` stays in `src/components/items/ai-action.ts`; update its comment to name all four buttons.

### Tests

None (client components). Checked in the browser (see "Browser checks").

## 2. Editor Split

### Overview

`src/components/items/CodeEditor.tsx` is 295 lines. Its tab list (74–89, 132–155) is a near copy of `src/components/items/MarkdownEditor.tsx` (43–56, 90–113): the same `tabRefs` record, `useId` ids, ArrowLeft / ArrowRight handler and button classes.

### Requirements

- New `src/components/items/EditorTabList.tsx` (client):
  - `EditorTabList<T extends string>({ tabs: readonly { id: T; label: string }[], value: T, onChange: (next: T) => void, label: string, baseId: string })`.
  - Renders the `role="tablist"` with the given `aria-label`, and one `role="tab"` button per tab with the current ids, `aria-selected`, `aria-controls`, roving `tabIndex`, the current classes and the arrow-key handler (step by index with wrap-around, then focus the new tab).
  - Export `editorTabIds(baseId, which)` returning `{ tabId, panelId }` with today's formats (`${baseId}-${which}-tab`, `${baseId}-${which}-panel`), so callers wire their panels with the same ids.
- `CodeEditor` and `MarkdownEditor` render `EditorTabList`, keeping their tab labels and their `aria-label` suffixes (`" view"` and `" mode"`).
- New `src/components/items/MonacoEditor.tsx` (client) takes `MonacoEditor` (226–295) together with `MONACO_VERSION`, the module-level `loader.config(...)` (21–24), `VERTICAL_PADDING` (26) and `defineThemes` (31–34). The loader config stays in the same module as the `Editor` import, so it still runs before any mount. `CodeEditor` imports it statically.
- New pure `monacoEditorOptions({ preferences, readOnly, ariaLabel, lineHeight })` in `src/lib/code-editor.ts` returns the options literal now at 253–292, typed with a type-only import of Monaco's editor options. `MonacoEditor` calls it.
- New `src/components/items/CodeExplanationPanel.tsx` takes the explanation panel (192–204). Props: `id`, `labelledBy`, `hidden`, `explanation`.
- New `src/components/items/MarkdownPreviewPanel.tsx` takes the preview panel built at `MarkdownEditor.tsx:58-76`. Props: `readOnly`, `showPreview`, `value`, `id`, `labelledBy`. It still parses Markdown only while the preview is visible.
- `CodeEditor` keeps the fallback, the header, the `<Suspense>` around `MonacoEditor`, the status region and the exported `CODE_EDITOR_KEYBOARD_HINT` (imported by `ItemFieldInputs.tsx`).

### Tests

- `monacoEditorOptions` cases in `src/lib/code-editor.test.ts`, written first: read-only against editable, the font size, line height, tab size, word wrap and minimap taken from the preferences, `detectIndentation: false`, and the accessibility label.

## 3. AI Suggestion Pieces

### Overview

`TagsField.tsx` (157 lines) and `DescriptionField.tsx` (148 lines) each hold the input, the AI request and a suggestion block.

### Requirements

- New `src/components/items/TagSuggestionList.tsx` takes `TagsField.tsx:114-150`. Props: `id`, `tags`, `onAccept(tag)`, `onDismiss(tag)`, `ref` (the list `ref` that `removeSuggestion` queries to move focus to the next chip).
- New `src/components/items/DescriptionSuggestion.tsx` takes `DescriptionField.tsx:119-141`. Props: `labelId`, `text`, `hasValue`, `onAccept`, `onDismiss`.
- `TagsField` and `DescriptionField` keep the request, the status region, the focus logic and the source key that hides a stale description.

### Tests

None (client components).

## 4. Field Ids

### Overview

`ItemFormField.tsx:18, 34-44` defines the `${id}-label`, `-error` and `-hint` ids and renders the error or hint line. About 10 places re-derive the same ids by hand, and `CollectionsField.tsx` writes the error / hint `<p>` twice (48–56, 115–123).

### Requirements

- New `src/lib/field-ids.ts`:
  - `fieldIds(id)` returns `{ labelId, errorId, hintId, valueId }` (`${id}-label`, `${id}-error`, `${id}-hint`, `${id}-value`).
  - `errorIdFor(id, error)` returns `${id}-error` when `error` is truthy, else `undefined`.
- New `src/components/items/FieldMessage.tsx`: `FieldMessage({ id, error, hint })` renders the error line, else the hint line, with today's ids and classes. `ItemFormField` and both spots in `CollectionsField` use it.
- Use the helpers in `ItemFormField`, `CollectionsField`, `ItemFieldInputs`, `CollectionFormFields`, `TagsField`, `DescriptionField`, `LanguageSelect`, `NewItemDialog` (`"new-item-file-error"`) and `ItemEditForm` (`"item-file-error"`).
- Every id stays byte-identical.

### Tests

- New `src/lib/field-ids.test.ts`, written first: each id format, `errorIdFor` with and without an error.

## 5. Item Form Split

### Overview

The largest form components mix state with deeply nested markup:

- `FileUpload.tsx` (237 lines) holds a second component, `UploadProgress` (209–237), and an inline drop zone (186–198).
- `NewItemDialog.tsx` (197 lines) nests its Pro-gated file field five levels deep (150–167).
- `ItemEditForm.tsx` (172 lines) nests its file-replace field five levels deep (128–152).
- `ItemFieldInputs.tsx` (166 lines) picks the content editor inline (116–146) and builds the description `source` object in JSX props (75–82).

### Requirements

- Move `UploadProgress` to `src/components/items/UploadProgress.tsx`, unchanged.
- New `src/components/items/FileDropZone.tsx` takes the drop-zone `<label>` (`FileUpload.tsx:186-198`). Props: `inputId`, `type`, `prompt`, `isDragging`, `isInvalid`, `disabled`. The hidden `<input>` stays mounted in `FileUpload` (focus, comment at 150).
- New `src/components/items/NewItemFileField.tsx` takes `NewItemDialog.tsx:150-167` (`ProFeatureGate`, `ItemFormField`, `FileUpload`). Props: `type`, `upload`, `error`, `disabled`, `onChange`, `onUploadingChange`. It keeps `key={type}` on `FileUpload`, so switching type still resets the upload.
- New `src/components/items/ItemFileReplaceField.tsx` takes `ItemEditForm.tsx:128-152`. Props: `item`, `replacement`, `isUploading`, `error`, `disabled`, `onChange`, `onUploadingChange`. The refs and the dirty tracking stay in `ItemEditForm`.
- New `src/components/items/ItemContentField.tsx` takes `ItemFieldInputs.tsx:116-146`. Props: `id`, `isCode` (from `fields.language`), `value`, `language`, `error`, `onChange`. It keeps the `${id}-label` and `${id}-hint` wiring through the `id` it is given.
- In `ItemFieldInputs`, compute the description `source` as a `const` above the return.
- `NewItemDialog` keeps its state, reset-on-open, discard guard and submit; `ItemEditForm` keeps its state, refs and submit. `ItemDrawer` still remounts the edit form by `key`, so the lazy `useState` initialisers stay where they are.

### Tests

None (client components). Reopening New item must still start blank, and switching type must still clear the upload (see "Browser checks").

## 6. Command Palette Split

### Overview

`src/components/search/CommandPalette.tsx` (169 lines) holds four components: the dialog with its focus return and navigation, `SearchLoading` (99–105), `SearchResults` (114–160, ranks both lists and orders the groups) and `EmptyMessage` (163–169).

### Requirements

- Move `SearchResults` and `EmptyMessage` (107–169) to `src/components/search/SearchResults.tsx`, and `SearchLoading` to `src/components/search/SearchLoading.tsx`.
- The `<Suspense>` around `SearchResults` stays in `CommandPalette`, inside `<Command>`, so `useCommandState` still works.
- `SearchProvider.tsx` is not split (its hooks would have one caller each).

### Tests

None (client components).

## 7. Shared Dialogs and Cards

### Overview

Four shapes repeat across features:

- **Confirm-delete dialog:** `DeleteItemDialog.tsx:38-42, 69-101` and `DeleteCollectionDialog.tsx:42-46, 79-105` share the pending close guard, the Cancel / destructive Delete footer with spinner and the name span.
- **Labelled option select:** `LanguageSelect.tsx:23-48`, `EditorPreferencesForm.tsx:95-113` and `FavoritesSortSelect.tsx:37-49` share the trigger and list labelling.
- **Card heading:** `CardHeader` + `CardTitle` + `h1`/`h2` + `CardDescription`, 11 copies.
- **Billing redirect form:** `BillingActions.tsx:21-45, 55` and `UpgradeCheckoutForm.tsx:12-32, 42` share the idle state, the "Couldn't reach billing. Try again." fallback, the `useActionState` wrapper with `unstable_rethrow` and the alert line.

### Requirements

- **`ConfirmDeleteDialog`** (`src/components/shared/ConfirmDeleteDialog.tsx`, client):
  - Props: `open`, `onOpenChange`, `isPending`, `title`, `description: ReactNode`, `onConfirm`, `trigger?: ReactNode`.
  - It holds the `if (!open && isPending) return;` guard and today's footer (`AlertDialogAction` with `variant="destructive"`, `focusableWhenDisabled`, `aria-disabled:opacity-50`, spinner, "Deleting" / "Delete").
  - `trigger` renders inside `AlertDialog`; `DeleteItemDialog` passes its `AlertDialogTrigger`.
  - Both delete dialogs keep their own `useServerAction` handlers (toasts, close, `onNotFound`, redirect). `DeleteAccountDialog` is not changed.
- **`OptionSelect`** (`src/components/shared/OptionSelect.tsx`, client):
  - `OptionSelect<T extends string | number>({ labelId, valueId, value, options: { value: T; label: string }[], onChange: (next: T) => void, triggerClassName })`.
  - The trigger has `aria-labelledby={`${labelId} ${valueId}`}`; the list has `aria-labelledby={labelId}`; `null` values are ignored; item keys are `String(option.value) || "empty"`.
  - The label stays with the caller. `LanguageSelect`, `PreferenceSelect` and `FavoritesSortSelect` use it; Favorites keeps its own same-value check.
- **`EditorPreferencesForm.tsx` split:** move `PreferenceSelect`, `PreferenceSwitch` and `EditorPreferencesSkeleton` to their own files in `src/components/settings/`, and `ROW_CLASS` to `src/components/settings/preference-row.ts`. Update `SettingsContent`'s skeleton import.
- **`CardHeading`** (`src/components/shared/CardHeading.tsx`, server-safe, no hooks):
  - `CardHeading({ title: ReactNode, description?: ReactNode, as?: "h1" | "h2" })`, default `h2`, following `PlanCard`'s `titleAs`. The heading stays inside `CardTitle`, since `CardTitle` has no `render` prop.
  - Callers: `SettingsContent` (3), `BillingCard`, `ProfileStats`, `ResetPasswordPanel`, `VerifyEmailPanel` (2), and the sign-in, register and forgot-password pages (`h1`).
- **`SettingsContent.tsx` split:** new server components `EditorPreferencesCard.tsx` (with its inner `<Suspense>`), `ChangePasswordCard.tsx` and `DeleteAccountCard.tsx` (props `items`, `collections`, `hasPassword`) in `src/components/settings/`. `SettingsContent` keeps the fetch, the redirect and the demo branch.
- **`useBillingRedirectAction`** (`src/hooks/use-billing-redirect-action.ts`):
  - `useBillingRedirectAction(run: (formData: FormData) => Promise<BillingActionState>)` returns `[state, formAction, isPending]`.
  - `unstable_rethrow(error)` stays first in the `catch`, then the "Couldn't reach billing. Try again." state.
  - In `BillingActions`, `run` returns the idle state when no button matches. Both forms keep `{state.error && !isPending && <FormAlert … />}`.

### Tests

None (components and a client hook); `src/actions/billing.test.ts` stays unchanged and passing.

## 8. Form Validation

### Overview

Four forms check their fields in the browser before anything goes to the server, each with its own copy of the same code (`schema.safeParse(...)`, then `setFieldErrors(firstFieldErrors(...))`):

- `src/components/auth/SignInForm.tsx:29-41`
- `src/components/auth/RegisterForm.tsx:50-56`
- `src/components/auth/ResetPasswordForm.tsx:23-36`
- `src/components/settings/ChangePasswordForm.tsx:18-36`

The copies have drifted. When the check fails, only `ChangePasswordForm` (31–33) moves the cursor into the first field with an error, so a screen reader reads that field's label and its error (`aria-describedby`). The other three show the errors and leave focus on the submit button, where nothing is announced and a keyboard user must tab back to the field. Decided 2026-12-22: all four move focus, as change password does.

### Requirements

- New pure `firstInvalidField(names: readonly string[], errors: FieldErrors): string | null` in `src/lib/validations/field-errors.ts`: the first name in `names` that has an error, else `null`. Callers pass the form's field names in DOM order, so focus lands on the highest field on screen. That also fixes change password, which today focuses the first key of the errors object, and a refinement error such as a password mismatch can come before an earlier field there.
- New client hook `src/hooks/use-form-validation.ts`:
  - `useFormValidation<S extends z.ZodType>(schema: S)` returns `{ fieldErrors, setFieldErrors, validate }`.
  - `validate(form: HTMLFormElement): z.infer<S> | null` parses `Object.fromEntries(new FormData(form))` with `schema.safeParse`.
  - On failure it sets `firstFieldErrors(result.error)`, focuses the element named by `firstInvalidField` (the names of `form.elements` in order) and returns `null`.
  - On success it clears the errors and returns the parsed data.
- The 4 forms use it. Each keeps its own submit:
  - `SignInForm` and `ResetPasswordForm` keep `startTransition(() => formAction(formData))` with the same `FormData`.
  - `RegisterForm` keeps `postRegistration(result.data)` and its pending and error state.
  - `ChangePasswordForm` keeps `setState(INITIAL_STATE)` on failure and before submitting, and drops its own focus code.
- The hidden `callbackUrl` and `token` inputs pass through `FormData` to the server actions as today. The schemas are plain `z.object`s (none `.strict()`), so the hidden fields are stripped from the parsed data and parsing still passes.
- Error messages and the server-side checks are unchanged.

### Tests

- `firstInvalidField` cases in `src/lib/validations/field-errors.test.ts`, written first: the first erroring name in the given order (not the errors' key order), a name with no error skipped, no errors returning `null`.
- None for the hook (client hook, like the other client hooks).

## 9. Small Cleanups

### Requirements

- **`pluralize`:** new `src/lib/pluralize.ts`, `pluralize(count: number, singular: string, plural = `${singular}s`): string`, returning `` `${count} ${word}` ``. Used in `CollectionCard`, `CollectionsField`, `CollectionDetail`, `FavoriteCollectionRow`, `SearchResult` and `DeleteAccountDialog` (whose private copy goes).
- **`IDLE_ACTION_STATE`:** export `{ success: false, data: null, error: null }` from `src/lib/action-state.ts`. Used by `SignInForm`, `ForgotPasswordForm`, `ResendVerificationForm`, `ResetPasswordForm`, `ChangePasswordForm` and `useBillingRedirectAction`.
- **`SearchParams` type:** new `src/types/routing.ts` exporting `type SearchParams = Promise<Record<string, string | string[] | undefined>>`, replacing the 12 inline copies in `src/components/`.
- **`ResponsiveLabel`:** new `src/components/shared/ResponsiveLabel.tsx` (`<span className="sr-only sm:not-sr-only">`), replacing `ActionLabel` in `ItemDrawerActions` and `CollectionHeaderActions` and the inline span in `UpgradeLink`.
- **`FavoriteStarIcon`:** new `src/components/shared/FavoriteStarIcon.tsx`, `FavoriteStarIcon({ isFavorite })` rendering `<Star aria-hidden className={cn(isFavorite && "fill-yellow-400 text-yellow-400")} />`. Used in `ItemFavoriteButton`, `ItemDrawerActions`, `CollectionCardMenu` and `CollectionHeaderActions`. The static star in `CollectionCard.tsx:36` is not changed (see "Out of scope").
- **Type labels:** replace `type === "image" ? "Image" : "File"` in `NewItemDialog`, `ItemEditForm` and `ItemDetailBody` (2) with `ITEM_TYPE_META[type].singularLabel`.
- **Layout classes:** move `ITEM_GRID_CLASS` (`TypeItems.tsx:15`) and `FILE_LIST_CLASS` (`FileItems.tsx:11`) to new `src/components/items/item-layout-classes.ts`, so `CollectionContent` and `CollectionTypeSection` no longer import database-reading components for a class string.
- **Collection skeleton:** `CollectionSkeleton` renders `ItemGridSkeleton()` instead of repeating its `CardGridSkeleton` call.
- **Empty collections message:** export `NO_COLLECTIONS_MESSAGE` from new `src/lib/constants/collections.ts`, used by `CollectionsList` and `CollectionsField`.
- **PRO badge class:** export `PRO_BADGE_CLASS` from new `src/components/billing/pro-badge.ts`, used by `SidebarTypes` (adding its `shrink-0` and rail-hide classes) and `ProTypeTag`.
- **Billing toggle classes:** `BillingToggle` (`src/components/home/BillingPeriod.tsx:40`) uses `STRONG_BORDER_CLASS` (`border-white/15`) and `SURFACE_CLASS` (`bg-neutral-900/60`) from `home-classes.ts` instead of writing the classes out.
- **Checkout-canceled notice:** new `src/components/billing/CheckoutCanceledNotice.tsx` with today's `<p role="status">` markup and `CHECKOUT_CANCELED_MESSAGE`, used by `UpgradeContent` and `BillingCard`.
- **File icon in the drawer:** `FilePreview` keeps `ImageIcon` for `image/*` and uses `fileIcon(name)` from `src/lib/file-icons.ts` for everything else, rendered with `createElement` (see the `react-hooks/static-components` lesson). A `.json`, `.csv`, `.yaml`, `.txt` or `.md` file then shows the same icon in the drawer, the edit form and the files list.

### Tests

- New `src/lib/pluralize.test.ts`, written first: 0, 1 and 2, and a custom plural.
- One `IDLE_ACTION_STATE` case in `src/lib/action-state.test.ts`.
- `src/lib/file-icons.test.ts` stays unchanged and passing.
- List the new test files in `docs/test-files.md`.

## Browser checks

On development in Playwright as the demo user (Pro):

- **AI buttons:** Tab to Suggest tags, Generate, Optimize and Explain and press Enter; focus stays on each button while it waits (`document.activeElement`), each has `aria-busy="true"` while pending, and each result still shows. Suggest tags and Generate stay out of the tab order while there is no title or content.
- **Editors:** a snippet in the drawer shows Monaco with the saved preferences; Explain adds the Code / Explain tabs, ArrowLeft and ArrowRight switch them and move focus, and the panel ids match `aria-controls`. A note in the edit form switches Write / Preview by arrow keys. No console errors.
- **Suggestions:** accepting and dismissing tag chips moves focus to the next chip, then the input; "Use description" and Dismiss still work.
- **Item forms:** New item starts blank on every open; switching from File to Snippet clears the upload; a file uploads with progress and Create works; the edit form's Replace upload, Cancel and Save behave as before; error and hint ids still match `aria-describedby` on each field.
- **Command palette:** Ctrl+K, `devops` selects the collection, Enter opens it.
- **Deletes:** delete an item from the drawer and a collection from its page and from a card menu; Cancel, the pending spinner and the "no longer exists" path behave as before.
- **Selects and settings:** the language select, each editor preference select and the favorites sort keep their accessible names (label plus value); `/settings` renders all cards for a credentials account and the demo note for the demo account; the Billing card and `/upgrade` show the canceled notice for `?checkout=canceled`.
- **Form validation:** signed out, submit `/sign-in`, `/register` and `/reset-password` (with a reset token created by a scratchpad script) with empty fields; focus lands in the first empty field and the errors show; filled in correctly, each form submits as before (sign-in keeps the email after a wrong password). On `/settings` with a throwaway credentials account, a mismatched confirmation focuses "Confirm password" and a missing current password focuses "Current password".
- **Files:** a `.json` file shows the same icon in the files list and the drawer.
- **Layout:** 390 px iframes of `/dashboard`, `/items/snippets` and `/settings` have no horizontal overflow.

## Out of scope

- `useFileUpload` and the skeleton file moves: dropped by decision on 2026-12-15.
- Single-caller hooks (`useNewItemForm`, `useItemEditForm`, `useSearchItems`, `useCommandPaletteShortcut`): the global React rules say not to extract them.
- A shared pending label: decided 2026-12-22 to leave as is. App forms keep the spinner and "Saving"; auth and settings forms keep text with an ellipsis.
- The static star color in `CollectionCard.tsx:36` (`fill-note`, while every toggle is `fill-yellow-400`): decided 2026-12-22 to leave as is.
- A `useItemDetailRequest()` hook in `ItemDrawerProvider`: high risk to its late-answer guards.
- The small private helpers kept beside their only user (`PlanGate`, `Pricing`, `HomeNav`, `HomeFooter`, `Pagination`, `BillingActions` and others).
