import { EmptyState } from "@/components/dashboard/EmptyState";
import { FileRow } from "@/components/items/FileRow";
import { Pagination } from "@/components/shared/Pagination";
import { getFileItems } from "@/lib/db/items";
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
  const result = await getFileItems(userId, page);

  if (result.total === 0) {
    return <EmptyState message="No files yet." />;
  }

  return (
    <>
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
