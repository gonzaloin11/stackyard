// Page sizes for the paginated lists: 21 fills 7 rows of the 3-column grid
export const ITEMS_PER_PAGE = 21;
export const COLLECTIONS_PER_PAGE = 21;

// The dashboard shows short fixed lists, not pages
export const DASHBOARD_COLLECTIONS_LIMIT = 6;
export const DASHBOARD_RECENT_ITEMS_LIMIT = 10;

// /favorites lists every favorite on one page, capped so the queries stay bounded
export const FAVORITES_LIMIT = 200;

// The newest 200 links of a collection decide its card's colors, so the query stays bounded
// however many items the collection holds
export const COLLECTION_TYPE_SAMPLE = 200;
