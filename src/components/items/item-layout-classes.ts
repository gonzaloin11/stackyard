// The item lists' layouts, shared by the type pages, collection pages and their skeletons, so a
// collection page doesn't import a database-reading list component for a class string.

// Cards: one column, two from md, three from xl
export const ITEM_GRID_CLASS = "grid gap-4 md:grid-cols-2 xl:grid-cols-3";

// Files: one bordered list of rows
export const FILE_LIST_CLASS = "divide-y divide-border overflow-hidden rounded-xl border border-border";
