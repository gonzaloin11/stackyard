// The ids a form field's label, error, hint and value text carry, derived from the input's id, so
// aria-labelledby and aria-describedby always point at the element ItemFormField renders.

export interface FieldIds {
  labelId: string;
  errorId: string;
  hintId: string;
  // A screen-reader-only span naming a select's current value
  valueId: string;
}

export function fieldIds(id: string): FieldIds {
  return {
    labelId: `${id}-label`,
    errorId: `${id}-error`,
    hintId: `${id}-hint`,
    valueId: `${id}-value`,
  };
}

// The error line's id while the field has an error, for aria-describedby
export function errorIdFor(id: string, error: string | null | undefined): string | undefined {
  return error ? fieldIds(id).errorId : undefined;
}
