# Refactor scan: `src/components/`

_2026-12-22 · code-scanner (split candidates) and refactor-scanner (duplicate code) subagents, read-only · at commit `9ca2557`_

**Status (2026-12-22):** specced in `context/features/component-refactors-spec.md`, except the items under "Not specced" at the end. `src/components/ui/` (shadcn) was skipped.

**Files read:** split scan 59 in full (all ~137 non-`ui` files sized by line count); duplicate scan 145 in the folder plus 14 elsewhere (hooks, `src/lib/action-state.ts`, `src/lib/file-icons.ts`, `src/lib/constants/item-types.ts`, the `(auth)` pages, `docs/audit-results/CODEBASE_SCAN.md`).

**Findings:** split candidates 0 critical, 0 high, 7 medium, 5 low; duplicates 1 high, 8 medium, 11 low.

Line numbers are from commit `9ca2557` and move as the spec's sections land.

## Split candidates

### Medium

1. **`src/components/items/CodeEditor.tsx`, 295 lines.** `CodeEditor` (60–213) holds the explain-tab state and arrow-key handler (83–89), the max-length trim (91–96), the fallback `<pre>` / `<textarea>` (99–112), the header with dots, tablist, language, Explain and Copy (125–171) and the code, explanation and status panels (173–210). `MonacoEditor` (226–295) builds a 40-line options literal inline (253–292). The CDN `loader.config` runs at module level (23–24). Split: `MonacoEditor.tsx` (with the loader config, `VERTICAL_PADDING` and `defineThemes`), a tab list, `CodeExplanationPanel.tsx` (192–204), and a pure `monacoEditorOptions()` in `src/lib/code-editor.ts`. Risk low.
2. **`src/components/items/FileUpload.tsx`, 237 lines.** `FileUpload` (32–207) mixes four state hooks and three refs, an unmount cleanup that aborts, revokes and discards (58–66), `startUpload` with race handling (76–112), four drag handlers and a three-state UI; a second component, `UploadProgress` (209–237), sits in the file. Split: move `UploadProgress` to its own file and extract the drop-zone `<label>` (186–198) as `FileDropZone`. A `useFileUpload` hook was dropped by decision on 2026-12-15.
3. **`src/components/items/NewItemDialog.tsx`, 197 lines.** Seven state hooks, reset-on-open adjusted during render (64–75), `requestClose`, `handleTypeChange`, `handleUploadChange`, `handleSubmit`, and a file field nested five levels deep (150–167). Split: `NewItemFileField.tsx` (150–167) and `useNewItemForm(open)` (53–59, 63–75, 92–110, 134–135). Risk medium: reopening must still start blank.
4. **`src/components/items/ItemEditForm.tsx`, 172 lines.** Two refs mirror state for the async upload callback (56–59); `reportDirty`, `setField`, `handleCollectionsChange` and `handleReplacementChange` (61–85) each write state, a ref and the dirty flag; the file field is nested five levels deep (128–152). Split: `ItemFileReplaceField.tsx` (128–152) and `useItemEditForm(item, onDirtyChange)` (45–59, 61–85). Risk medium: `ItemDrawer.tsx:59` remounts the form by `key`, which relies on the lazy `useState` initialisers (47, 49).
5. **`src/components/search/SearchProvider.tsx`, 108 lines.** Context, fetch-and-abort on open (54–64), route-change close (68–73) and a document keydown listener with five guards (75–92). Split: `useSearchItems(isOpen)` and `useCommandPaletteShortcut({ isOpen, onOpen, onClose })`. Risk low.
6. **`src/components/search/CommandPalette.tsx`, 169 lines, four components.** `SearchResults` (114–160) ranks and orders groups; the parent owns the dialog, focus return and navigation. Split: `SearchResults.tsx` (with `EmptyMessage`) and `SearchLoading.tsx`. Risk low.
7. **`src/components/items/TagsField.tsx` (157) and `DescriptionField.tsx` (148).** Each holds the input, the AI request and the suggestion UI. Split: `TagSuggestionList.tsx` (114–150, forwards the list `ref` that `removeSuggestion` queries at 71) and `DescriptionSuggestion.tsx` (119–141). Risk low.

### Low

