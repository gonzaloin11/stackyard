"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { deleteItem } from "@/actions/items";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useServerAction } from "@/hooks/use-server-action";
import type { ItemDetail } from "@/types/items";

const DELETE_FAILED = "Couldn't delete the item. Try again.";

interface DeleteItemDialogProps {
  // null while the detail loads or after it failed: the trigger stays disabled
  item: ItemDetail | null;
  onDeleted: (id: string) => void;
  // The trigger's content (icon and label), so it matches the other drawer actions
  children: ReactNode;
}

export function DeleteItemDialog({ item, onDeleted, children }: DeleteItemDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, runAction] = useServerAction();

  function handleDelete() {
    if (!item || isPending) return;
    const { id } = item;

    function close() {
      setIsOpen(false);
      onDeleted(id);
      // The lists, stats and sidebar counts are server-rendered: refetch them without the item
      router.refresh();
    }

    runAction(() => deleteItem(id), {
      failedMessage: DELETE_FAILED,
      onSuccess: () => {
        toast.success("Item deleted");
        close();
      },
      // Already deleted elsewhere (another tab): close it all the same, so no dead item stays on screen
      onNotFound: (result) => {
        toast.info(result.error ?? "This item no longer exists.");
        close();
      },
    });
  }

  return (
    <ConfirmDeleteDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      isPending={isPending}
      title="Delete this item?"
      description={
        <>
          <span className="font-medium text-foreground break-words">{item?.title}</span> will be
          deleted permanently. It can&apos;t be undone.
        </>
      }
      onConfirm={handleDelete}
      trigger={
        <AlertDialogTrigger
          disabled={!item}
          render={<Button variant="ghost" className="ml-auto text-destructive" />}
        >
          {children}
        </AlertDialogTrigger>
      }
    />
  );
}
