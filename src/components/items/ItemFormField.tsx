import type { ReactNode } from "react";
import { FieldMessage } from "@/components/items/FieldMessage";
import { Label } from "@/components/ui/label";
import { fieldIds } from "@/lib/field-ids";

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
    <Label id={fieldIds(id).labelId} htmlFor={id}>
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
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
