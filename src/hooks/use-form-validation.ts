"use client";

import { useState } from "react";
import type { z } from "zod";
import { firstFieldErrors, firstInvalidField, type FieldErrors } from "@/lib/validations/field-errors";

// The browser-side check the auth and settings forms run before submitting, so obvious mistakes
// don't cost a round trip; the server checks again. On a failure it shows one error per field and
// moves focus to the highest field with one, so screen readers read its label and error.
export function useFormValidation<S extends z.ZodType>(schema: S) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function validate(form: HTMLFormElement): z.infer<S> | null {
    const result = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      const errors = firstFieldErrors(result.error);
      setFieldErrors(errors);
      const names = Array.from(form.elements, (element) => element.getAttribute("name") ?? "");
      const invalid = firstInvalidField(names, errors);
      if (invalid) form.querySelector<HTMLElement>(`[name="${CSS.escape(invalid)}"]`)?.focus();
      return null;
    }
    setFieldErrors({});
    return result.data;
  }

  return { fieldErrors, setFieldErrors, validate };
}
