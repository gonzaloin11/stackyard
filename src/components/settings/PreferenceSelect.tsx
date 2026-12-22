"use client";

import { ROW_CLASS } from "@/components/settings/preference-row";
import { OptionSelect } from "@/components/shared/OptionSelect";
import { fieldIds } from "@/lib/field-ids";

interface PreferenceSelectProps<T extends string | number> {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

// An editor preference picked from a list, such as the font size
export function PreferenceSelect<T extends string | number>({ id, label, value, options, onChange }: PreferenceSelectProps<T>) {
  const { labelId, valueId } = fieldIds(id);

  return (
    <div className={ROW_CLASS}>
      <span id={labelId} className="text-sm font-medium">
        {label}
      </span>
      <OptionSelect
        labelId={labelId}
        valueId={valueId}
        value={value}
        options={options}
        onChange={onChange}
        triggerClassName="w-36"
        triggerProps={{ id }}
      />
    </div>
  );
}
