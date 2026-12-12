# Item CRUD Architecture

A design for creating, reading, updating and deleting items of all 7 system types (roadmap step 8, with hooks for steps 9, 11, 14 and 16). Nothing here is built yet.

Three rules shape it:

1. **All item mutations live in one server action file**, `src/actions/items.ts`.
2. **All item reads live in `src/lib/db/`** and are called directly from server components.
3. **One dynamic route, `/items/[type]`, serves every type.** Shared components adapt to the type; actions never branch on it.

Sources: `context/project-overview.md`, `docs/item-types.md`, `prisma/schema.prisma`, `src/lib/constants/item-types.ts`, the existing actions, `lib/db` modules, pages and components, and the Next.js 16 docs bundled in `node_modules/next/dist/docs/` (`dynamic-routes.md`, `generate-static-params.md`, `refresh.md`, `revalidatePath.md`). The research prompt names `docs/content-types.md` and `src/lib/constants.tsx`; neither exists, and `docs/item-types.md` and `src/lib/constants/item-types.ts` hold that content.

_Researched 2026-12-11._

---

## File structure

New files are marked **new**; changed files are marked **edit**.

```
src/
├── actions/
│   └── items.ts                     new: createItem, updateItem, deleteItem (all mutations)
├── app/(app)/items/[type]/
│   ├── page.tsx                     new: one page for all 7 types
│   └── error.tsx                    new: ErrorFallback, like dashboard/ and profile/
├── components/items/
│   ├── ItemsPageHeader.tsx          new: icon, label, "New <type>" button (static)
│   ├── ItemsByType.tsx              new: async server component: session, query, list
│   ├── ItemDrawerSlot.tsx           new: async server component: reads ?item=, loads the item
│   ├── ItemDrawer.tsx               new: client: shadcn Sheet, view or edit mode
│   ├── ItemForm.tsx                 new: client: shared fields + content field by type
│   ├── ItemContentField.tsx         new: client: picks the editor for the type
│   ├── ItemContentView.tsx          new: picks the read-only view for the type
│   ├── fields/                      new: CodeField, MarkdownField, UrlField, FileField
│   ├── views/                       new: CodeView, MarkdownView, LinkView, FileView
│   └── DeleteItemDialog.tsx         new: client: shadcn alert-dialog + deleteItem
├── lib/
│   ├── constants/item-types.ts      edit: typeFromRouteSegment(), editor kind per type
│   ├── db/items.ts                  edit: getItemsByType, getItemById
│   ├── db/item-types.ts             edit: getSystemItemType(slug) with id + contentType
│   └── validations/items.ts         new: Zod schemas shared by forms and actions
└── proxy.ts                         edit: add "/items/:path*" to the matcher
```

The dashboard's `ItemList`, `ItemRow` and `EmptyState` (`src/components/dashboard/`) are reused as they are. Moving them to `components/items/` is optional and can wait until a third caller needs them.

---

## How `/items/[type]` routing works

### URL segment vs. type slug

Routes use the plural label (`/items/snippets`), the database uses the singular slug (`snippet`). `ITEM_TYPE_META[slug].route` already holds the full path, so the mapping is derived from it, not stored twice:

```ts
// src/lib/constants/item-types.ts
export function typeFromRouteSegment(segment: string): SystemTypeSlug | null {
  return SYSTEM_TYPE_SLUGS.find((slug) => ITEM_TYPE_META[slug].route === `/items/${segment}`) ?? null;
}
```

The sidebar links (`SidebarTypes.tsx`) already point at these routes, so nothing there changes.

### Params under Cache Components

`next.config.ts` enables `cacheComponents`. The Next 16 docs give two options for dynamic segments: wrap every `params` read in `<Suspense>`, or return sample params from `generateStaticParams`. With Cache Components it **must return at least one param** (an empty array is a build error), and `dynamicParams` is not available.

The type list is a fixed set of 7, known at build time, so the page returns all of them. It needs no database:

