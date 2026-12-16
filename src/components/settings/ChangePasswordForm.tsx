"use client";

import { useState, useTransition, type FormEvent } from "react";
import { changePassword, type ChangePasswordState } from "@/actions/profile";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { changePasswordSchema } from "@/lib/validations/auth";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";

const INITIAL_STATE: ChangePasswordState = { success: false, data: null, error: null };

export function ChangePasswordForm() {
  const [state, setState] = useState(INITIAL_STATE);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  // Checked here first so obvious mistakes don't cost a round trip; the server checks again
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const result = changePasswordSchema.safeParse({
      currentPassword: formData.get("currentPassword"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });
    if (!result.success) {
      const errors = firstFieldErrors(result.error);
      setFieldErrors(errors);
      setState(INITIAL_STATE);
      // Focus reads the field's label and its error (aria-describedby) to screen readers
      const firstInvalid = Object.keys(errors)[0];
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setFieldErrors({});
    // Clear the last result, so a repeated message mounts again and is announced again
    setState(INITIAL_STATE);
    startTransition(async () => {
      const nextState = await changePassword(formData);
      setState(nextState);
      // Clear the fields only on success, so a wrong current password can be corrected in place
      if (nextState.success) form.reset();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {state.error && <FormAlert message={state.error} />}
      {/* Always mounted: screen readers announce text added to an existing live region */}
      <div aria-live="polite" className="empty:hidden">
        {state.success && <FormAlert message="Password updated." tone="success" />}
      </div>
      <FormField
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.currentPassword}
      />
      <FormField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        error={fieldErrors.password}
      />
      <FormField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        error={fieldErrors.confirmPassword}
      />
      <Button type="submit" disabled={isPending} className="justify-self-start">
        {isPending ? "Saving..." : "Change password"}
      </Button>
    </form>
  );
}
