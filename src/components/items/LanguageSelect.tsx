"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { codeLanguageOptions } from "@/lib/code-editor";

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
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const options = codeLanguageOptions(value);

  return (
    <Select
      value={value}
      items={options}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      {/* The label and the chosen language, so screen readers hear both */}
      <SelectTrigger
        id={id}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-describedby={describedById}
        aria-invalid={isInvalid}
        className="w-full sm:w-56"
      >
        <SelectValue id={valueId} />
      </SelectTrigger>
      <SelectContent aria-labelledby={labelId}>
        {options.map((option) => (
          <SelectItem key={option.value || "plaintext"} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
