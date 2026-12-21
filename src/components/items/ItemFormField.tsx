import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

interface ItemFormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  // A small control at the right of the label, such as the tags field's Suggest tags button
  labelAction?: ReactNode;
  children: ReactNode;
}

// A labelled input for the item forms, with its error (id `${id}-error`) or hint (`${id}-hint`) below.
// The label has id `${id}-label` for inputs it can't point at with htmlFor, such as the code editor.
export function ItemFormField({ id, label, hint, error, labelAction, children }: ItemFormFieldProps) {
  const labelElement = (
    <Label id={`${id}-label`} htmlFor={id}>
      {label}
    </Label>
  );

  return (
    <div className="space-y-2">
      {labelAction ? (
        <div className="flex items-center justify-between gap-2">
          {labelElement}
          {labelAction}
        </div>
      ) : (
        labelElement
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
