"use client";

import { OptionSelect } from "@/components/shared/OptionSelect";
import { codeLanguageOptions } from "@/lib/code-editor";
import { fieldIds } from "@/lib/field-ids";

interface LanguageSelectProps {
  // The trigger's id; ItemFormField's label points at it and has the id `${id}-label`
  id: string;
  // The stored language, "" for plain text
  value: string;
  onChange: (language: string) => void;
  describedById?: string;
  isInvalid?: boolean;
}

// The item forms' language dropdown for snippets and commands. A language stored before the list
// existed stays selectable, so saving the item keeps it.
export function LanguageSelect({ id, value, onChange, describedById, isInvalid = false }: LanguageSelectProps) {
  const { labelId, valueId } = fieldIds(id);

  return (
    <OptionSelect
      labelId={labelId}
      valueId={valueId}
      value={value}
      options={codeLanguageOptions(value)}
      onChange={onChange}
      triggerClassName="w-full sm:w-56"
      triggerProps={{ id, "aria-describedby": describedById, "aria-invalid": isInvalid }}
    />
  );
}
