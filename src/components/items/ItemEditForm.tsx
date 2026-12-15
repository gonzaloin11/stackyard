"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { updateItem } from "@/actions/items";
import { FilePreview } from "@/components/items/FilePreview";
import { FileUpload } from "@/components/items/FileUpload";
import { DateCard } from "@/components/items/ItemDrawerParts";
import { ItemFieldInputs } from "@/components/items/ItemFieldInputs";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/sheet";
import { isFileItemType, itemFileUrl } from "@/lib/files";
import {
  hasFormChanges,
  itemEditFields,
  itemFormValues,
  itemPayload,
  sameIdSet,
  type ItemFormValues,
} from "@/lib/item-fields";
import type { UploadedFile } from "@/lib/upload-file";
import type { FieldErrors } from "@/lib/validations/field-errors";
import type { ItemDetail } from "@/types/items";

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
  // Told on every keystroke whether the form differs from the saved item
  onDirtyChange: (isDirty: boolean) => void;
}

// The drawer's edit mode: controlled inputs seeded from the item, its collections pre-ticked.
// Type and dates stay read-only. A file or image item shows its file and can replace it with a new upload, which
// takes over only on Save. The server action validates everything; the client only blocks an
// empty title.
export function ItemEditForm({ item, onCancel, onSaved, onDirtyChange }: ItemEditFormProps) {
  const router = useRouter();
  const fields = itemEditFields(item.type);
  // The form mounts fresh for each edit, so the item it starts from never changes
  const [initialValues] = useState(() => itemFormValues(item));
  const [values, setValues] = useState(initialValues);
  const [initialCollectionIds] = useState(() => item.collections.map((collection) => collection.id));
  const [collectionIds, setCollectionIds] = useState(initialCollectionIds);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // A new upload that replaces the item's file on Save; FileUpload discards it if the form closes
  const [replacement, setReplacement] = useState<UploadedFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  // The latest values and collections for handleReplacementChange, which runs when an upload
  // finishes and would otherwise see the ones from when it started
  const valuesRef = useRef(initialValues);
  const collectionIdsRef = useRef(initialCollectionIds);

  function reportDirty(nextValues: ItemFormValues, nextCollectionIds: string[], nextReplacement: UploadedFile | null) {
    onDirtyChange(
      hasFormChanges(nextValues, initialValues) ||
        !sameIdSet(nextCollectionIds, initialCollectionIds) ||
        nextReplacement !== null,
    );
  }

  function setField(field: keyof ItemFormValues, value: string) {
    const next = { ...values, [field]: value };
    valuesRef.current = next;
    setValues(next);
    reportDirty(next, collectionIds, replacement);
  }

  function handleCollectionsChange(next: string[]) {
    collectionIdsRef.current = next;
    setCollectionIds(next);
    reportDirty(values, next, replacement);
  }

  function handleReplacementChange(file: UploadedFile | null) {
    setReplacement(file);
    reportDirty(valuesRef.current, collectionIdsRef.current, file);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Only the fields this type shows; the server ignores the rest anyway. The collections go as
    // the whole set, which replaces the item's.
    const payload = {
      ...itemPayload(values, fields),
      collectionIds,
      ...(fields.file && replacement && { fileKey: replacement.key, fileName: replacement.name }),
    };

    startTransition(async () => {
      let result;
      try {
        result = await updateItem(item.id, payload);
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error("Couldn't save the item. Try again.");
        return;
      }

      if (!result.success || !result.data) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error ?? "Couldn't save the item. Try again.");
        return;
      }

      toast.success("Item saved");
      onSaved(result.data);
      // The cards behind the drawer are server-rendered: refetch them so they show the edit
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <ItemFieldInputs
          idPrefix="item"
          fields={fields}
          values={values}
          fieldErrors={fieldErrors}
          onFieldChange={setField}
          collectionIds={collectionIds}
          onCollectionsChange={handleCollectionsChange}
          autoFocusTitle
        >
          {fields.file && isFileItemType(item.type) && (
            <ItemFormField id="item-file" label={item.type === "image" ? "Image" : "File"} error={fieldErrors.file}>
              <div className="space-y-2">
                {!replacement && !isUploading && item.fileName && (
                  <FilePreview
                    name={item.fileName}
                    size={item.fileSize}
                    mimeType={item.mimeType}
                    imageSrc={item.type === "image" ? itemFileUrl(item.id) : null}
                  />
                )}
                <FileUpload
                  id="item-file"
                  type={item.type}
                  value={replacement}
                  onChange={handleReplacementChange}
                  onUploadingChange={setIsUploading}
                  prompt={item.fileName ? "Drag a new file here to replace it, or browse" : undefined}
                  disabled={isPending}
                  describedById={fieldErrors.file ? "item-file-error" : undefined}
                  isInvalid={Boolean(fieldErrors.file)}
                />
              </div>
            </ItemFormField>
          )}
        </ItemFieldInputs>

        <dl className="grid grid-cols-2 gap-3">
          <DateCard label="Created" date={item.createdAt} />
          <DateCard label="Updated" date={item.updatedAt} />
        </dl>
      </div>

      <SheetFooter className="flex-row justify-end gap-2 border-t border-border p-3">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={isPending || isUploading || values.title.trim() === ""}>
          {isPending && <Loader2 aria-hidden className="animate-spin" />}
          {isPending ? "Saving" : "Save"}
        </Button>
      </SheetFooter>
    </form>
  );
}
