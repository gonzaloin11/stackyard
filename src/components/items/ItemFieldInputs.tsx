import type { ReactNode } from "react";
import { CollectionsField } from "@/components/collections/CollectionsField";
import { CODE_EDITOR_KEYBOARD_HINT, CodeEditor } from "@/components/items/CodeEditor";
import { DescriptionField } from "@/components/items/DescriptionField";
import { ItemFormField } from "@/components/items/ItemFormField";
import { LanguageSelect } from "@/components/items/LanguageSelect";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { TagsField } from "@/components/items/TagsField";
import { Input } from "@/components/ui/input";
import type { SystemTypeSlug } from "@/lib/constants/item-types";
import type { ItemEditFields, ItemFormValues } from "@/lib/item-fields";
import type { FieldErrors } from "@/lib/validations/field-errors";
import { ITEM_LIMITS } from "@/lib/validations/items";

interface ItemFieldInputsProps {
  // The item's type, for the AI description; null for a custom type
  type: SystemTypeSlug | null;
  // Prefix of every field id ("new-item" -> "new-item-title"); labels, errors and hints hang off it
  idPrefix: string;
  fields: ItemEditFields;
  values: ItemFormValues;
  // The uploaded or current file's name (file and image items), for the AI description
  fileName?: string | null;
  fieldErrors: FieldErrors;
  onFieldChange: (field: keyof ItemFormValues, value: string) => void;
  collectionIds: string[];
  onCollectionsChange: (collectionIds: string[]) => void;
  isUrlRequired?: boolean;
  autoFocusTitle?: boolean;
  // Rendered after the description, such as the edit form's file field
  children?: ReactNode;
}

// The item forms' fields: title, description, then the URL, language and content this type shows,
// then collections and tags; description and tags get AI suggestions for Pro. Shared by New item and
// the drawer's edit mode, which own the values and the submit.
export function ItemFieldInputs({
  type,
  idPrefix,
  fields,
  values,
  fileName,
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

      <DescriptionField
        id={id("description")}
        value={values.description}
        onChange={(description) => onFieldChange("description", description)}
        error={fieldErrors.description}
        // Only what this type shows: text typed under another type is left behind
        source={{
          type,
          title: values.title,
          content: fields.content ? values.content : "",
          url: fields.url ? values.url : "",
          fileName: fields.file ? (fileName ?? "") : "",
          language: fields.language ? values.language : "",
        }}
      />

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

      {fields.language && (
        <ItemFormField id={id("language")} label="Language" error={fieldErrors.language}>
          <LanguageSelect
            id={id("language")}
            value={values.language}
            onChange={(language) => onFieldChange("language", language)}
            describedById={errorId("language")}
            isInvalid={Boolean(fieldErrors.language)}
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

      <CollectionsField
        id={id("collections")}
        value={collectionIds}
        onChange={onCollectionsChange}
        error={fieldErrors.collectionIds}
      />

      <TagsField
        id={id("tags")}
        value={values.tags}
        onChange={(tags) => onFieldChange("tags", tags)}
        error={fieldErrors.tags}
        title={values.title}
        // Only what this type shows: text typed under another type is left behind
        content={fields.content ? values.content : ""}
      />
    </>
  );
}
