"use client";

import { useActionState } from "react";
import { requestPasswordReset, type ForgotPasswordState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { IDLE_ACTION_STATE } from "@/lib/action-state";

const INITIAL_STATE: ForgotPasswordState = IDLE_ACTION_STATE;

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(requestPasswordReset, INITIAL_STATE);

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {state.error && <FormAlert message={state.error} />}
      {state.success && (
        <FormAlert
          tone="success"
          message="If an account uses that email, a reset link is on its way. Check your inbox. The link expires in 1 hour."
        />
      )}
      <FormField name="email" label="Email" type="email" autoComplete="email" required />
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? "Sending..." : "Send reset link"}
      </Button>
    </form>
  );
}
