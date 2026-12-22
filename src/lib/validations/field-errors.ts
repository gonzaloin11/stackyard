import type { z } from "zod";

export type FieldErrors = Partial<Record<string, string>>;

// First message per field, for showing one error under each input
export function firstFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

// The first of the form's field names (in screen order) that has an error, so focus lands on the
// highest field on screen; null when none has one
export function firstInvalidField(names: readonly string[], errors: FieldErrors): string | null {
  return names.find((name) => errors[name]) ?? null;
}
