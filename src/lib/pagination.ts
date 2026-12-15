export interface Page<T> {
  items: T[];
  // The page shown, after clamping to the pages that exist
  page: number;
  totalPages: number;
  total: number;
}

// A page link, or a gap ("…") between non-adjacent page numbers
export type PageLink = number | "gap";

// Up to this many pages, every page gets a link; above it, the first, the last and the current
// page's neighbours do, so the row keeps the same width on every page
const MAX_PAGE_LINKS = 7;

// The page number from `?page=N`. Anything that isn't a whole number of 1 or more is page 1; a
// number too large to be exact counts as past the last page, which paginate() clamps.
export function parsePageParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d+$/.test(raw)) return 1;

  const page = Number(raw);
  if (!Number.isSafeInteger(page)) return Number.MAX_SAFE_INTEGER;
  return Math.max(page, 1);
}

// An empty list still has one (empty) page
export function totalPages(total: number, perPage: number): number {
  return Math.max(1, Math.ceil(total / perPage));
}

// Loads one page of a list and its total. Page 1 always exists, so its rows load alongside the
// count; a later page waits for the count, so a page past the end shows the last page instead and
// no query is sent with an offset past the rows.
export async function paginate<T>(
  requestedPage: number,
  perPage: number,
  count: () => Promise<number>,
  fetchPage: (skip: number, take: number) => Promise<T[]>,
): Promise<Page<T>> {
  if (requestedPage <= 1) {
    const [total, items] = await Promise.all([count(), fetchPage(0, perPage)]);
    return { items, page: 1, totalPages: totalPages(total, perPage), total };
  }

  const total = await count();
  const pages = totalPages(total, perPage);
  const page = Math.min(requestedPage, pages);
  const items = await fetchPage((page - 1) * perPage, perPage);
  return { items, page, totalPages: pages, total };
}

// The numbered links for a pager: every page when there are few, otherwise the first and last
// page, the current page with its neighbours, and gaps for the pages in between
export function pageLinks(current: number, total: number): PageLink[] {
  if (total <= MAX_PAGE_LINKS) return pageRange(1, total);
  if (current <= 4) return [...pageRange(1, 5), "gap", total];
  if (current >= total - 3) return [1, "gap", ...pageRange(total - 4, total)];
  return [1, "gap", current - 1, current, current + 1, "gap", total];
}

// Page 1 is the list's own URL, so it has no `?page=1`
export function pageHref(path: string, page: number): string {
  return page <= 1 ? path : `${path}?page=${page}`;
}

function pageRange(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}
