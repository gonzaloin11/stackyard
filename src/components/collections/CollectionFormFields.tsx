"use client";

import { ItemFormField } from "@/components/items/ItemFormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorIdFor } from "@/lib/field-ids";
import { COLLECTION_LIMITS } from "@/lib/validations/collections";
import type { FieldErrors } from "@/lib/validations/field-errors";

export interface CollectionFormValues {
  name: string;
  description: string;
}

interface CollectionFormFieldsProps {
  // Prefix for the field ids (`${idPrefix}-name`), unique per dialog
  idPrefix: string;
  values: CollectionFormValues;
  fieldErrors: FieldErrors;
  onChange: (field: keyof CollectionFormValues, value: string) => void;
}

// Name and description inputs shared by the New collection and Edit collection dialogs
export function CollectionFormFields({ idPrefix, values, fieldErrors, onChange }: CollectionFormFieldsProps) {
  const errorId = (field: string) => errorIdFor(`${idPrefix}-${field}`, fieldErrors[field]);

  return (
    <>
      <ItemFormField id={`${idPrefix}-name`} label="Name" error={fieldErrors.name}>
        <Input
          id={`${idPrefix}-name`}
          value={values.name}
          onChange={(event) => onChange("name", event.target.value)}
          maxLength={COLLECTION_LIMITS.name}
          required
          autoFocus
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={errorId("name")}
        />
      </ItemFormField>

      <ItemFormField id={`${idPrefix}-description`} label="Description" error={fieldErrors.description}>
        <Textarea
          id={`${idPrefix}-description`}
          value={values.description}
          onChange={(event) => onChange("description", event.target.value)}
          maxLength={COLLECTION_LIMITS.description}
          rows={3}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={errorId("description")}
        />
      </ItemFormField>
    </>
  );
}
