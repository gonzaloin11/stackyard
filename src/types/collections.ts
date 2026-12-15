// Collection shapes shared by the queries in src/lib/db/collections.ts and client components.
// Kept apart from the queries so client components never import a module that imports Prisma.

// One row of the item forms' Collections picker
export interface CollectionOption {
  id: string;
  name: string;
  itemCount: number;
}
