import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

interface ItemFormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

// A labelled input for the item forms, with its error (id `${id}-error`) or hint (`${id}-hint`) below
export function ItemFormField({ id, label, hint, error, children }: ItemFormFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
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
