"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { signInWithCredentials, type SignInState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { signInSchema } from "@/lib/validations/auth";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";

const INITIAL_STATE: SignInState = { success: false, data: null, error: null };

interface SignInFormProps {
  callbackUrl: string;
  // Error passed back by Auth.js in the URL (?error=...)
  initialError: string | null;
  // Success message from the URL, e.g. after verifying the email
  notice: string | null;
}

export function SignInForm({ callbackUrl, initialError, notice }: SignInFormProps) {
  const [state, formAction, isPending] = useActionState(signInWithCredentials, INITIAL_STATE);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Checked here first so obvious mistakes don't cost a round trip; the server checks again.
  // Dispatching by hand also stops React resetting the form, so a failed attempt keeps the email.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = signInSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error));
      return;
    }
    setFieldErrors({});
    startTransition(() => formAction(formData));
  }

  const error = state.error ?? initialError;
  const unverifiedEmail = state.data?.unverifiedEmail;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="grid gap-4">
      {error && <FormAlert message={error} />}
      {unverifiedEmail && (
        <Link
          href={`/verify-email?${new URLSearchParams({ email: unverifiedEmail })}`}
          className="text-sm font-medium underline-offset-4 hover:underline"
        >
          Send a new verification link
        </Link>
      )}
      {!error && notice && <FormAlert tone="success" message={notice} />}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        error={fieldErrors.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.password}
      />
      <Link
        href="/forgot-password"
        className="justify-self-end text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Forgot password?
      </Link>
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
