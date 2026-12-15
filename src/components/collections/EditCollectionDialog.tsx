"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { updateCollection } from "@/actions/collections";
import { CollectionFormFields, type CollectionFormValues } from "@/components/collections/CollectionFormFields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FieldErrors } from "@/lib/validations/field-errors";
import type { CollectionHeader } from "@/types/collections";

const SAVE_FAILED = "Couldn't save the collection. Try again.";

interface EditCollectionDialogProps {
  collection: CollectionHeader;
  // Controlled, so the page's Edit button and a card's menu can both open it
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Where to go if it turns out to be gone: set on the collection's own page, which would 404
  redirectTo?: string;
}

function valuesOf(collection: CollectionHeader): CollectionFormValues {
  return { name: collection.name, description: collection.description ?? "" };
}

// Edits a collection's name and description. The server action validates everything (a name the
// user already has comes back as a name error); the client only blocks an empty name.
export function EditCollectionDialog({ collection, open, onOpenChange, redirectTo }: EditCollectionDialogProps) {
  const router = useRouter();
  const [values, setValues] = useState(() => valuesOf(collection));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  // Every open starts from the saved values, and saved values that arrive later (the refresh after
  // a save, when the dialog was reopened before it landed) replace untouched fields. Adjusted
  // during render, so the old text never paints.
  const saved = valuesOf(collection);
  const [snapshot, setSnapshot] = useState({ open, saved });
  const savedChanged = saved.name !== snapshot.saved.name || saved.description !== snapshot.saved.description;
  if (open !== snapshot.open || savedChanged) {
    const isOpening = open && !snapshot.open;
    const isUntouched = values.name === snapshot.saved.name && values.description === snapshot.saved.description;
    setSnapshot({ open, saved });
    if (isOpening || (savedChanged && isUntouched)) setValues(saved);
    if (isOpening) setFieldErrors({});
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      onOpenChange(true);
      return;
    }
    // Esc or a click outside can't close it while saving, nor drop edits without asking
    if (isPending) return;
    const hasChanges = values.name !== saved.name || values.description !== saved.description;
    if (hasChanges && !window.confirm("Discard your unsaved changes?")) return;
    onOpenChange(false);
  }

  function setField(field: keyof CollectionFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = { name: values.name, description: values.description };

    startTransition(async () => {
      let result;
      try {
        result = await updateCollection(collection.id, payload);
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error(SAVE_FAILED);
        return;
      }

      if (!result.success && !result.notFound) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error ?? SAVE_FAILED);
        return;
      }

      // Already deleted elsewhere (another tab): close it all the same and show what's left
      onOpenChange(false);
      if (result.success) {
        toast.success("Collection updated");
      } else {
        toast.info(result.error ?? "This collection no longer exists.");
        if (redirectTo) router.replace(redirectTo);
      }
      // The page header, cards and sidebar are server-rendered: refetch them with the new values
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit collection</DialogTitle>
          <DialogDescription>Change the collection&apos;s name or description.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <CollectionFormFields
            idPrefix={`edit-collection-${collection.id}`}
            values={values}
            fieldErrors={fieldErrors}
            onChange={setField}
          />

          <DialogFooter className="mt-0">
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || values.name.trim() === ""}>
              {isPending && <Loader2 aria-hidden className="animate-spin" />}
              {isPending ? "Saving" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
