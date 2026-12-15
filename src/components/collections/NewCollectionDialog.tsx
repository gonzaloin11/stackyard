"use client";

import { FolderPlus, Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { createCollection } from "@/actions/collections";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COLLECTION_LIMITS } from "@/lib/validations/collections";
import type { FieldErrors } from "@/lib/validations/field-errors";

const CREATE_FAILED = "Couldn't create the collection. Try again.";
const EMPTY_VALUES = { name: "", description: "" };

// The top bar's "New collection" button and its dialog. The server action validates everything
// (a name the user already has comes back as a name error); the client only blocks an empty name.
export function NewCollectionDialog() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  // The top bar outlives page changes, so a route change (browser Back, a link) closes the dialog.
  // Adjusted during render, as in NewItemDialog, so it never paints on the new page.
  const pathname = usePathname();
  const [dialogPathname, setDialogPathname] = useState(pathname);
  if (pathname !== dialogPathname) {
    setDialogPathname(pathname);
    setIsOpen(false);
  }

  function handleOpenChange(open: boolean) {
    if (open) {
      // Every dialog starts blank
      setValues(EMPTY_VALUES);
      setFieldErrors({});
      setIsOpen(true);
      return;
    }
    // Esc or a click outside can't close it while saving, nor drop typed text without asking
    if (isPending) return;
    const hasChanges = values.name.trim() !== "" || values.description.trim() !== "";
    if (hasChanges && !window.confirm("Discard this new collection?")) return;
    setIsOpen(false);
  }

  function setField(field: keyof typeof EMPTY_VALUES, value: string) {
    setValues({ ...values, [field]: value });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = { name: values.name, description: values.description };

    startTransition(async () => {
      let result;
      try {
        result = await createCollection(payload);
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error(CREATE_FAILED);
        return;
      }

      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error ?? CREATE_FAILED);
        return;
      }

      setIsOpen(false);
      toast.success("Collection created");
      // The stats, recent collections and sidebar are server-rendered: refetch them with the new one
      router.refresh();
    });
  }

  const errorId = (field: string) => (fieldErrors[field] ? `new-collection-${field}-error` : undefined);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {/* Icon-only below sm, where the top bar has no room for both labels */}
      <DialogTrigger render={<Button variant="outline" aria-label="New collection" />}>
        <FolderPlus data-icon="inline-start" />
        <span className="hidden sm:inline">New collection</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>Group related items under one name.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <ItemFormField id="new-collection-name" label="Name" error={fieldErrors.name}>
            <Input
              id="new-collection-name"
              value={values.name}
              onChange={(event) => setField("name", event.target.value)}
              maxLength={COLLECTION_LIMITS.name}
              required
              autoFocus
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={errorId("name")}
            />
          </ItemFormField>

          <ItemFormField id="new-collection-description" label="Description" error={fieldErrors.description}>
            <Textarea
              id="new-collection-description"
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
              maxLength={COLLECTION_LIMITS.description}
              rows={3}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={errorId("description")}
            />
          </ItemFormField>

          <DialogFooter className="mt-0">
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={isPending}>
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
