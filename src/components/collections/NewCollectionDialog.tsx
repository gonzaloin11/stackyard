"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type RefObject } from "react";
import { toast } from "sonner";
import { createCollection } from "@/actions/collections";
import { PlanUsageLine } from "@/components/billing/PlanUsageLine";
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
import { useServerAction } from "@/hooks/use-server-action";
import type { FieldErrors } from "@/lib/validations/field-errors";

const CREATE_FAILED = "Couldn't create the collection. Try again.";
const EMPTY_VALUES: CollectionFormValues = { name: "", description: "" };

interface NewCollectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The dialog has no trigger of its own (the top bar's New menu opens it), so focus goes here on close
  finalFocus: RefObject<HTMLElement | null>;
}

// The New collection dialog, opened from the top bar's New menu. The server action validates
// everything (a name the user already has comes back as a name error); the client only blocks an
// empty name.
export function NewCollectionDialog({ open, onOpenChange, finalFocus }: NewCollectionDialogProps) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, runAction] = useServerAction();

  // Every dialog starts blank. Adjusted during render when the menu opens it, so it never paints stale.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValues(EMPTY_VALUES);
      setFieldErrors({});
    }
  }

  // Esc or a click outside can't close it while saving, nor drop typed text without asking
  function requestClose() {
    if (isPending) return;
    const hasChanges = values.name.trim() !== "" || values.description.trim() !== "";
    if (hasChanges && !window.confirm("Discard this new collection?")) return;
    onOpenChange(false);
  }

  function setField(field: keyof CollectionFormValues, value: string) {
    setValues({ ...values, [field]: value });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = { name: values.name, description: values.description };

    runAction(() => createCollection(payload), {
      failedMessage: CREATE_FAILED,
      onFieldErrors: setFieldErrors,
      onSuccess: () => {
        onOpenChange(false);
        toast.success("Collection created");
        // The stats, recent collections and sidebar are server-rendered: refetch them with the new one
        router.refresh();
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && requestClose()}>
      <DialogContent finalFocus={finalFocus} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>Group related items under one name.</DialogDescription>
          <PlanUsageLine limit="collections" />
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <CollectionFormFields idPrefix="new-collection" values={values} fieldErrors={fieldErrors} onChange={setField} />

          <DialogFooter className="mt-0">
            <Button type="button" variant="ghost" onClick={requestClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || values.name.trim() === ""}>
              {isPending && <Loader2 aria-hidden className="animate-spin" />}
              {isPending ? "Creating" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