8. **`src/components/settings/SettingsContent.tsx`, 104 lines.** Data fetch plus three inline card shells (33–48, 73–83, 85–101). Split into `EditorPreferencesCard`, `ChangePasswordCard` and `DeleteAccountCard` server components.
9. **`src/components/items/MarkdownEditor.tsx`, 140 lines.** Preview panel built as a variable (58–76) and a tab list inside the header (50–56, 90–113). Split: `MarkdownPreviewPanel.tsx` and the shared tab list (duplicate item 3).
10. **`src/components/items/ItemFieldInputs.tsx`, 166 lines.** The content field picks `CodeEditor` or `MarkdownEditor` inline (116–146); the description `source` object is built in JSX props (75–82). Split: `ItemContentField.tsx`; compute `source` above the return.
11. **`src/components/settings/EditorPreferencesForm.tsx`, 171 lines, four components.** Move `PreferenceSelect`, `PreferenceSwitch` and the exported `EditorPreferencesSkeleton` to their own files, `ROW_CLASS` to a shared module.
12. **Layout constants in data-loading components.** `ITEM_GRID_CLASS` (`TypeItems.tsx:15`, a server component that queries the database) and `FILE_LIST_CLASS` (`FileItems.tsx:11`) are imported by the collection components only for a class string. Move both to `src/components/items/item-layout-classes.ts`. Moving the skeletons was dropped by decision on 2026-12-15.

### Needs a human look

- `ItemDrawerProvider.tsx:32-140`: a `useItemDetailRequest()` hook could own the request lifecycle, but the `openItemIdRef` race guards are interleaved with open and close state. Modest payoff, high risk.
- "One component per file" comes from the global React rules, not `context/coding-standards.md`. About 20 files keep small private helpers (`PlanGate`, `Pricing`, `HomeNav`, `HomeFooter`, `Pagination`, `BillingActions`, `ToolMarks` and others); each is cohesive and too small to be worth a file.

### Checked and clean

`EditCollectionDialog` (127), `DeleteAccountDialog` (111), `RegisterForm` (107), `DeleteCollectionDialog` (106), `NewCollectionDialog` (104) and `DeleteItemDialog` (102) each do one job. No component is defined inside another, and deepest JSX is about 5 levels (items 3 and 4).

## Duplicate code

### High

1. **AI action button, 4 copies, drifted.** `TagsField.tsx:85-97`, `DescriptionField.tsx:87-101`, `OptimizePromptButton.tsx:30-44`, `ExplainCodeButton.tsx:31-43`: the same ghost `xs` button with `AI_ACTION_CLASS`, a spinner or Sparkles icon and a pending label. Only Optimize has `focusableWhenDisabled` (`:38`), so Suggest tags, Generate and Explain drop keyboard focus to the page while pending (recorded twice in history as an unfixed Low). Only Tags and Description set `aria-busy` (`:92`, `:94`). Extract `AiActionButton`.

### Medium

2. **Confirm-delete dialog shell.** `DeleteItemDialog.tsx:38-42, 69-101` and `DeleteCollectionDialog.tsx:42-46, 79-105` share the pending close guard, the Cancel / destructive Delete footer with spinner and the name span. Extract `ConfirmDeleteDialog` with a `trigger` slot. `DeleteAccountDialog` stays out (form with a confirmation field).
3. **Editor tab list.** `CodeEditor.tsx:74-89, 132-155` and `MarkdownEditor.tsx:43-56, 90-113` share the `tabRefs` record, `useId` ids, the ArrowLeft / ArrowRight handler and the button classes. Extract `EditorTabList`.
4. **Card heading, 11 copies.** `CardHeader` + `CardTitle` + `h1`/`h2` + `CardDescription` in `SettingsContent.tsx` (×3), `BillingCard.tsx`, `ProfileStats.tsx`, `ResetPasswordPanel.tsx`, `VerifyEmailPanel.tsx` (×2) and the sign-in, register and forgot-password pages. Extract `CardHeading`.
5. **Labelled option Select, 3 copies.** `LanguageSelect.tsx:23-48`, `EditorPreferencesForm.tsx:95-113`, `FavoritesSortSelect.tsx:37-49`, with the same trigger and list labelling and the same comment. The 2026-12-21 scan waited for a third copy; `FavoritesSortSelect` already was one. Extract `OptionSelect`.
6. **Field-id convention.** `${id}-label`, `-error` and `-hint` are defined in `ItemFormField.tsx:18, 34-44` and re-derived in about 10 places (`CollectionsField`, `ItemFieldInputs`, `CollectionFormFields`, `TagsField`, `DescriptionField`, `LanguageSelect`, `NewItemDialog`, `ItemEditForm`); `CollectionsField` writes the error / hint `<p>` by hand twice. Extract `fieldIds()` and `FieldMessage`.
7. **Client-side Zod pre-validation, 4 copies, drifted.** `SignInForm`, `ResetPasswordForm`, `ChangePasswordForm`, `RegisterForm`. Only `ChangePasswordForm` moves focus to the first invalid field.
8. **File icon rule.** `FilePreview.tsx:19` picks the icon by MIME type (image, pdf, else `File`); `FileRow` uses `fileIcon(name)` from `src/lib/file-icons.ts` by extension. A `.json`, `.csv`, `.yaml`, `.txt` or `.md` file shows a specific icon in the list and a generic one in the drawer.
9. **Billing redirect form state.** `BillingActions.tsx:21-45, 55` and `UpgradeCheckoutForm.tsx:12-32, 42` share `INITIAL_STATE`, the "Couldn't reach billing. Try again." fallback, the `useActionState` wrapper with `unstable_rethrow` and the alert line. Extract `useBillingRedirectAction`.

