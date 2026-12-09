"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { resetPassword, type ResetPasswordState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";

const INITIAL_STATE: ResetPasswordState = { success: false, data: null, error: null };

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, isPending] = useActionState(resetPassword, INITIAL_STATE);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Checked here first so obvious mistakes don't cost a round trip; the server checks again
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = resetPasswordSchema.safeParse({
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error));
      return;
    }
    setFieldErrors({});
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