```tsx
// src/app/(app)/items/[type]/page.tsx (sketch)
export function generateStaticParams() {
  return SYSTEM_TYPE_SLUGS.map((slug) => ({ type: ITEM_TYPE_META[slug].route.split("/").pop()! }));
}

export default async function ItemsPage({ params, searchParams }: PageProps<"/items/[type]">) {
  const type = typeFromRouteSegment((await params).type);
  if (!type) notFound(); // e.g. /items/videos

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <ItemsPageHeader type={type} />                  {/* static shell */}
      <Suspense fallback={null}>
        <RequireSession callbackUrl={ITEM_TYPE_META[type].route} />
      </Suspense>
      <Suspense fallback={<CardGridSkeleton … />}>
        <ItemsByType type={type} />                    {/* session + database, request time */}
      </Suspense>
      <Suspense fallback={null}>
        <ItemDrawerSlot type={type} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
```

- Each of the 7 pages prerenders a static shell (header, skeletons). The item list and the drawer stream in at request time, like `/dashboard` and `/profile` today.
- An unknown segment is not prerendered; it renders on request and hits `notFound()`.
- `searchParams` is runtime data, so it is passed down as a promise and only awaited inside `ItemDrawerSlot`'s `<Suspense>`.
- After adding the route, run `npx next typegen` before `npx tsc --noEmit`, or `PageProps<"/items/[type]">` is unknown (see `context/lessons.md`).

### Auth

- `src/proxy.ts`: add `"/items/:path*"` to `config.matcher`. Without it, a signed-out visitor gets the page shell instead of a redirect.
- The proxy only decodes the cookie. `RequireSession` (in `<Suspense>`) catches a session whose user was deleted, and every server component and action calls `auth()` itself.
- These pages read the **signed-in user's** items, like `/profile`. The dashboard still reads the demo user through `getCurrentUserId()`, so a real user's new items will not show on `/dashboard` until it moves to the session too. That switch should ship with, or before, item CRUD.

### Opening, creating and editing

The drawer is driven by the URL, so the back button closes it and a link to an item can be shared:

| URL                              | Drawer                                    |
| -------------------------------- | ----------------------------------------- |
| `/items/snippets`                | closed                                    |
| `/items/snippets?item=<id>`      | item in view mode, "Edit" switches to form |
| `/items/snippets?item=new`       | empty form for a new snippet              |

`ItemDrawerSlot` reads `item` from `searchParams`, loads the item with `getItemById(userId, id)` (or nothing for `new`), and renders `ItemDrawer`. An id that does not exist or belongs to someone else gives `null`, and the drawer stays closed. Rows in `ItemRow` become links to `?item=<id>`.

---

## Data flow

```mermaid
flowchart LR
    subgraph Server["Server components (request time, in Suspense)"]
        Page["items/[type]/page.tsx"] --> List["ItemsByType"]
        Page --> Slot["ItemDrawerSlot"]
        List --> DB["lib/db/items.ts<br/>getItemsByType"]
        Slot --> DB2["lib/db/items.ts<br/>getItemById"]
    end
    subgraph Client["Client components"]
        Drawer["ItemDrawer"] --> Form["ItemForm"]
        Form --> Field["ItemContentField<br/>(editor by type)"]
        Drawer --> Del["DeleteItemDialog"]
    end
    Slot --> Drawer
    Form -- "createItem / updateItem" --> Actions["actions/items.ts"]
    Del -- "deleteItem" --> Actions
    Actions --> Prisma[("Prisma")]
    Actions -- "revalidatePath('/', 'layout')" --> Page
```

Reads go server component → `lib/db` → Prisma. Writes go client form → server action → Prisma, then revalidate. Client components never import `lib/db` or Prisma.

---

## Queries: `src/lib/db/`

Every query takes `userId` first and filters by it (security rule 1). Nothing is fetched by `id` alone.

| Function                                  | File            | Returns                                                                                       |
| ----------------------------------------- | --------------- | --------------------------------------------------------------------------------------------- |
| `getItemsByType(userId, type)`            | `items.ts`      | `ItemSummary[]`: `where: { userId, itemType: { name: type, isSystem: true } }`, pinned first, then `updatedAt desc`, `id` as tie-break, `take` a cap (see below) |
| `getItemById(userId, id)`                 | `items.ts`      | `ItemDetail \| null`: every payload field, `language`, flags, tags, collection names, and the type's `name` + `contentType` |
| `getSystemItemType(slug)`                 | `item-types.ts` | `{ id, name, contentType } \| null`: the `itemTypeId` and editor input a "new" form needs     |

