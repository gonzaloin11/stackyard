"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { updateItem } from "@/actions/items";
import { CODE_EDITOR_KEYBOARD_HINT, CodeEditor } from "@/components/items/CodeEditor";
import { FilePreview } from "@/components/items/FilePreview";
import { FileUpload } from "@/components/items/FileUpload";
import { BadgeList, DateCard, DrawerSection } from "@/components/items/ItemDrawerParts";
import { ItemFormField } from "@/components/items/ItemFormField";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetFooter } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { ItemDetail } from "@/lib/db/items";
import { isFileItemType, itemFileUrl } from "@/lib/files";
import {
  hasFormChanges,
  itemEditFields,
  itemFormValues,
  parseTagInput,
  type ItemFormValues,
} from "@/lib/item-fields";
import type { UploadedFile } from "@/lib/upload-file";
import type { FieldErrors } from "@/lib/validations/field-errors";
import { ITEM_LIMITS } from "@/lib/validations/items";

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
  // Told on every keystroke whether the form differs from the saved item
  onDirtyChange: (isDirty: boolean) => void;
}

// The drawer's edit mode: controlled inputs seeded from the item. Type, collections and dates
// stay read-only. A file or image item shows its file and can replace it with a new upload, which
// takes over only on Save. The server action validates everything; the client only blocks an
// empty title.
export function ItemEditForm({ item, onCancel, onSaved, onDirtyChange }: ItemEditFormProps) {
  const router = useRouter();
  const fields = itemEditFields(item.type);
  // The form mounts fresh for each edit, so the item it starts from never changes
  const [initialValues] = useState(() => itemFormValues(item));
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // A new upload that replaces the item's file on Save; FileUpload discards it if the form closes
  const [replacement, setReplacement] = useState<UploadedFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  // The latest values for handleReplacementChange, which runs when an upload finishes and would
  // otherwise see the values from when it started
  const valuesRef = useRef(initialValues);

  function setField(field: keyof ItemFormValues, value: string) {
    const next = { ...values, [field]: value };
    valuesRef.current = next;
    setValues(next);
    onDirtyChange(hasFormChanges(next, initialValues) || replacement !== null);
  }

  function handleReplacementChange(file: UploadedFile | null) {
    setReplacement(file);
    onDirtyChange(hasFormChanges(valuesRef.current, initialValues) || file !== null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Only the fields this type shows; the server ignores the rest anyway
    const payload = {
      title: values.title,
      description: values.description,
      tags: parseTagInput(values.tags),
      ...(fields.content && { content: values.content }),
      ...(fields.language && { language: values.language }),
      ...(fields.url && { url: values.url }),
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
        <ItemFormField id="item-title" label="Title" error={fieldErrors.title}>
          <Input
            id="item-title"
            value={values.title}
            onChange={(event) => setField("title", event.target.value)}
            maxLength={ITEM_LIMITS.title}
            required
            autoFocus
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "item-title-error" : undefined}
          />
        </ItemFormField>

        <ItemFormField id="item-description" label="Description" error={fieldErrors.description}>
          <Textarea
            id="item-description"
            value={values.description}
            onChange={(event) => setField("description", event.target.value)}
            maxLength={ITEM_LIMITS.description}
            rows={2}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={fieldErrors.description ? "item-description-error" : undefined}
          />
        </ItemFormField>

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

        {fields.content && (
          <ItemFormField
            id="item-content"
            label="Content"
            hint={fields.language ? CODE_EDITOR_KEYBOARD_HINT : undefined}
            error={fieldErrors.content}
          >
            {fields.language ? (
              <CodeEditor
                value={values.content}
                language={values.language}
                onChange={(content) => setField("content", content)}
                maxLength={ITEM_LIMITS.content}
                ariaLabel="Content"
                labelId="item-content-label"
                describedById={fieldErrors.content ? "item-content-error" : "item-content-hint"}
                isInvalid={Boolean(fieldErrors.content)}
              />
            ) : (
              <MarkdownEditor
                id="item-content"
                value={values.content}
                onChange={(content) => setField("content", content)}
                maxLength={ITEM_LIMITS.content}
                ariaLabel="Content"
                describedById={fieldErrors.content ? "item-content-error" : undefined}
                isInvalid={Boolean(fieldErrors.content)}
              />
            )}
          </ItemFormField>
        )}

        {fields.language && (
          <ItemFormField id="item-language" label="Language" error={fieldErrors.language}>
            <Input
              id="item-language"
              value={values.language}
              onChange={(event) => setField("language", event.target.value)}
              maxLength={ITEM_LIMITS.language}
              placeholder="typescript"
              spellCheck={false}
              aria-invalid={Boolean(fieldErrors.language)}
              aria-describedby={fieldErrors.language ? "item-language-error" : undefined}
            />
          </ItemFormField>
        )}

        {fields.url && (
          <ItemFormField id="item-url" label="URL" error={fieldErrors.url}>
            <Input
              id="item-url"
              type="url"
              value={values.url}
              onChange={(event) => setField("url", event.target.value)}
              maxLength={ITEM_LIMITS.url}
              placeholder="https://"
              spellCheck={false}
              aria-invalid={Boolean(fieldErrors.url)}
              aria-describedby={fieldErrors.url ? "item-url-error" : undefined}
            />
          </ItemFormField>
        )}

        <ItemFormField id="item-tags" label="Tags" hint="Separate tags with commas" error={fieldErrors.tags}>
          <Input
            id="item-tags"
            value={values.tags}
            onChange={(event) => setField("tags", event.target.value)}
            placeholder="react, hooks"
            aria-invalid={Boolean(fieldErrors.tags)}
            aria-describedby={fieldErrors.tags ? "item-tags-error" : "item-tags-hint"}
          />
        </ItemFormField>

        <dl className="grid grid-cols-2 gap-3">
          <DateCard label="Created" date={item.createdAt} />
          <DateCard label="Updated" date={item.updatedAt} />
        </dl>

        <DrawerSection title="Collections">
          <BadgeList names={item.collections.map((collection) => collection.name)} empty="Not in any collection." />
        </DrawerSection>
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