### Low

10. `pluralize(count, word)`: 6 copies (`CollectionCard`, `CollectionsField`, `CollectionDetail`, `FavoriteCollectionRow`, `SearchResult`, `DeleteAccountDialog`).
11. Idle action state `{ success: false, data: null, error: null }`: 7 copies (5 auth and settings forms, `BillingActions`, `UpgradeCheckoutForm`).
12. Pending button label (spinner plus "Saving" / "Deleting"): 6 copies.
13. `ActionLabel` (`sr-only sm:not-sr-only`): `ItemDrawerActions`, `CollectionHeaderActions`, inline in `UpgradeLink`.
14. Favorite star icon: 4 copies of `<Star className={cn(isFavorite && "fill-yellow-400 text-yellow-400")} />`.
15. `SearchParams` type `Promise<Record<string, string | string[] | undefined>>`: 12 copies.
16. `type === "image" ? "Image" : "File"`: 4 copies, where `ITEM_TYPE_META[type].singularLabel` exists.
17. `CollectionSkeleton` (`CollectionContent.tsx:35`) repeats what `ItemGridSkeleton()` renders.
18. "No collections yet. Create one with New collection in the top bar.": `CollectionsList.tsx:20` and `CollectionsField.tsx:16`.
19. PRO badge class: `SidebarTypes.tsx:29-34` and `ProTypeTag.tsx:13-19`.
20. `BillingToggle` (`BillingPeriod.tsx:40`) hard-codes `border-white/15 bg-neutral-900/60` where `STRONG_BORDER_CLASS` and `SURFACE_CLASS` exist; checkout-canceled notice markup in `UpgradeContent.tsx:39-41` and `BillingCard.tsx:65-69`.

### Leave as is

Per-type list markup (`TypeItems`, `FileItems`, `CollectionTypeSection`); the optimistic logic of `EditorPreferencesProvider` and `use-optimistic-toggle`; reset-on-open in the two New dialogs; editor and homepage traffic-light dots; homepage check marks; dashboard and profile stat tiles; `ItemDrawerProvider`'s repeated close steps; the two `getSession()` reads on the homepage; `SearchTrigger`.

### Needs a human look

- **Pending-label convention:** app forms show a spinner and "Saving"; auth and settings forms show text with an ellipsis (`SignInForm.tsx:82`, `ResetPasswordForm.tsx:64`, `ResendVerificationForm.tsx:36`, `RegisterForm.tsx:103`, `ForgotPasswordForm.tsx:25`, `ChangePasswordForm.tsx:80`, `DeleteAccountDialog.tsx:105`, `UserMenu.tsx:64`). `/settings` shows both.
- **Star colors:** the static star in `dashboard/CollectionCard.tsx:36` is `fill-note text-note` (#fde047); every toggle is `fill-yellow-400`.

### Already shared

Server actions go through `useServerAction`; plan hints through `WhenFreePlan` / `WhenProAccess`; copy buttons through `CopyIconButton` or `useCopyToClipboard`; favorite and pin controls through `useFavoriteToggle` / `useOptimisticToggle`; item forms through `ItemFieldInputs` and `ItemFormField`; page headings through `PageTitle`; sidebar links through `SidebarNavLink`; grids through `ITEM_GRID_CLASS`, `FILE_LIST_CLASS`, `COLLECTION_GRID_CLASS` and `CardGridSkeleton`.

## Not specced

- `useFileUpload` hook and the skeleton file moves: dropped by decision on 2026-12-15.
- The split scan's single-caller hooks (`useNewItemForm`, `useItemEditForm`, `useSearchItems`, `useCommandPaletteShortcut`): the global React rules say not to extract a hook with one caller, so those components split into components only, and `SearchProvider` stays as is.
- Low 12 (pending label) and the static star color in `CollectionCard.tsx:36`: decided 2026-12-22 to leave as is.
- The `ItemDrawerProvider` hook and the "one component per file" helpers.