- `ItemSummary` and `itemSummarySelect` already exist and drive `ItemRow`; `getItemsByType` reuses them, so a list row on `/items/snippets` looks like one on the dashboard.
- `ItemDetail` is a new interface next to `ItemSummary`. It replaces the password-style rule in `users.ts`: return what the UI needs, never the raw row.
- **Cap the list.** Free users have at most 50 items, Pro is unlimited. Use a `take` constant (e.g. `ITEMS_PAGE_SIZE = 100`) now and add cursor pagination (`cursor: { id }`, `skip: 1`) once a Pro account gets near it.
- Existing index `@@index([userId, itemTypeId])` serves the list query.

---

## Mutations: `src/actions/items.ts`

One `"use server"` file. Each action follows the order used in `src/actions/profile.ts`:

1. `auth()` → `userId`, else `{ success: false, error: "Your session has ended. Sign in again." }`.
2. Validate `FormData` with Zod (`src/lib/validations/items.ts`).
3. Check ownership and type in the query itself (`where: { id, userId }`).
4. Write with Prisma inside `try/catch`; log the error, return a generic message.
5. `revalidatePath("/", "layout")`, then return `{ success, data, error }`.

| Action                  | Input                                                                 | `data` on success |
| ----------------------- | --------------------------------------------------------------------- | ----------------- |
| `createItem(formData)`  | `itemTypeId`, `title`, `description`, `tags`, content payload          | `{ id }`          |
| `updateItem(formData)`  | `id`, `title`, `description`, `tags`, content payload                  | `{ id }`          |
| `deleteItem(formData)`  | `id`                                                                  | `null`            |

Later steps add to the same file: `toggleFavorite`, `togglePin`, `markItemUsed` (sets `lastUsedAt` on open or copy) for step 11, and collection assignment for step 10.

### Actions are type-agnostic

Actions never check `if (type === "snippet")`. They branch on the type's **content type**, which is data from the database:

```ts
// src/lib/validations/items.ts (sketch)
export const itemBaseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(32)).max(10).default([]),
});

export const CONTENT_SCHEMAS = {
  TEXT: z.object({ content: z.string().max(100_000), language: z.string().max(32).optional() }),
  URL: z.object({ url: z.url() }),
  FILE: z.object({ fileKey: z.string(), fileName: z.string(), fileSize: z.number().int(), mimeType: z.string() }),
} satisfies Record<ContentType, z.ZodType>;
```

`createItem` loads the type the user is allowed to use:

```ts
const itemType = await prisma.itemType.findFirst({
  where: { id: itemTypeId, OR: [{ isSystem: true, userId: null }, { userId }] },
  select: { id: true, contentType: true },
});
```

then parses the payload with `CONTENT_SCHEMAS[itemType.contentType]` and writes `null` to every payload field outside that content type. That enforces, on the server, the rule the schema cannot: a link has a `url` and no `content`, a snippet has `content` and no `url`. Custom types (future) get the same path for free.

`updateItem` reads the existing item's content type with `findFirst({ where: { id, userId } })` and validates against it. Changing an item's type is out of scope for v1.

### Rules handled in actions

| Rule                                | How                                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| Ownership                           | `update`/`delete` use `where: { id, userId }`; `deleteMany` with a count of 0 answers "Item not found" |
| Tags per user                       | `connectOrCreate` on `userId_name`, as in `prisma/seed.ts`; on update, `set: []` then `connectOrCreate` |
| Free limit (50 items), step 16      | count + create in one transaction, behind a `FEATURE_GATING_ENABLED` reader in `src/lib/flags.ts`; a count-then-insert needs a `Serializable` transaction (lesson "Moving work into `after()`...") |
| Pro-only files and images, step 16  | reject content type `FILE` unless `user.isPro`, same flag. Keyed on content type, not on type name  |
| File uploads, step 14               | until then `createItem` rejects `FILE` with "File uploads are not available yet"; `deleteItem` will delete the R2 object after the row |
| Downgrade policy                    | only `createItem` checks limits; update and delete always work over the limit                       |

### Revalidation

The item reads are not cached (`"use cache"`); they run per request because they read the session. A mutation still has to refresh what the client already has: the current list, the open drawer, and other routes the router has prefetched (dashboard pinned, recent and stats, profile counts, sidebar collection dots). The Next 16 docs say `refresh()` only reruns the current route and does not clear other prefetched routes, while `revalidatePath` does. So actions call `revalidatePath("/", "layout")` after a successful write.

---

## Where type-specific logic lives

Only in components, through `ITEM_TYPE_META`. Actions and `lib/db` know content types, never type names.

