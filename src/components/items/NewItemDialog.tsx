"use client";

import { Loader2, Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { createItem } from "@/actions/items";
import { CODE_EDITOR_KEYBOARD_HINT, CodeEditor } from "@/components/items/CodeEditor";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CreatableTypeSlug } from "@/lib/constants/item-types";
import {
  hasFormChanges,
  itemEditFields,
  parseTagInput,
  visibleFormValues,
  type ItemFormValues,
} from "@/lib/item-fields";
import type { FieldErrors } from "@/lib/validations/field-errors";
import { ITEM_LIMITS } from "@/lib/validations/items";

const CREATE_FAILED = "Couldn't create the item. Try again.";
const DEFAULT_TYPE: CreatableTypeSlug = "snippet";
const EMPTY_VALUES: ItemFormValues = { title: "", description: "", content: "", language: "", url: "", tags: "" };

// The top bar's "New item" button and its dialog. The fields follow the chosen type; the server
// action validates everything, the client only blocks an empty title (and an empty link URL).
export function NewItemDialog() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<CreatableTypeSlug>(DEFAULT_TYPE);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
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
      setIsOpen(true);
      return;
    }
    // Esc or a click outside can't close it while saving, nor drop typed text without asking
    if (isPending) return;
    if (hasFormChanges(visibleFormValues(values, fields), EMPTY_VALUES) && !window.confirm("Discard this new item?")) return;
    setIsOpen(false);
  }

  // Errors belong to the last attempt; a field from another type must not show them again
  function handleTypeChange(next: CreatableTypeSlug) {
    setType(next);
    setFieldErrors({});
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

  const isMissingRequired = values.title.trim() === "" || (fields.url && values.url.trim() === "");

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
            <ItemTypePicker value={type} onChange={handleTypeChange} disabled={isPending} />

            <ItemFormField id="new-item-title" label="Title" error={fieldErrors.title}>
              <Input
                id="new-item-title"
                value={values.title}
                onChange={(event) => setField("title", event.target.value)}
                maxLength={ITEM_LIMITS.title}
                required
                autoFocus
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
                  <Textarea
                    id="new-item-content"
                    value={values.content}
                    onChange={(event) => setField("content", event.target.value)}
                    maxLength={ITEM_LIMITS.content}
                    rows={6}
                    spellCheck={false}
                    className="max-h-72 font-mono text-xs leading-relaxed md:text-xs"
                    aria-invalid={Boolean(fieldErrors.content)}
                    aria-describedby={fieldErrors.content ? "new-item-content-error" : undefined}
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
            <Button type="submit" disabled={isPending || isMissingRequired}>
              {isPending && <Loader2 aria-hidden className="animate-spin" />}
              {isPending ? "Creating" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
