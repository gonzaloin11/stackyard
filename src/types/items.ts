import type { SystemTypeSlug } from "@/lib/constants/item-types";

// Item shapes shared by the queries in src/lib/db/items.ts and the components that show them.
// Kept apart from the queries so client components never import a module that imports Prisma.

export interface ItemSummary {
  id: string;
  title: string;
  description: string | null;
  // null for custom types: they have no icon or color yet
  type: SystemTypeSlug | null;
  tags: string[];
  isFavorite: boolean;
  isPinned: boolean;
  lastUsedAt: Date | null;
  updatedAt: Date;
}

// The item's star and pin, which save on their own without opening the edit form
export type ItemFlags = Pick<ItemSummary, "isFavorite" | "isPinned">;

// Everything the item drawer shows, fetched when an item is opened
export interface ItemDetail extends ItemSummary {
  content: string | null;
  url: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  language: string | null;
  createdAt: Date;
  collections: { id: string; name: string }[];
}

// An item card: the summary plus the text its copy button copies (null when there is none)
export interface ItemCardSummary extends ItemSummary {
  copyText: string | null;
}

// A row of the file list: the summary plus what the row shows about the file
export interface FileItemSummary extends ItemSummary {
  fileName: string | null;
  fileSize: number | null;
  createdAt: Date;
}

// An item on a collection page, which shows every type: a card's copy text, and a file row's
// file name, size and upload date
export interface CollectionItem extends ItemCardSummary {
  fileName: string | null;
  fileSize: number | null;
  createdAt: Date;
}

// A command palette result: the summary plus a short one-line preview of its content, URL or file name
export interface SearchItem extends ItemSummary {
  preview: string | null;
}

// An uploaded file as an item stores it: the R2 key (never a URL), original name, size and type
export interface ItemFile {
  key: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface ItemStats {
  items: number;
  favoriteItems: number;
}
