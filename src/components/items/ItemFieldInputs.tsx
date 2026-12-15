import type { ReactNode } from "react";
import { CollectionsField } from "@/components/collections/CollectionsField";
import { CODE_EDITOR_KEYBOARD_HINT, CodeEditor } from "@/components/items/CodeEditor";
import { ItemFormField } from "@/components/items/ItemFormField";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ItemEditFields, ItemFormValues } from "@/lib/item-fields";
import type { FieldErrors } from "@/lib/validations/field-errors";
import { ITEM_LIMITS } from "@/lib/validations/items";

interface ItemFieldInputsProps {
  // Prefix of every field id ("new-item" -> "new-item-title"); labels, errors and hints hang off it
  idPrefix: string;
  fields: ItemEditFields;
  values: ItemFormValues;
  fieldErrors: FieldErrors;
  onFieldChange: (field: keyof ItemFormValues, value: string) => void;
  collectionIds: string[];
  onCollectionsChange: (collectionIds: string[]) => void;
  isUrlRequired?: boolean;
  autoFocusTitle?: boolean;
  // Rendered after the description, such as the edit form's file field
  children?: ReactNode;
}

// The item forms' fields: title, description, then the URL, content and language this type shows,
// then collections and tags. Shared by New item and the drawer's edit mode, which own the values
// and the submit.
export function ItemFieldInputs({
  idPrefix,
  fields,
  values,
  fieldErrors,
  onFieldChange,
  collectionIds,
  onCollectionsChange,
  isUrlRequired = false,
  autoFocusTitle = false,
  children,
}: ItemFieldInputsProps) {
  const id = (field: string) => `${idPrefix}-${field}`;
  const errorId = (field: string) => (fieldErrors[field] ? `${id(field)}-error` : undefined);

  return (
    <>
      <ItemFormField id={id("title")} label="Title" error={fieldErrors.title}>
        <Input
          id={id("title")}
          value={values.title}
          onChange={(event) => onFieldChange("title", event.target.value)}
          maxLength={ITEM_LIMITS.title}
          required
          autoFocus={autoFocusTitle}
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={errorId("title")}
        />
      </ItemFormField>

      <ItemFormField id={id("description")} label="Description" error={fieldErrors.description}>
        <Textarea
          id={id("description")}
          value={values.description}
          onChange={(event) => onFieldChange("description", event.target.value)}
          maxLength={ITEM_LIMITS.description}
          rows={2}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={errorId("description")}
        />
      </ItemFormField>

      {children}

      {fields.url && (
        <ItemFormField id={id("url")} label="URL" error={fieldErrors.url}>
          <Input
            id={id("url")}
            type="url"
            value={values.url}
            onChange={(event) => onFieldChange("url", event.target.value)}
            maxLength={ITEM_LIMITS.url}
            placeholder="https://"
            spellCheck={false}
            required={isUrlRequired}
            aria-invalid={Boolean(fieldErrors.url)}
            aria-describedby={errorId("url")}
          />
        </ItemFormField>
      )}

      {fields.content && (
        <ItemFormField
          id={id("content")}
          label="Content"
          hint={fields.language ? CODE_EDITOR_KEYBOARD_HINT : undefined}
          error={fieldErrors.content}
        >
          {fields.language ? (
            <CodeEditor
              value={values.content}
              language={values.language}
              onChange={(content) => onFieldChange("content", content)}
              maxLength={ITEM_LIMITS.content}
              ariaLabel="Content"
              labelId={`${id("content")}-label`}
              describedById={errorId("content") ?? `${id("content")}-hint`}
              isInvalid={Boolean(fieldErrors.content)}
            />
          ) : (
            <MarkdownEditor
              id={id("content")}
              value={values.content}
              onChange={(content) => onFieldChange("content", content)}
              maxLength={ITEM_LIMITS.content}
              ariaLabel="Content"
              describedById={errorId("content")}
              isInvalid={Boolean(fieldErrors.content)}
            />
          )}
        </ItemFormField>
      )}

      {fields.language && (
        <ItemFormField id={id("language")} label="Language" error={fieldErrors.language}>
          <Input
            id={id("language")}
            value={values.language}
            onChange={(event) => onFieldChange("language", event.target.value)}
            maxLength={ITEM_LIMITS.language}
            placeholder="typescript"
            spellCheck={false}
            aria-invalid={Boolean(fieldErrors.language)}
            aria-describedby={errorId("language")}
          />
        </ItemFormField>
      )}

      <CollectionsField
        id={id("collections")}
        value={collectionIds}
        onChange={onCollectionsChange}
        error={fieldErrors.collectionIds}
      />

      <ItemFormField id={id("tags")} label="Tags" hint="Separate tags with commas" error={fieldErrors.tags}>
        <Input
          id={id("tags")}
          value={values.tags}
          onChange={(event) => onFieldChange("tags", event.target.value)}
          placeholder="react, hooks"
          aria-invalid={Boolean(fieldErrors.tags)}
          aria-describedby={errorId("tags") ?? `${id("tags")}-hint`}
        />
      </ItemFormField>
    </>
  );
}