Add one field to `ItemTypeMeta` in `src/lib/constants/item-types.ts`:

```ts
editor: "code" | "markdown" | "url" | "file";
```

| Type    | Content type | `editor`   | Edit field                                   | View                                         |
| ------- | ------------ | ---------- | -------------------------------------------- | -------------------------------------------- |
| snippet | `TEXT`       | `code`     | `CodeField`: monospace editor + `language` select | `CodeView`: highlighted, copy button     |
| command | `TEXT`       | `code`     | `CodeField` (language defaults to `bash`)    | `CodeView`                                   |
| prompt  | `TEXT`       | `markdown` | `MarkdownField`                              | `MarkdownView` + copy button                 |
| note    | `TEXT`       | `markdown` | `MarkdownField`                              | `MarkdownView` (sanitized, security rule 8)  |
| link    | `URL`        | `url`      | `UrlField`                                   | `LinkView`: favicon, host, opens in new tab  |
| file    | `FILE`       | `file`     | `FileField`: upload (step 14)                | `FileView`: name, size, presigned download   |
| image   | `FILE`       | `file`     | `FileField` (image MIME types)               | `FileView` with image preview                |

`ItemContentField` and `ItemContentView` are the only switches on `editor`. Every other component (header, list, row, drawer, form shell, delete dialog) reads only `label`, `singularLabel`, `icon` and color classes, which all types have. Adding a type means one `ITEM_TYPE_META` entry, one seed row and one `@theme` color; adding an editor kind means one field and one view.

Step 9 (Markdown editor, syntax highlighting, copy to clipboard) only fills in `fields/` and `views/`; the route, actions and queries do not change.

---

## Component responsibilities

| Component           | Kind                | Does                                                                                         | Does not                         |
| ------------------- | ------------------- | -------------------------------------------------------------------------------------------- | -------------------------------- |
| `page.tsx`          | server              | maps segment to type, `notFound()`, lays out header and three `<Suspense>` boundaries        | read the session or the database |
| `ItemsPageHeader`   | server (static)     | type icon, label, "New <type>" link to `?item=new`                                           | fetch anything                   |
| `ItemsByType`       | server (async)      | `auth()`, `getItemsByType`, renders `ItemList` with a type-specific empty message             | handle forms                     |
| `ItemDrawerSlot`    | server (async)      | awaits `searchParams`, `getItemById` or `getSystemItemType` for `new`, renders `ItemDrawer`  | render anything when `item` is absent or not found |
| `ItemDrawer`        | client              | shadcn `Sheet` from the right; closes by removing `item` from the URL; switches view and edit | call Prisma                      |
| `ItemForm`          | client              | title, description, tags; `ItemContentField`; client-side Zod check; calls `createItem` / `updateItem` with `useActionState`; shows `error` like the profile forms | know which type it is beyond `editor` |
| `ItemContentField`  | client              | picks `CodeField` / `MarkdownField` / `UrlField` / `FileField` by `editor`                   | validate (the form and action do) |
| `ItemContentView`   | server or client    | picks `CodeView` / `MarkdownView` / `LinkView` / `FileView` by `editor`                       | edit                             |
| `DeleteItemDialog`  | client              | shadcn `alert-dialog` confirm, calls `deleteItem`, closes the drawer on success               | delete files itself              |
| `ItemList` / `ItemRow` | server (reused)  | list and row look shared with the dashboard; row links to `?item=<id>`                       | change per type beyond meta      |

Toasts on create, update, delete and copy are in the UI guidelines but no toast library is installed yet (forms show errors inline today). Adding one (e.g. shadcn `sonner`) is a separate decision.

---

## Open questions

1. **Dashboard user.** Switch `DashboardItems`, `StatsOverview` and `RecentCollections` from `getCurrentUserId()` to the session before or with this work?
2. **Drawer on the dashboard.** Should dashboard rows open the same drawer (`/dashboard?item=<id>`)? The design allows it: `ItemDrawerSlot` needs only `searchParams`.
3. **Type change on edit.** Allow moving an item between types with the same content type (snippet ↔ command), or keep type fixed?
4. **Rate limiting.** Item writes are not rate-limited. Add a per-user limit in `RATE_LIMITS` to stop scripted spam, or rely on the 50-item free limit?
5. **List cap.** Confirm `ITEMS_PAGE_SIZE` and when cursor pagination is needed.
