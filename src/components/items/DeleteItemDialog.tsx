"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { deleteItem } from "@/actions/items";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ItemDetail } from "@/lib/db/items";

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
  const [isPending, startTransition] = useTransition();

  // Esc, Cancel or a click outside can't close the dialog while the delete is running
  function handleOpenChange(open: boolean) {
    if (!open && isPending) return;
    setIsOpen(open);
  }

  function handleDelete() {
    if (!item || isPending) return;
    const { id } = item;

    startTransition(async () => {
      let result;
      try {
        result = await deleteItem(id);
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error(DELETE_FAILED);
        return;
      }

      if (!result.success && !result.notFound) {
        toast.error(result.error ?? DELETE_FAILED);
        return;
      }

      // Already deleted elsewhere (another tab): close it all the same, so no dead item stays on screen
      setIsOpen(false);
      if (result.success) toast.success("Item deleted");
      else toast.info(result.error ?? "This item no longer exists.");
      onDeleted(id);
      // The lists, stats and sidebar counts are server-rendered: refetch them without the item
      router.refresh();
    });
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        disabled={!item}
        render={<Button variant="ghost" size="sm" className="ml-auto text-destructive" />}
      >
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground break-words">{item?.title}</span> will be
            deleted permanently. It can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          {/* Stays focusable while disabled, so keyboard focus doesn't drop out of the dialog */}
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={handleDelete}
          >
            {isPending && <Loader2 aria-hidden className="animate-spin" />}
            {isPending ? "Deleting" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
