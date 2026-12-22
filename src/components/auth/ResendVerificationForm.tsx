"use client";

import { useActionState } from "react";
import { resendVerificationEmail, type ResendVerificationState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { IDLE_ACTION_STATE } from "@/lib/action-state";

const INITIAL_STATE: ResendVerificationState = IDLE_ACTION_STATE;

interface ResendVerificationFormProps {
  defaultEmail: string;
}

export function ResendVerificationForm({ defaultEmail }: ResendVerificationFormProps) {
  const [state, formAction, isPending] = useActionState(resendVerificationEmail, INITIAL_STATE);

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {state.error && <FormAlert message={state.error} />}
      {state.success && (
        <FormAlert
          tone="success"
          message="If that account still needs verifying, a new link is on its way. Check your inbox."
        />
      )}
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={defaultEmail}
      />
      <Button type="submit" variant="outline" disabled={isPending} className="w-full">
        {isPending ? "Sending..." : "Send a new link"}
      </Button>
    </form>
  );
}
