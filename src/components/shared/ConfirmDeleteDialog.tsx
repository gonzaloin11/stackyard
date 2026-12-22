"use client";

import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  title: string;
  description: ReactNode;
  onConfirm: () => void;
  // An AlertDialogTrigger, for a dialog that opens from its own button
  trigger?: ReactNode;
}

// The confirm step before a delete: Cancel and a destructive Delete that shows a spinner while the
// request runs. Esc, Cancel or a click outside can't close it until the request ends.
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  isPending,
  title,
  description,
  onConfirm,
  trigger,
}: ConfirmDeleteDialogProps) {
  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isPending) return;
    onOpenChange(nextOpen);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {trigger}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          {/* Stays focusable while disabled, so keyboard focus doesn't drop out of the dialog */}
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={onConfirm}
          >
            {isPending && <Loader2 aria-hidden className="animate-spin" />}
            {isPending ? "Deleting" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
