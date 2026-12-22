"use client";

import type { ComponentProps } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface SelectOption<T> {
  value: T;
  label: string;
}

interface OptionSelectProps<T extends string | number> {
  // The visible label the caller renders, and the id for the chosen value's text
  labelId: string;
  valueId: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (next: T) => void;
  triggerClassName?: string;
  // Anything else the trigger needs: its id, aria-describedby, aria-invalid, aria-busy
  triggerProps?: Omit<ComponentProps<typeof SelectTrigger>, "className" | "aria-labelledby" | "children">;
}

// A single-choice dropdown named by a label outside it. The trigger reads the label and the chosen
// value, so screen readers hear both; the list reads the label.
export function OptionSelect<T extends string | number>({
  labelId,
  valueId,
  value,
  options,
  onChange,
  triggerClassName,
  triggerProps,
}: OptionSelectProps<T>) {
  return (
    <Select
      value={value}
      items={options}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger {...triggerProps} aria-labelledby={`${labelId} ${valueId}`} className={triggerClassName}>
        <SelectValue id={valueId} />
      </SelectTrigger>
      <SelectContent aria-labelledby={labelId}>
        {options.map((option) => (
          <SelectItem key={String(option.value) || "empty"} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
