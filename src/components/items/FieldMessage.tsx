import { fieldIds } from "@/lib/field-ids";

interface FieldMessageProps {
  // The input's id; the line takes `${id}-error` or `${id}-hint`
  id: string;
  error?: string;
  hint?: string;
}

// The line under a form field: its error, else its hint, else nothing
export function FieldMessage({ id, error, hint }: FieldMessageProps) {
  const { errorId, hintId } = fieldIds(id);
  if (error) {
    return (
      <p id={errorId} className="text-xs text-destructive">
        {error}
      </p>
    );
  }
  if (!hint) return null;
  return (
    <p id={hintId} className="text-xs text-muted-foreground">
      {hint}
    </p>
  );
}
