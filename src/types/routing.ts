// A page's searchParams as Next passes them: a promise, read inside <Suspense> where it is needed
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
