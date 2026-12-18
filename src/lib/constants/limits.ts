// Free-tier limits. Pro has none. Read by the create checks (src/lib/db/usage-limits.ts) and the
// plan copy on the homepage.
export const FREE_LIMITS = {
  items: 50,
  collections: 3,
} as const;
