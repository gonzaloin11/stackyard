"use client";

import { useState, useTransition, type FormEvent } from "react";
import { deleteAccount } from "@/actions/profile";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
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

const FORM_ID = "delete-account-form";

interface DeleteAccountDialogProps {
  items: number;
  collections: number;
  // Credentials accounts confirm with their password; GitHub-only accounts type their email
  hasPassword: boolean;
}

function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function DeleteAccountDialog({ items, collections, hasPassword }: DeleteAccountDialogProps) {
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const canDelete = confirmation.trim() !== "" && !isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canDelete) return;
    const formData = new FormData(event.currentTarget);
    setError(null);
    // On success the action signs out and redirects to /sign-in, so only failures come back
    startTransition(async () => {
      const result = await deleteAccount(formData);
      if (result.error) setError(result.error);
    });
  }

  function handleOpenChange(open: boolean) {
    if (open) return;
    setConfirmation("");
    setError(null);
  }

  return (
    <AlertDialog onOpenChange={handleOpenChange}>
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
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
          {hasPassword ? (
            <FormField
              name="password"
              label="Enter your password to confirm"
              type="password"
              autoComplete="current-password"
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          ) : (
            <FormField
              name="email"
              label="Type your account email to confirm"
              type="email"
              autoComplete="off"
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          )}
        </form>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          {/* Stays focusable while disabled, so keyboard focus doesn't drop out of the dialog */}
          <AlertDialogAction
            type="submit"
            form={FORM_ID}
            variant="destructive"
            disabled={!canDelete}
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Delete account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
