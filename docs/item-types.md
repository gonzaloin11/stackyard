# Item Types

DevStash has 7 system item types. Each item belongs to exactly one type, and the type decides what the item stores (its content type), its icon, its color and its route.

Sources: `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/seed-data.ts`, `src/lib/constants/item-types.ts`, `src/app/globals.css`, `context/project-overview.md`, and the components that read `ITEM_TYPE_META`. The research prompt names `src/lib/constants.tsx`; that file does not exist, and the constants live in `src/lib/constants/item-types.ts`.

_Researched 2026-12-11._

---

## Overview

| Type    | Seed id       | Lucide icon  | Hex       | Content type | Route             | Tier |
| ------- | ------------- | ------------ | --------- | ------------ | ----------------- | ---- |
| snippet | `sys_snippet` | `Code`       | `#3b82f6` | `TEXT`       | `/items/snippets` | Free |
| prompt  | `sys_prompt`  | `Sparkles`   | `#8b5cf6` | `TEXT`       | `/items/prompts`  | Free |
| command | `sys_command` | `Terminal`   | `#f97316` | `TEXT`       | `/items/commands` | Free |
| note    | `sys_note`    | `StickyNote` | `#fde047` | `TEXT`       | `/items/notes`    | Free |
| link    | `sys_link`    | `Link`       | `#10b981` | `URL`        | `/items/links`    | Free |
| file    | `sys_file`    | `File`       | `#6b7280` | `FILE`       | `/items/files`    | Pro  |
| image   | `sys_image`   | `Image`      | `#ec4899` | `FILE`       | `/items/images`   | Pro  |

The order above is `SYSTEM_TYPE_SLUGS`, which is also the order of the sidebar.

---

## Per type

