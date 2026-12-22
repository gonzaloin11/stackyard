"use client";

import Link from "next/link";
import { startTransition, useActionState, type FormEvent } from "react";
import { resetPassword, type ResetPasswordState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { useFormValidation } from "@/hooks/use-form-validation";
import { IDLE_ACTION_STATE } from "@/lib/action-state";
import { resetPasswordSchema } from "@/lib/validations/auth";

const INITIAL_STATE: ResetPasswordState = IDLE_ACTION_STATE;

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, isPending] = useActionState(resetPassword, INITIAL_STATE);
  const { fieldErrors, validate } = useFormValidation(resetPasswordSchema);

  // Checked here first so obvious mistakes don't cost a round trip; the server checks again
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!validate(form)) return;
    const formData = new FormData(form);
    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="grid gap-4">
      {state.error && <FormAlert message={state.error} />}
      {state.data?.needsNewLink && (
        <Link href="/forgot-password" className="text-sm font-medium underline-offset-4 hover:underline">
          Request a new reset link
        </Link>
      )}
      <input type="hidden" name="token" value={token} />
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
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? "Saving..." : "Set new password"}
      </Button>
    </form>
  );
}
