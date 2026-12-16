// Collection shapes shared by the queries in src/lib/db/collections.ts and client components.
// Kept apart from the queries so client components never import a module that imports Prisma.

// One row of the item forms' Collections picker
export interface CollectionOption {
  id: string;
  name: string;
  itemCount: number;
}

// A collection's page header, and what its Edit, Delete and Favorite actions need
export interface CollectionHeader {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
}

// A row of the favorites page's collections list
export interface FavoriteCollection {
  id: string;
  name: string;
  itemCount: number;
  updatedAt: Date;
}
