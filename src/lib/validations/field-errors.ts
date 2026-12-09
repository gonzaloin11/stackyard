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