Every type also uses the shared fields listed under [Shared properties](#shared-properties). "Key fields" below are the type-specific ones.

### Snippet

- **Icon / color:** `Code`, `#3b82f6` (blue). Tailwind token `--color-snippet`.
- **Purpose:** reusable code: hooks, helpers, components, config files such as a Dockerfile.
- **Content type:** `TEXT`.
- **Key fields:** `content` (the code, `@db.Text`), `language` (syntax highlighting, e.g. `typescript`, `dockerfile`).
- **Labels:** "Snippets" / "Snippet".
- **Seed data:** 4 items (3 in React Patterns, 1 in DevOps), all with `language` set.

### Prompt

- **Icon / color:** `Sparkles`, `#8b5cf6` (purple). Token `--color-prompt`.
- **Purpose:** AI prompts, system messages and workflow instructions. Target of the planned Pro "Prompt optimizer".
- **Content type:** `TEXT`.
- **Key fields:** `content` (the prompt text, may hold placeholders such as `{{diff}}` or `{{code}}`). `language` is not set in the seed.
- **Labels:** "Prompts" / "Prompt".
- **Seed data:** 3 items in AI Workflows.

### Command

- **Icon / color:** `Terminal`, `#f97316` (orange). Token `--color-command`.
- **Purpose:** shell, git, Docker and npm one-liners you would otherwise dig out of bash history.
- **Content type:** `TEXT`.
- **Key fields:** `content` (usually one line), `language` (`bash` in every seeded command).
- **Labels:** "Commands" / "Command".
- **Seed data:** 5 items (4 in Terminal Commands, 1 in DevOps).

### Note

- **Icon / color:** `StickyNote`, `#fde047` (yellow). Token `--color-note`.
- **Purpose:** free-form Markdown notes: explanations, course notes, documentation.
- **Content type:** `TEXT`.
- **Key fields:** `content` (Markdown). `language` is not meaningful for plain notes.
- **Labels:** "Notes" / "Note".
- **Seed data:** none.
- **Other use:** the yellow `note` token also colors the favorite star on collection cards (`fill-note text-note` in `CollectionCard.tsx`).

### Link

- **Icon / color:** `Link`, `#10b981` (emerald). Token `--color-link`.
- **Purpose:** bookmarks to docs, tools and references.
- **Content type:** `URL`.
- **Key fields:** `url`. `content` is unused.
- **Labels:** "Links" / "Link".
- **Seed data:** 6 items (4 in Design Resources, 2 in DevOps).

### File (Pro)

- **Icon / color:** `File`, `#6b7280` (gray). Token `--color-file`.
- **Purpose:** uploaded documents and context files.
- **Content type:** `FILE`.
- **Key fields:** `fileKey` (private R2 object key, never a public URL), `fileName`, `fileSize` (bytes), `mimeType`.
- **Labels:** "Files" / "File". `proOnly: true`.
- **Seed data:** none. Uploads (roadmap step 14) are not built.

### Image (Pro)

- **Icon / color:** `Image`, `#ec4899` (pink). Token `--color-image`.
- **Purpose:** screenshots, diagrams and other images.
- **Content type:** `FILE`.
- **Key fields:** same as File: `fileKey`, `fileName`, `fileSize`, `mimeType` (an image MIME type).
- **Labels:** "Images" / "Image". `proOnly: true`.
- **Seed data:** none.

---

## Classification by content type

`ContentType` is an enum on `ItemType`, not on `Item`, so a type's storage cannot drift per item.

| Content type | Types                              | Field that holds the payload                         | Unused payload fields                         |
| ------------ | ---------------------------------- | ---------------------------------------------------- | --------------------------------------------- |
| `TEXT`       | snippet, prompt, command, note     | `content` (`@db.Text`), plus optional `language`     | `url`, `fileKey`, `fileName`, `fileSize`, `mimeType` |
| `URL`        | link                               | `url`                                                | `content`, `language`, file fields            |
| `FILE`       | file, image                        | `fileKey` + `fileName`, `fileSize`, `mimeType`       | `content`, `url`, `language`                  |

All payload fields on `Item` are nullable. Nothing in the schema or the database checks that an item fills the field its content type expects; that check belongs in the Zod schemas of the future items CRUD (roadmap step 8).

Planned file rules from the project overview: private R2 bucket, presigned `PUT` for upload and expiring presigned `GET` for download, server-side max size (10 MB proposed, open decision 2) and MIME allowlist, R2 object deleted with its item.

---

## Shared properties

### `ItemType` record

| Field         | Value for system types                               |
| ------------- | ---------------------------------------------------- |
| `id`          | fixed `sys_<name>` so the seed upsert is idempotent  |
| `name`        | singular slug (`snippet`, ...)                       |
| `icon`        | Lucide icon name as a string                         |
| `color`       | hex string                                           |
| `contentType` | `TEXT`, `URL` or `FILE`                              |
| `isSystem`    | `true`                                               |
| `userId`      | `null` (a non-null `userId` marks a custom type)     |

`@@unique([name, userId])` does not stop duplicate system types, because Postgres treats `NULL`s as distinct; the fixed ids do that instead.

### `Item` fields every type uses

`title`, `description`, `isFavorite`, `isPinned`, `lastUsedAt`, `createdAt`, `updatedAt`, `userId`, `itemTypeId`, tags (`Tag[]`, per user) and collections (many-to-many through `ItemCollection`).

### Relations and rules

- `Item → ItemType` is `onDelete: Restrict`: a type can't be deleted while items use it. This is why account deletion removes items before the user.
- `Collection.defaultTypeId` can point to any type (pre-selected when creating inside the collection), `onDelete: SetNull`.
- Index `@@index([userId, itemTypeId])` serves per-type listings and counts.

### Custom types (future, Pro)

The schema already supports user-owned types (`ItemType.userId`). Code treats any type that is not a system slug as unknown: `isSystemTypeSlug()` filters it out, `ItemRow` shows it with a neutral `File` icon and border and no type tag, and collection type rankings and profile counts ignore it.

---

## Display differences

The UI does not read `icon` or `color` from the database. Each component looks the slug up in `ITEM_TYPE_META` (`src/lib/constants/item-types.ts`), which holds the Lucide component and literal Tailwind classes generated from the `@theme` tokens in `globals.css`:

| Meta field      | Example (snippet)   | Used by                                                                  |
| --------------- | ------------------- | ------------------------------------------------------------------------ |
| `label`         | `Snippets`          | sidebar, profile stats, icon `aria-label` on collection cards            |
| `singularLabel` | `Snippet`           | type tag in `ItemRow`                                                    |
| `icon`          | `Code`              | sidebar, `ItemRow`, `CollectionCard`, `ProfileStats`                     |
| `textClass`     | `text-snippet`      | icon color everywhere, type tag text                                     |
| `borderClass`   | `border-l-snippet`  | left border of `ItemRow` (pinned and recently used lists)                |
| `ringClass`     | `ring-snippet/60`   | `CollectionCard` ring, from the collection's most-used type              |
| `bgClass`       | `bg-snippet`        | dot next to recent collections in the sidebar, from the most-used type   |
| `route`         | `/items/snippets`   | sidebar link (the `/items/[type]` pages are not built yet)               |
| `proOnly`       | `false`             | outline `PRO` badge in the sidebar, hidden in the collapsed icon rail    |

Differences between types today:

- **Color and icon** are the only visual differences in built screens. Item rows look the same for every type apart from icon, border color and type tag.
- **Pro types** (file, image) are the only ones with a `PRO` badge. Nothing blocks them yet: feature gating (roadmap step 16) is not built.
- **Content rendering** does not differ yet. Planned in the overview: Markdown editor with syntax highlighting for `TEXT` types (`language` drives highlighting for snippets and commands), clickable URL for links, and file upload / presigned download for `FILE` types.
- **Collection color** comes from the most-used system type among its items (`rankTypes` in `src/lib/db/collections.ts`); an empty collection keeps a neutral ring and dot.

---

## Where the values are defined

The same name, icon and color appear in several places and must be changed together:

| Place                                | Holds                                               |
| ------------------------------------ | --------------------------------------------------- |
| `prisma/seed.ts` (`SYSTEM_TYPES`)    | id, name, icon, hex color, content type (database)  |
| `src/app/globals.css` (`@theme`)     | `--color-<type>` hex tokens                         |
| `src/lib/constants/item-types.ts`    | slugs, labels, Lucide component, Tailwind classes, route, `proOnly` |
| `src/lib/mock-data.ts` (`itemTypes`) | copy of the seed values (mock data, pre-database)   |
| `context/project-overview.md`        | documented table and sketches                       |

Changing a color in the seed alone changes nothing on screen, since the UI reads `globals.css` through `ITEM_TYPE_META`. The overview's `ITEM_TYPE_META` sketch has a `color` field; the real one uses class names instead.
