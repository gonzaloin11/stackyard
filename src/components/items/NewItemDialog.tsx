"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type RefObject } from "react";
import { toast } from "sonner";
import { createItem } from "@/actions/items";
import { PlanUsageLine } from "@/components/billing/PlanUsageLine";
import { ProFeatureGate } from "@/components/billing/ProFeatureGate";
import { showUpgradeToast } from "@/components/billing/upgrade-toast";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFieldInputs } from "@/components/items/ItemFieldInputs";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CreatableTypeSlug } from "@/lib/constants/item-types";
import { fileBaseName, isFileItemType } from "@/lib/files";
import {
  hasFormChanges,
  itemEditFields,
  itemPayload,
  visibleFormValues,
  type ItemFormValues,
} from "@/lib/item-fields";
import type { UploadedFile } from "@/lib/upload-file";
import type { FieldErrors } from "@/lib/validations/field-errors";
import { ITEM_LIMITS } from "@/lib/validations/items";

const CREATE_FAILED = "Couldn't create the item. Try again.";
const DEFAULT_TYPE: CreatableTypeSlug = "snippet";
const EMPTY_VALUES: ItemFormValues = { title: "", description: "", content: "", language: "", url: "", tags: "" };

interface NewItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The dialog has no trigger of its own (the top bar's New menu opens it), so focus goes here on close
  finalFocus: RefObject<HTMLElement | null>;
}

// The New item dialog, opened from the top bar's New menu. The fields follow the chosen type; the
// server action validates everything, the client only blocks an empty title (and an empty link URL
// or a missing upload).
export function NewItemDialog({ open, onOpenChange, finalFocus }: NewItemDialogProps) {
  const router = useRouter();
  const [type, setType] = useState<CreatableTypeSlug>(DEFAULT_TYPE);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // Files and images: the finished upload, saved with the item on Create
  const [upload, setUpload] = useState<UploadedFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fields = itemEditFields(type);

  // Every dialog starts blank. Adjusted during render when the menu opens it, so it never paints stale.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setType(DEFAULT_TYPE);
      setValues(EMPTY_VALUES);
      setCollectionIds([]);
      setFieldErrors({});
      setUpload(null);
      setIsUploading(false);
    }
  }

  // Esc or a click outside can't close it while saving, nor drop typed text or an upload without
  // asking. Closing unmounts FileUpload, which cancels or discards the upload.
  function requestClose() {
    if (isPending) return;
    const hasChanges =
      hasFormChanges(visibleFormValues(values, fields), EMPTY_VALUES) ||
      collectionIds.length > 0 ||
      upload !== null ||
      isUploading;
    if (hasChanges && !window.confirm("Discard this new item?")) return;
    onOpenChange(false);
  }

  // Errors belong to the last attempt; a field from another type must not show them again.
  // FileUpload is keyed by type, so switching between file and image discards the upload.
  function handleTypeChange(next: CreatableTypeSlug) {
    setType(next);
    setFieldErrors({});
    setUpload(null);
    setIsUploading(false);
  }

  // A blank title takes the file's name without its extension. Called when the upload finishes,
  // so it updates from the current values: the user may have typed while it ran.
  function handleUploadChange(file: UploadedFile | null) {
    setUpload(file);
    if (!file) return;
    const title = fileBaseName(file.name).slice(0, ITEM_LIMITS.title);
    setValues((current) => (current.title.trim() === "" ? { ...current, title } : current));
  }

  function setField(field: keyof ItemFormValues, value: string) {
    setValues({ ...values, [field]: value });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Only the fields this type shows; values typed under another type are left behind
    const payload = {
      type,
      ...itemPayload(values, fields),
      collectionIds,
      ...(fields.file && upload && { fileKey: upload.key, fileName: upload.name }),
    };

    startTransition(async () => {
      let result;
      try {
        result = await createItem(payload);
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error(CREATE_FAILED);
        return;
      }

      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {});
        if (result.upgradeRequired) showUpgradeToast(result.error ?? CREATE_FAILED, (href) => router.push(href));
        else toast.error(result.error ?? CREATE_FAILED);
        return;
      }

      onOpenChange(false);
      toast.success("Item created");
      // The lists, stats and sidebar counts are server-rendered: refetch them with the new item
      router.refresh();
    });
  }

  const isMissingRequired =
    values.title.trim() === "" || (fields.url && values.url.trim() === "") || (fields.file && upload === null);

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && requestClose()}>
      <DialogContent finalFocus={finalFocus} className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Pick a type, then fill in its fields.</DialogDescription>
          <PlanUsageLine limit="items" />
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="-mx-4 min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
            <ItemTypePicker value={type} onChange={handleTypeChange} disabled={isPending || isUploading} />

            {isFileItemType(type) && (
              // Free users can't get an upload URL, so they see the upgrade note instead
              <ProFeatureGate message="Files and images are a Pro feature.">
                <ItemFormField id="new-item-file" label={type === "image" ? "Image" : "File"} error={fieldErrors.file}>
                  <FileUpload
                    key={type}
                    id="new-item-file"
                    type={type}
                    value={upload}
                    onChange={handleUploadChange}
                    onUploadingChange={setIsUploading}
                    disabled={isPending}
                    describedById={fieldErrors.file ? "new-item-file-error" : undefined}
                    isInvalid={Boolean(fieldErrors.file)}
                  />
                </ItemFormField>
              </ProFeatureGate>
            )}

            <ItemFieldInputs
              idPrefix="new-item"
              fields={fields}
              values={values}
              fieldErrors={fieldErrors}
              onFieldChange={setField}
              collectionIds={collectionIds}
              onCollectionsChange={setCollectionIds}
              isUrlRequired
              autoFocusTitle={!fields.file}
            />
          </div>

          <DialogFooter className="mt-0">
            <Button type="button" variant="ghost" onClick={requestClose} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || isUploading || isMissingRequired}>
              {isPending && <Loader2 aria-hidden className="animate-spin" />}
              {isPending ? "Creating" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
