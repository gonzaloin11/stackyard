import { EmptyState } from "@/components/dashboard/EmptyState";
import { FileRow } from "@/components/items/FileRow";
import { getFileItems } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";

export const FILE_LIST_CLASS = "divide-y divide-border overflow-hidden rounded-xl border border-border";

// /items/files: the user's files as a single-column list of rows instead of cards
export async function FileItems() {
  const userId = await getCurrentUserId();
  const items = await getFileItems(userId);

  if (items.length === 0) {
    return <EmptyState message="No files yet." />;
  }

  return (
    <ul className={FILE_LIST_CLASS}>
      {items.map((item) => (
        <li key={item.id}>
          <FileRow item={item} />
        </li>
      ))}
    </ul>
  );
}
