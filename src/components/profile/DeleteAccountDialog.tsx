"use client";

import { useState, useTransition } from "react";
import { deleteAccount } from "@/actions/profile";
import { FormAlert } from "@/components/auth/FormAlert";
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

interface DeleteAccountDialogProps {
  items: number;
  collections: number;
}

function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function DeleteAccountDialog({ items, collections }: DeleteAccountDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    setError(null);
    // On success the action signs out and redirects to /sign-in, so only failures come back
    startTransition(async () => {
      const result = await deleteAccount();
      if (result.error) setError(result.error);
    });
  }

  return (
    <AlertDialog onOpenChange={(open) => !open && setError(null)}>
      <AlertDialogTrigger render={<Button variant="destructive" className="justify-self-start" />}>
        Delete account
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes your account, {pluralize(items, "item")} and{" "}
            {pluralize(collections, "collection")}. It can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <FormAlert message={error} />}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          {/* Stays focusable while pending, so keyboard focus doesn't drop out of the dialog */}
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={handleDelete}
          >
            {isPending ? "Deleting..." : "Delete account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
