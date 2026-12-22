"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteCollection } from "@/actions/collections";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { useServerAction } from "@/hooks/use-server-action";

const DELETE_FAILED = "Couldn't delete the collection. Try again.";

interface DeleteCollectionDialogProps {
  collection: { id: string; name: string };
  itemCount: number;
  // Controlled, so the page's Delete button and a card's menu can both open it
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Where to go once it's gone: set on the collection's own page, which would 404
  redirectTo?: string;
}

// Confirms and deletes a collection. Its items stay: only their link to this collection goes.
export function DeleteCollectionDialog({
  collection,
  itemCount,
  open,
  onOpenChange,
  redirectTo,
}: DeleteCollectionDialogProps) {
  const router = useRouter();
  const [isPending, runAction] = useServerAction();

  function handleDelete() {
    if (isPending) return;

    function close() {
      onOpenChange(false);
      if (redirectTo) router.replace(redirectTo);
      // The cards, stats and sidebar are server-rendered: refetch them without the collection
      router.refresh();
    }

    runAction(() => deleteCollection(collection.id), {
      failedMessage: DELETE_FAILED,
      onSuccess: () => {
        toast.success("Collection deleted");
        close();
      },
      // Already deleted elsewhere (another tab): close it all the same, so no dead collection stays on screen
      onNotFound: (result) => {
        toast.info(result.error ?? "This collection no longer exists.");
        close();
      },
    });
  }

  const itemsNote =
    itemCount === 1
      ? "Its 1 item stays in your library."
      : itemCount > 1
        ? `Its ${itemCount} items stay in your library.`
        : "";

  return (
    <ConfirmDeleteDialog
      open={open}
      onOpenChange={onOpenChange}
      isPending={isPending}
      title="Delete this collection?"
      description={
        <>
          <span className="font-medium text-foreground break-words">{collection.name}</span> will be
          deleted. {itemsNote}
        </>
      }
      onConfirm={handleDelete}
    />
  );
}
