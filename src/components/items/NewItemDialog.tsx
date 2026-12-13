"use client";

import { Loader2, Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { createItem } from "@/actions/items";
import { CODE_EDITOR_KEYBOARD_HINT, CodeEditor } from "@/components/items/CodeEditor";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField } from "@/components/items/ItemFormField";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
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
import type { CreatableTypeSlug } from "@/lib/constants/item-types";
import { fileExtension, isFileItemType } from "@/lib/files";
import {
  hasFormChanges,
  itemEditFields,
  parseTagInput,
  visibleFormValues,
  type ItemFormValues,
} from "@/lib/item-fields";
import type { UploadedFile } from "@/lib/upload-file";
import type { FieldErrors } from "@/lib/validations/field-errors";
import { ITEM_LIMITS } from "@/lib/validations/items";

const CREATE_FAILED = "Couldn't create the item. Try again.";
const DEFAULT_TYPE: CreatableTypeSlug = "snippet";
const EMPTY_VALUES: ItemFormValues = { title: "", description: "", content: "", language: "", url: "", tags: "" };

// The top bar's "New item" button and its dialog. The fields follow the chosen type; the server
// action validates everything, the client only blocks an empty title (and an empty link URL or a
// missing upload).
export function NewItemDialog() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<CreatableTypeSlug>(DEFAULT_TYPE);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // Files and images: the finished upload, saved with the item on Create
  const [upload, setUpload] = useState<UploadedFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fields = itemEditFields(type);

  // The top bar outlives page changes, so a route change (browser Back, a link) closes the dialog.
  // Adjusted during render, as in ItemDrawerProvider, so it never paints on the new page.
  const pathname = usePathname();
  const [dialogPathname, setDialogPathname] = useState(pathname);
  if (pathname !== dialogPathname) {
    setDialogPathname(pathname);
    setIsOpen(false);
  }

  function handleOpenChange(open: boolean) {
    if (open) {
      // Every dialog starts blank
      setType(DEFAULT_TYPE);
      setValues(EMPTY_VALUES);
      setFieldErrors({});
      setUpload(null);
      setIsUploading(false);
      setIsOpen(true);
      return;
    }
    // Esc or a click outside can't close it while saving, nor drop typed text or an upload
    // without asking. Closing unmounts FileUpload, which cancels or discards the upload.
    if (isPending) return;
    const hasChanges = hasFormChanges(visibleFormValues(values, fields), EMPTY_VALUES) || upload !== null || isUploading;
    if (hasChanges && !window.confirm("Discard this new item?")) return;
    setIsOpen(false);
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
    const extension = fileExtension(file.name);
    const title = (extension ? file.name.slice(0, -(extension.length + 1)) : file.name).slice(0, ITEM_LIMITS.title);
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
      title: values.title,
      description: values.description,
      tags: parseTagInput(values.tags),
      ...(fields.content && { content: values.content }),
      ...(fields.language && { language: values.language }),
      ...(fields.url && { url: values.url }),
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
        toast.error(result.error ?? CREATE_FAILED);
        return;
      }

      setIsOpen(false);
      toast.success("Item created");
      // The lists, stats and sidebar counts are server-rendered: refetch them with the new item
      router.refresh();
    });
  }

  const isMissingRequired =
    values.title.trim() === "" || (fields.url && values.url.trim() === "") || (fields.file && upload === null);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <Plus data-icon="inline-start" />
        New item
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Pick a type, then fill in its fields.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="-mx-4 min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
            <ItemTypePicker value={type} onChange={handleTypeChange} disabled={isPending || isUploading} />

            {isFileItemType(type) && (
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
            )}

            <ItemFormField id="new-item-title" label="Title" error={fieldErrors.title}>
              <Input
                id="new-item-title"
                value={values.title}
                onChange={(event) => setField("title", event.target.value)}
                maxLength={ITEM_LIMITS.title}
                required
                autoFocus={!fields.file}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "new-item-title-error" : undefined}
              />
            </ItemFormField>

            <ItemFormField id="new-item-description" label="Description" error={fieldErrors.description}>
              <Textarea
                id="new-item-description"
                value={values.description}
                onChange={(event) => setField("description", event.target.value)}
                maxLength={ITEM_LIMITS.description}
                rows={2}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? "new-item-description-error" : undefined}
              />
            </ItemFormField>

            {fields.url && (
              <ItemFormField id="new-item-url" label="URL" error={fieldErrors.url}>
                <Input
                  id="new-item-url"
                  type="url"
                  value={values.url}
                  onChange={(event) => setField("url", event.target.value)}
                  maxLength={ITEM_LIMITS.url}
                  placeholder="https://"
                  spellCheck={false}
                  required
                  aria-invalid={Boolean(fieldErrors.url)}
                  aria-describedby={fieldErrors.url ? "new-item-url-error" : undefined}
                />
              </ItemFormField>
            )}

            {fields.content && (
              <ItemFormField
                id="new-item-content"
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
                    labelId="new-item-content-label"
                    describedById={fieldErrors.content ? "new-item-content-error" : "new-item-content-hint"}
                    isInvalid={Boolean(fieldErrors.content)}
                  />
                ) : (
                  <MarkdownEditor
                    id="new-item-content"
                    value={values.content}
                    onChange={(content) => setField("content", content)}
                    maxLength={ITEM_LIMITS.content}
                    ariaLabel="Content"
                    describedById={fieldErrors.content ? "new-item-content-error" : undefined}
                    isInvalid={Boolean(fieldErrors.content)}
                  />
                )}
              </ItemFormField>
            )}

            {fields.language && (
              <ItemFormField id="new-item-language" label="Language" error={fieldErrors.language}>
                <Input
                  id="new-item-language"
                  value={values.language}
                  onChange={(event) => setField("language", event.target.value)}
                  maxLength={ITEM_LIMITS.language}
                  placeholder="typescript"
                  spellCheck={false}
                  aria-invalid={Boolean(fieldErrors.language)}
                  aria-describedby={fieldErrors.language ? "new-item-language-error" : undefined}
                />
              </ItemFormField>
            )}

            <ItemFormField id="new-item-tags" label="Tags" hint="Separate tags with commas" error={fieldErrors.tags}>
              <Input
                id="new-item-tags"
                value={values.tags}
                onChange={(event) => setField("tags", event.target.value)}
                placeholder="react, hooks"
                aria-invalid={Boolean(fieldErrors.tags)}
                aria-describedby={fieldErrors.tags ? "new-item-tags-error" : "new-item-tags-hint"}
              />
            </ItemFormField>
          </div>

          <DialogFooter className="mt-0">
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={isPending}>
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
