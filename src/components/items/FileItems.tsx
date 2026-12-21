import { ProUpsell } from "@/components/billing/ProUpsell";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { FileRow } from "@/components/items/FileRow";
import { Pagination } from "@/components/shared/Pagination";
import { getFileItems } from "@/lib/db/items";
import { hasUserProAccess } from "@/lib/db/usage-limits";
import { getCurrentUserId } from "@/lib/db/users";

export const FILE_LIST_CLASS = "divide-y divide-border overflow-hidden rounded-xl border border-border";

interface FileItemsProps {
  page: number;
  // The list's URL, for the page links
  path: string;
}

// /items/files: the user's files as a single-column list of rows instead of cards
export async function FileItems({ page, path }: FileItemsProps) {
  const userId = await getCurrentUserId();
  const [result, hasPro] = await Promise.all([getFileItems(userId, page), hasUserProAccess(userId)]);
  const hasItems = result.total > 0;
  // Above a saved list, once: on the first page only
  const upsell = hasPro || result.page > 1 ? null : <ProUpsell type="file" hasItems={hasItems} />;

  if (!hasItems) {
    return upsell ?? <EmptyState message="No files yet." />;
  }

  return (
    <>
      {upsell}
      <ul className={FILE_LIST_CLASS}>
        {result.items.map((item) => (
          <li key={item.id}>
            <FileRow item={item} />
          </li>
        ))}
      </ul>
      <Pagination page={result.page} totalPages={result.totalPages} path={path} />
    </>
  );
}
