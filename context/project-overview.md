# DevStash — Project Overview

> One fast, searchable, AI-enhanced hub for developer knowledge & resources.

---

## 📋 Table of Contents

- [Problem Statement](#-problem-statement)
- [Target Users](#-target-users)
- [Features](#-features)
- [Data Architecture](#️-data-architecture)
- [Tech Stack](#️-tech-stack)
- [Security & Data Rules](#-security--data-rules)
- [Monetization](#-monetization)
- [UI/UX Guidelines](#-uiux-guidelines)
- [Project Structure](#-project-structure)
- [Environment Variables](#-environment-variables)
- [Roadmap](#-roadmap)
- [Open Decisions](#-open-decisions)

---

## 🎯 Problem Statement

Developers keep their essentials scattered across tools:

| Resource      | Where it usually lives   |
| ------------- | ------------------------ |
| Code snippets | VS Code, Notion, Gists   |
| AI prompts    | Chat histories           |
| Context files | Buried in projects       |
| Useful links  | Browser bookmarks        |
| Documentation | Random folders           |
| Commands      | .txt files, bash history |
| Templates     | GitHub Gists             |

**The result:** context switching, lost knowledge, inconsistent workflows.

**The solution:** DevStash — one fast, searchable, AI-enhanced hub for all of it.

---

## 👥 Target Users

| User Type                      | Primary Needs                                      |
| ------------------------------ | -------------------------------------------------- |
| **Everyday Developer**         | Fast access to snippets, prompts, commands, links  |
| **AI-First Developer**         | Save prompts, contexts, workflows, system messages |
| **Content Creator / Educator** | Store code blocks, explanations, course notes      |
| **Full-Stack Builder**         | Collect patterns, boilerplates, API examples       |

---

## ✨ Features

### A. Items & Item Types

Items are the core unit of DevStash. Each item has a **type**, and the type decides its content type (text, file or URL), icon, color and route.

#### System Types (immutable, seeded)

| Type       | Lucide Icon  | Color               | Content Type | Route             | Tier |
| ---------- | ------------ | ------------------- | ------------ | ----------------- | ---- |
| 🔷 Snippet | `Code`       | `#3b82f6` (blue)    | `TEXT`       | `/items/snippets` | Free |
| 🟣 Prompt  | `Sparkles`   | `#8b5cf6` (purple)  | `TEXT`       | `/items/prompts`  | Free |
| 🟠 Command | `Terminal`   | `#f97316` (orange)  | `TEXT`       | `/items/commands` | Free |
| 🟡 Note    | `StickyNote` | `#fde047` (yellow)  | `TEXT`       | `/items/notes`    | Free |
| 🟢 Link    | `Link`       | `#10b981` (emerald) | `URL`        | `/items/links`    | Free |
| ⚫ File    | `File`       | `#6b7280` (gray)    | `FILE`       | `/items/files`    | Pro  |
| 🩷 Image   | `Image`      | `#ec4899` (pink)    | `FILE`       | `/items/images`   | Pro  |

> **Custom types** (Pro, future): the schema already supports user-owned types (`ItemType.userId`). Users choose one of the three content types when creating one.

### B. Collections

Users group items into collections. An item can belong to **many** collections (many-to-many through `ItemCollection`). A collection can have a **default type** that is pre-selected when you create an item inside it.

**Examples:**

- React Patterns (snippets, notes)
- Context Files (files)
- Python Snippets (snippets)
- Interview Prep (mixed types)

### C. Search

Searches across **titles, content, descriptions, tags and types**, always scoped to the current user.

| Phase      | Approach                                                             | When                                     |
| ---------- | -------------------------------------------------------------------- | ---------------------------------------- |
| **v1**     | Prisma `contains` + `mode: 'insensitive'` (ILIKE), filtered by `userId` | Launch. Per-user datasets are small.     |
| **Later**  | Postgres full-text search (`tsvector` + GIN index) via a SQL migration | When Pro users reach thousands of items  |

> Don't build full-text search before it's needed: a free user has at most 50 items, and an ILIKE query filtered by `userId` stays fast at that size.

### D. Authentication

- Email/password (credentials) with **email verification** and **password reset**
- GitHub OAuth
- Powered by **NextAuth v5 (Auth.js)**, see the ⚠️ note under [Open Decisions](#-open-decisions)

> **Credentials sign-in needs JWT sessions.** Auth.js's Credentials provider does not work with database sessions. Set `session: { strategy: "jwt" }`. The `Session` table stays in the schema for adapter compatibility but will be mostly unused.

```typescript
// src/auth.ts (sketch)
import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' }, // required for Credentials
  providers: [
    GitHub,
    Credentials({
      // authorize(): look up user by email, verify hash (argon2/bcrypt)
    }),
  ],
});
```

Route protection goes in **`src/proxy.ts`**: Next.js 16 renamed `middleware.ts` to `proxy.ts`, and the exported function is now `proxy`. Always check auth again inside server actions and route handlers too, because the proxy is a convenience layer and doesn't secure anything by itself.

### E. Core Features

- ⭐ Favorite items and collections
- 📌 Pin items to top
- 🕐 Recently used items (`Item.lastUsedAt`, updated when an item is opened or copied)
- 📋 One-click copy to clipboard
- 📥 Import code from file
- ✍️ Markdown editor for text types (syntax highlighting in code blocks)
- 📤 File upload for file types (direct-to-R2 via presigned URLs)
- 💾 Export data: JSON (all tiers), ZIP with files (Pro)
- 🌙 Dark mode (default), light mode optional
- 🏷️ Assign one item to several collections
- 👁️ See which collections an item belongs to
- ⌨️ Command palette (`⌘K` / `Ctrl+K`) for quick search and create, Raycast-style

### F. AI Features (Pro only)

| Feature                 | Input             | Output                    |
| ----------------------- | ----------------- | ------------------------- |
| 🤖 Auto-tag suggestions | Title + content   | 3–5 suggested tags        |
| 📝 Summaries            | Content           | 1–2 sentence description  |
| 💡 Explain This Code    | Snippet + language | Markdown explanation     |
| ⚡ Prompt optimizer     | Prompt item       | Improved prompt + diff    |

- Every AI call runs **server-side only**, never with the key in the client
- **Per-user monthly quota** (number TBD after measuring real cost per call)
- Truncate input to a token budget before sending
- AI suggestions are **never auto-applied**: the user accepts or rejects them

---

## 🗄️ Data Architecture

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ ITEM : owns
    USER ||--o{ COLLECTION : owns
    USER ||--o{ ITEMTYPE : "owns (custom)"
    USER ||--o{ TAG : owns
    USER ||--o{ ACCOUNT : "auth"
    ITEMTYPE ||--o{ ITEM : types
    ITEM ||--o{ ITEMCOLLECTION : "in"
    COLLECTION ||--o{ ITEMCOLLECTION : contains
    ITEM }o--o{ TAG : "tagged with"
    ITEMTYPE |o--o{ COLLECTION : "default for"

    USER {
        string id PK
        string email UK
        string password "hash, nullable"
        boolean isPro
        string stripeCustomerId UK
        string stripeSubscriptionId UK
        datetime stripeCurrentPeriodEnd
    }

    ITEMTYPE {
        string id PK
        string name
        string icon
        string color
        enum contentType "TEXT | FILE | URL"
        boolean isSystem
        string userId FK "null = system"
    }

    ITEM {
        string id PK
        string title
        text content "TEXT types"
        string url "URL types"
        string fileKey "FILE types (R2 key)"
        string fileName
        int fileSize
        string mimeType
        string language
        boolean isFavorite
        boolean isPinned
        datetime lastUsedAt
        string userId FK
        string itemTypeId FK
    }

    COLLECTION {
        string id PK
        string name
        text description
        boolean isFavorite
        string defaultTypeId FK
        string userId FK
    }

    ITEMCOLLECTION {
        string itemId PK,FK
        string collectionId PK,FK
        datetime addedAt
    }

    TAG {
        string id PK
        string name
        string userId FK
    }
```

### Prisma Config (Prisma 7)

Prisma 7 moved the connection URL and seed command out of `schema.prisma` and into `prisma7.config.ts`.

```typescript
// prisma7.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // CLI (migrate) uses the DIRECT / unpooled Neon URL
    url: env('DIRECT_URL'),
  },
});
```

### Prisma Client Singleton

Prisma 7 requires a **driver adapter**. The app runtime uses the **pooled** Neon URL.

```typescript
// src/lib/prisma.ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

> `@prisma/adapter-neon` is an alternative if you deploy to an edge or serverless runtime that can't open TCP connections.

### Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client"          // Prisma 7 (replaces prisma-client-js)
  output   = "../src/generated/prisma" // required in Prisma 7; add to .gitignore
}

datasource db {
  provider = "postgresql"
  // url lives in prisma7.config.ts
}

// ============================================
// USER
// ============================================
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  emailVerified DateTime?
  name          String?
  image         String?
  password      String?   // argon2/bcrypt hash. Null for OAuth-only users

  // Billing: Stripe webhooks are the source of truth; these are a cache
  isPro                  Boolean   @default(false)
  stripeCustomerId       String?   @unique
  stripeSubscriptionId   String?   @unique
  stripePriceId          String?
  stripeCurrentPeriodEnd DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  items       Item[]
  collections Collection[]
  itemTypes   ItemType[]
  tags        Tag[]
  accounts    Account[]
  sessions    Session[]

  @@map("users")
}

// ============================================
// AUTH.JS MODELS
// ============================================
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@map("accounts")
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("sessions")
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
  @@map("verification_tokens")
}

// ============================================
// ITEM TYPE
// ============================================
enum ContentType {
  TEXT
  FILE
  URL
}

model ItemType {
  id          String      @id @default(cuid())
  name        String      // singular slug: "snippet", "prompt", ...
  icon        String      // Lucide icon name
  color       String      // hex
  contentType ContentType // single source of truth for what an item stores
  isSystem    Boolean     @default(false)

  // null userId = system type
  userId String?
  user   User?   @relation(fields: [userId], references: [id], onDelete: Cascade)

  items                 Item[]
  defaultForCollections Collection[]

  // NOTE: Postgres treats NULLs as distinct, so this does NOT stop
  // duplicate system types. The seed upserts by fixed id instead.
  @@unique([name, userId])
  @@index([userId])
  @@map("item_types")
}

// ============================================
// ITEM
// ============================================
model Item {
  id          String    @id @default(cuid())
  title       String
  content     String?   @db.Text // TEXT types (markdown / code)
  url         String?            // URL types
  fileKey     String?            // FILE types: R2 object key (bucket is private)
  fileName    String?            // original filename
  fileSize    Int?               // bytes
  mimeType    String?
  description String?   @db.Text
  language    String?            // syntax highlighting
  isFavorite  Boolean   @default(false)
  isPinned    Boolean   @default(false)
  lastUsedAt  DateTime?          // powers "Recently used"
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  // Relations
  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  itemTypeId String
  itemType   ItemType @relation(fields: [itemTypeId], references: [id], onDelete: Restrict)
  tags       Tag[]    @relation("ItemTags")

  collections ItemCollection[]

  @@index([userId, itemTypeId])
  @@index([userId, isPinned])
  @@index([userId, lastUsedAt])
  @@index([userId, createdAt])
  @@map("items")
}

// ============================================
// COLLECTION
// ============================================
model Collection {
  id          String   @id @default(cuid())
  name        String
  description String?  @db.Text
  isFavorite  Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations
  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  defaultTypeId String?
  defaultType   ItemType? @relation(fields: [defaultTypeId], references: [id], onDelete: SetNull)

  items ItemCollection[]

  @@unique([userId, name])
  @@map("collections")
}

// ============================================
// ITEM ↔ COLLECTION (explicit join, keeps addedAt)
// ============================================
model ItemCollection {
  itemId       String
  collectionId String
  addedAt      DateTime @default(now())

  item       Item       @relation(fields: [itemId], references: [id], onDelete: Cascade)
  collection Collection @relation(fields: [collectionId], references: [id], onDelete: Cascade)

  @@id([itemId, collectionId])
  @@index([collectionId])
  @@map("item_collections")
}

// ============================================
// TAG (per user, never global)
// ============================================
model Tag {
  id     String @id @default(cuid())
  name   String
  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  items  Item[] @relation("ItemTags")

  @@unique([userId, name])
  @@map("tags")
}
```

#### Schema decisions

| Decision                                        | Why                                                                                          |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `contentType` lives on `ItemType`, not `Item`   | One source of truth. A "snippet" can't drift into being a `FILE`.                             |
| `Tag` belongs to a user                         | Global tags would leak tag names between users through autocomplete.                         |
| `fileKey` instead of `fileUrl`                  | The bucket stays private. Downloads go through short-lived presigned URLs.                   |
| `lastUsedAt` on `Item`                          | "Recently used" needs a timestamp. `updatedAt` only changes on edits.                         |
| `onDelete: Restrict` on `Item → ItemType`       | You can't delete a type while items still use it.                                            |
| `onDelete: SetNull` on `Collection.defaultType` | Deleting a custom type doesn't delete the collections that used it as a default.             |
| Composite indexes start with `userId`           | Every query is filtered by user first.                                                        |

### Seed Data for System Types

```typescript
// prisma/seed.ts
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL! }),
});

// Fixed ids make the seed idempotent. Upserting on a compound key
// with userId = null does not work reliably.
const SYSTEM_TYPES = [
  { id: 'sys_snippet', name: 'snippet', icon: 'Code',       color: '#3b82f6', contentType: 'TEXT' },
  { id: 'sys_prompt',  name: 'prompt',  icon: 'Sparkles',   color: '#8b5cf6', contentType: 'TEXT' },
  { id: 'sys_command', name: 'command', icon: 'Terminal',   color: '#f97316', contentType: 'TEXT' },
  { id: 'sys_note',    name: 'note',    icon: 'StickyNote', color: '#fde047', contentType: 'TEXT' },
  { id: 'sys_link',    name: 'link',    icon: 'Link',       color: '#10b981', contentType: 'URL'  },
  { id: 'sys_file',    name: 'file',    icon: 'File',       color: '#6b7280', contentType: 'FILE' },
  { id: 'sys_image',   name: 'image',   icon: 'Image',      color: '#ec4899', contentType: 'FILE' },
] as const;

async function main() {
  console.log('Seeding system item types...');

  for (const { id, ...data } of SYSTEM_TYPES) {
    await prisma.itemType.upsert({
      where: { id },
      update: data,
      create: { id, ...data, isSystem: true },
    });
  }

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

Run with `npx prisma db seed` (the command comes from `prisma7.config.ts`).

---

## 🛠️ Tech Stack

### Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client"]
        Browser["Desktop / Mobile Browser"]
    end

    subgraph App["Next.js 16 App (Vercel)"]
        Proxy["proxy.ts<br/>(route protection)"]
        RSC["Server Components<br/>(React 19)"]
        Actions["Server Actions"]
        Routes["Route Handlers<br/>(/api/upload, /api/ai, /api/webhooks/stripe)"]
    end

    subgraph Services["External Services"]
        Auth["Auth.js v5"]
        AI["OpenAI<br/>gpt-5-nano"]
        R2["Cloudflare R2<br/>(private bucket)"]
        Stripe["Stripe"]
        Email["Resend<br/>(verify / reset emails)"]
    end

    subgraph Data["Data"]
        Prisma["Prisma 7 + adapter-pg"]
        Neon[("Neon PostgreSQL")]
    end

    Browser --> Proxy --> RSC
    RSC --> Actions
    Browser -- "presigned PUT" --> R2
    Actions --> Prisma
    Routes --> Prisma
    Actions --> Auth
    Routes --> AI
    Routes --> R2
    Stripe -- "webhooks" --> Routes
    Actions --> Stripe
    Auth --> Email
    Prisma --> Neon
```

### Technology Choices

| Category           | Technology                       | Notes                                                                       |
| ------------------ | -------------------------------- | --------------------------------------------------------------------------- |
| **Framework**      | Next.js 16 / React 19            | App Router, Server Components, Server Actions. `proxy.ts` replaces `middleware.ts` |
| **Language**       | TypeScript (strict)              | Type safety throughout                                                      |
| **Database**       | Neon PostgreSQL                  | Serverless Postgres. Pooled URL for the app, direct URL for migrations       |
| **ORM**            | Prisma 7                         | `prisma-client` generator, `prisma7.config.ts`, driver adapter required       |
| **File Storage**   | Cloudflare R2                    | S3-compatible, no egress fees. Private bucket + presigned URLs               |
| **Authentication** | Auth.js v5 (NextAuth)            | Credentials + GitHub. JWT sessions (see [Open Decisions](#-open-decisions))  |
| **Email**          | Resend                           | Verification and password-reset emails (needed for credentials sign-in)      |
| **AI**             | OpenAI `gpt-5-nano`              | Cheapest tier for tagging and summaries. Check current pricing before launch |
| **Styling**        | Tailwind CSS v4 + shadcn/ui      | CSS-first config (`@theme` in `globals.css`), no `tailwind.config.ts`        |
| **Icons**          | Lucide React                     | Already used by shadcn/ui                                                    |
| **Validation**     | Zod                              | Shared schemas for forms, server actions and API input                       |
| **Payments**       | Stripe                           | Checkout + Billing Portal + webhooks                                         |
| **Hosting**        | Vercel                           | Native Next.js support                                                      |

### ⚠️ Database Migrations

> **NEVER** use `prisma db push` and never change the database structure by hand.
>
> Always create a migration, run it in development first, then deploy it to production:
>
> ```bash
> # Create + apply migration locally
> npx prisma migrate dev --name <migration_name>
>
> # Apply to production (CI / deploy step)
> npx prisma migrate deploy
> ```
>
> Use a **Neon branch** for development so migrations never touch the production database first. Raw SQL inside a migration file (indexes, `tsvector` columns) is fine.

### 📚 Reference Links

| Topic                    | Link                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| Next.js docs             | [nextjs.org/docs](https://nextjs.org/docs)                                                       |
| Next.js Proxy            | [nextjs.org/docs/app/getting-started/proxy](https://nextjs.org/docs/app/getting-started/proxy)   |
| Prisma docs              | [prisma.io/docs](https://www.prisma.io/docs)                                                     |
| Prisma 7 upgrade guide   | [prisma.io/docs/guides/upgrade-prisma-orm/v7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7) |
| Auth.js                  | [authjs.dev](https://authjs.dev)                                                                 |
| Better Auth (alternative)| [better-auth.com](https://www.better-auth.com)                                                   |
| Tailwind CSS v4          | [tailwindcss.com/docs](https://tailwindcss.com/docs)                                             |
| shadcn/ui                | [ui.shadcn.com](https://ui.shadcn.com)                                                           |
| Lucide icons             | [lucide.dev](https://lucide.dev)                                                                 |
| Neon                     | [neon.tech/docs](https://neon.tech/docs)                                                         |
| Cloudflare R2            | [developers.cloudflare.com/r2](https://developers.cloudflare.com/r2)                             |
| Stripe Subscriptions     | [stripe.com/docs/billing/subscriptions](https://stripe.com/docs/billing/subscriptions)           |
| Stripe Webhooks          | [stripe.com/docs/webhooks](https://stripe.com/docs/webhooks)                                     |
| Resend                   | [resend.com/docs](https://resend.com/docs)                                                       |

---

## 🔐 Security & Data Rules

These apply to every feature and should never be skipped.

1. **Every query is scoped by `userId`.** Never fetch an item, collection or tag by `id` alone. Use `where: { id, userId }`.
2. **Check auth in every server action and route handler**, not only in `proxy.ts`.
3. **Validate all input with Zod** on the server, even when the client already validated it.
4. **Files:**
   - Private R2 bucket. Uploads go straight from the browser using a presigned `PUT` URL; downloads use a presigned `GET` URL that expires
   - Enforce max file size (e.g. 10 MB) and an allowlist of MIME types **on the server** when issuing the presigned URL
   - Delete the R2 object when its item is deleted
5. **Stripe:**
   - Verify the webhook signature (`stripe.webhooks.constructEvent`)
   - Make handlers idempotent: the same event can arrive more than once
   - Set `isPro` / `stripeCurrentPeriodEnd` only from webhooks, never from the checkout redirect
6. **Passwords:** hash with argon2 or bcrypt. Rate-limit sign-in, sign-up and password reset.
7. **AI:** run on the server only, check the quota before calling, and never log full user content.
8. **Markdown rendering:** sanitize HTML output (no raw HTML from user content).

---

## 💰 Monetization

### Pricing Tiers

```mermaid
flowchart LR
    subgraph Free["🆓 Free"]
        F1["50 items"]
        F2["3 collections"]
        F3["Text + Link types"]
        F4["Basic search"]
        F5["JSON export"]
    end

    subgraph Pro["⭐ Pro — $8/mo or $72/yr"]
        P1["Unlimited items & collections"]
        P2["File & Image uploads"]
        P3["AI: tags, summaries,<br/>explain code, prompt optimizer"]
        P4["ZIP export (with files)"]
        P5["Custom types (future)"]
        P6["Priority support"]
    end

    Free -- "Upgrade via Stripe Checkout" --> Pro
```

Annual plan = **25% off** ($72 vs $96).

### Feature Comparison

| Feature                                   | Free |     Pro      |
| ----------------------------------------- | :--: | :----------: |
| Items                                     |  50  |  Unlimited   |
| Collections                               |  3   |  Unlimited   |
| Snippets, Prompts, Commands, Notes, Links |  ✅  |      ✅      |
| Files & Images                            |  ❌  |      ✅      |
| Search                                    |  ✅  |      ✅      |
| Export: JSON                              |  ✅  |      ✅      |
| Export: ZIP (incl. files)                 |  ❌  |      ✅      |
| AI auto-tagging & summaries               |  ❌  |      ✅      |
| AI code explanation                       |  ❌  |      ✅      |
| AI prompt optimizer                       |  ❌  |      ✅      |
| Custom types                              |  ❌  | 🔜 Coming soon |
| Priority support                          |  ❌  |      ✅      |

> **Why JSON export is free:** if users can't take their own data with them, they're less likely to trust you with it, and EU users have a legal right to data portability. ZIP export with files stays Pro because file uploads are a Pro feature anyway.

### Limit Enforcement

```typescript
// src/lib/constants/limits.ts
export const FREE_LIMITS = {
  items: 50,
  collections: 3,
} as const;
```

- Check limits **on the server** before creating anything (count + create inside one transaction)
- **Downgrade policy (Pro → Free):** nothing is deleted. Content over the limit stays readable, editable and deletable; creating new items, collections and uploads is blocked until the user is back under the limit
- **Development:** all features unlocked behind a `FEATURE_GATING_ENABLED=false` env flag. Turn gating on before launch

---

## 🎨 UI/UX Guidelines

### Design Principles

- **Modern & minimal**: developer-focused look
- **Dark mode by default**, light mode optional
- **Clean typography** with generous whitespace
- **Subtle accents**: borders and shadows used sparingly
- **Syntax highlighting** for every code block
- **Keyboard-first**: `⌘K` palette, `N` new item, `/` focus search, `Esc` close drawer

### Design References

- [Notion](https://notion.so): clean organization
- [Linear](https://linear.app): modern dev aesthetic
- [Raycast](https://raycast.com): quick-access patterns

### Screenshots

Use these as a base for the dashboard UI. It does not have to match exactly:

- @context/Screenshots/dashboard-ui-main.png
- @context/Screenshots/dashboard-ui-drawer.png

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│  DevStash            [ 🔍 Search…  ⌘K ]        + New  ⚙️  👤 │
├──────────────┬──────────────────────────────────────────────┤
│              │                                              │
│  TYPES       │  Collections                                 │
│  ─────────   │  ┌────────┐ ┌────────┐ ┌────────┐            │
│  🔷 Snippets │  │ React  │ │ Python │ │Context │            │
│  🟣 Prompts  │  │Patterns│ │Snippets│ │ Files  │            │
│  🟠 Commands │  └────────┘ └────────┘ └────────┘            │
│  🟡 Notes    │                                              │
│  🟢 Links    │  📌 Pinned                                    │
│  ⚫ Files    │  ┌──────────────────────────────────────┐    │
│  🩷 Images   │  │ 🔷 useAuth hook snippet              │    │
│              │  └──────────────────────────────────────┘    │
│  ─────────   │                                              │
│  COLLECTIONS │  🕐 Recently Used                             │
│  ⭐ React…   │  ┌──────────────────────────────────────┐    │
│  Python…     │  │ 🟣 Code review prompt                │    │
│              │  ├──────────────────────────────────────┤    │
│              │  │ 🟠 git reset --hard HEAD~1           │    │
│              │  └──────────────────────────────────────┘    │
└──────────────┴──────────────────────────────────────────────┘
             Item editing opens in a right-side drawer →
```

### Type Colors (Tailwind v4 `@theme`)

Defining the colors in `@theme` generates utilities such as `bg-snippet`, `text-prompt` and `border-command`.

```css
/* src/app/globals.css */
@import "tailwindcss";

@theme {
  --color-snippet: #3b82f6; /* Blue */
  --color-prompt: #8b5cf6;  /* Purple */
  --color-command: #f97316; /* Orange */
  --color-note: #fde047;    /* Yellow */
  --color-file: #6b7280;    /* Gray */
  --color-image: #ec4899;   /* Pink */
  --color-link: #10b981;    /* Emerald */
}
```

### Icon & Color Mapping (Lucide React)

```typescript
// src/lib/constants/item-types.ts
import {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link,
  type LucideIcon,
} from 'lucide-react';

export const SYSTEM_TYPE_SLUGS = [
  'snippet',
  'prompt',
  'command',
  'note',
  'link',
  'file',
  'image',
] as const;

export type SystemTypeSlug = (typeof SYSTEM_TYPE_SLUGS)[number];

export const ITEM_TYPE_META: Record<
  SystemTypeSlug,
  { icon: LucideIcon; color: string; route: string; proOnly: boolean }
> = {
  snippet: { icon: Code,       color: '#3b82f6', route: '/items/snippets', proOnly: false },
  prompt:  { icon: Sparkles,   color: '#8b5cf6', route: '/items/prompts',  proOnly: false },
  command: { icon: Terminal,   color: '#f97316', route: '/items/commands', proOnly: false },
  note:    { icon: StickyNote, color: '#fde047', route: '/items/notes',    proOnly: false },
  link:    { icon: Link,       color: '#10b981', route: '/items/links',    proOnly: false },
  file:    { icon: File,       color: '#6b7280', route: '/items/files',    proOnly: true  },
  image:   { icon: Image,      color: '#ec4899', route: '/items/images',   proOnly: true  },
};
```

### Responsive Behavior

| Viewport            | Sidebar                    | Layout                         |
| ------------------- | -------------------------- | ------------------------------ |
| Desktop (≥1024px)   | Visible, collapsible       | Full sidebar + main content    |
| Tablet (768–1023px) | Drawer (hidden by default) | Full-width main content        |
| Mobile (<768px)     | Drawer (hidden by default) | Stacked cards, simplified grid |

### Micro-interactions

- **Transitions**: 150–200 ms ease
- **Hover**: subtle elevation on cards
- **Toasts**: on every create / update / delete / copy
- **Loading**: skeleton placeholders
- **Drawer**: slide-in from the right for item editing
- **Empty states**: every list has one, with a "create" call to action

---

## 📁 Project Structure

```
devstash/
├── context/
│   ├── project-overview.md      # this file
│   └── Screenshots/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── sign-in/
│   │   │   ├── register/
│   │   │   ├── verify-email/
│   │   │   ├── forgot-password/
│   │   │   └── reset-password/
│   │   ├── (app)/                     # route group: no URL segment
│   │   │   ├── layout.tsx             # shared app shell: sidebar + topbar
│   │   │   ├── dashboard/             # dashboard home (/dashboard)
│   │   │   ├── profile/               # account info, stats, password, delete (/profile)
│   │   │   ├── items/[type]/          # /items/snippets, /items/prompts…
│   │   │   ├── collections/           # all collections (/collections)
│   │   │   │   └── [id]/              # one collection, items grouped by type
│   │   │   └── settings/              # planned: billing, export
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/
│   │   │   │   ├── register/
│   │   │   │   └── verify-email/
│   │   │   ├── items/[id]/            # item detail for the drawer
│   │   │   │   └── file/              # redirect to a presigned R2 download
│   │   │   ├── upload/                # presigned URLs
│   │   │   ├── ai/                    # planned
│   │   │   ├── export/                # planned
│   │   │   └── webhooks/stripe/       # planned
│   │   ├── globals.css                # Tailwind v4 + @theme
│   │   └── layout.tsx
│   ├── actions/                       # server actions (items, collections, tags)
│   ├── components/
│   │   ├── ui/                        # shadcn components
│   │   ├── items/
│   │   ├── collections/
│   │   ├── layout/                    # sidebar, topbar, drawer
│   │   └── shared/
│   ├── generated/prisma/              # Prisma 7 client output (gitignored)
│   ├── lib/
│   │   ├── prisma.ts
│   │   ├── stripe.ts
│   │   ├── openai.ts
│   │   ├── r2.ts
│   │   ├── email.ts
│   │   ├── validations/               # Zod schemas
│   │   └── constants/
│   │       ├── item-types.ts
│   │       └── limits.ts
│   ├── hooks/
│   ├── types/
│   ├── auth.ts                        # Auth.js config
│   └── proxy.ts                       # Next.js 16 (formerly middleware.ts)
├── public/
├── .env.example
├── components.json                    # shadcn config
├── next.config.ts
├── prisma7.config.ts                  # Prisma 7 config
├── tsconfig.json
└── package.json
```

> No `tailwind.config.ts`: Tailwind v4 is configured in CSS.

---

## 🔑 Environment Variables

```bash
# .env.example

# Database (Neon)
DATABASE_URL=""          # pooled connection — app runtime
DIRECT_URL=""            # direct connection — migrations & seed

# Auth.js
AUTH_SECRET=""           # npx auth secret
AUTH_GITHUB_ID=""
AUTH_GITHUB_SECRET=""

# Email (Resend)
RESEND_API_KEY=""
EMAIL_FROM="DevStash <noreply@yourdomain.com>"

# Cloudflare R2
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME=""

# Stripe
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
STRIPE_PRICE_ID_MONTHLY=""
STRIPE_PRICE_ID_YEARLY=""
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=""

# OpenAI
OPENAI_API_KEY=""

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
FEATURE_GATING_ENABLED="false"
```

---

## 🚀 Roadmap

### Phase 1: Foundation

1. [x] Initialize Next.js 16 + TypeScript (strict) + Tailwind v4 + shadcn/ui
2. [x] Set up Neon (main + dev branch) and Prisma 7 (`prisma7.config.ts`, adapter, singleton)
3. [x] Create the initial migration
4. [x] Seed the system item types
5. [x] Configure Auth.js: GitHub + credentials, JWT sessions, `proxy.ts`
6. [x] Email verification and password reset (Resend)

### Phase 2: Core Product

7. [x] App shell: sidebar, topbar, drawer, dark mode
8. [x] Items CRUD (text + link types) with Zod validation and `userId` scoping
9. [x] Markdown editor + syntax highlighting + copy to clipboard
10. [ ] Collections CRUD + assigning items to several collections (partial: create, assign items and view pages done; edit and delete not yet)
11. [ ] Tags, favorites, pins, recently used
12. [ ] Search (v1: ILIKE) + `⌘K` command palette
13. [ ] JSON export

### Phase 3: Pro

14. [x] Cloudflare R2 uploads (presigned URLs, size/MIME limits) for file & image types
15. [ ] Stripe Checkout, Billing Portal, webhooks
16. [ ] Free-tier limits + downgrade policy + feature gating flag
17. [ ] AI features + per-user quota
18. [ ] ZIP export

### Phase 4: Launch

19. [ ] Testing (unit for limits/permissions, e2e for core flows)
20. [ ] Polish: empty states, loading skeletons, toasts, mobile
21. [ ] Turn on `FEATURE_GATING_ENABLED`, then deploy to production (`prisma migrate deploy`)

---

## ❓ Open Decisions

| # | Decision | Notes |
| - | -------- | ----- |
| 1 | ✅ **Decided: Auth.js v5** (`next-auth@5.0.0-beta.32`) | Shipped in auth phases 1 (GitHub) and 2 (Credentials). Context at decision time: since Sept 2025 the Better Auth team maintains Auth.js; it only gets security patches, and v5 is still labelled beta. |
| 2 | Max file size per upload | 10 MB proposed |
| 3 | AI quota per Pro user per month | Set after measuring real cost per call |
| 4 | Full-text search migration trigger | When a Pro account passes ~1–2k items or search feels slow |
| 5 | Light mode at launch or later | Dark is the default either way |

---

_Last updated: December 2026_
