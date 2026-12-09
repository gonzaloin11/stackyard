"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";

const REQUEST_TIMEOUT_MS = 15_000;
const REGISTER_FAILED = "Registration failed. Try again.";
const SIGN_IN_AFTER_REGISTER = "/sign-in?registered=1";

interface RegisterResponse {
  success: boolean;
  data: { email: string; verificationRequired: boolean; emailSent: boolean } | null;
  error: string | null;
}

type RegisterResult = { ok: true; nextPath: string } | { ok: false; error: string };

async function postRegistration(input: RegisterInput): Promise<RegisterResult> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => null)) as RegisterResponse | null;
  if (response.ok && body?.success && body.data) {
    const { email, verificationRequired, emailSent } = body.data;
    return { ok: true, nextPath: verificationRequired ? verifyEmailPath(email, emailSent) : SIGN_IN_AFTER_REGISTER };
  }
  return { ok: false, error: body?.error ?? REGISTER_FAILED };
}

function verifyEmailPath(email: string, emailSent: boolean): string {
  const params = new URLSearchParams({ email });
  if (!emailSent) params.set("error", "send_failed");
  return `/verify-email?${params}`;
}

export function RegisterForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = registerSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!result.success) {
      setFieldErrors(firstFieldErrors(result.error));
      return;
    }

    setFieldErrors({});
    setError(null);
    setIsPending(true);
    try {
      const registration = await postRegistration(result.data);
      if (registration.ok) {
        router.push(registration.nextPath);
        return;
      }
      setError(registration.error);
    } catch {
      setError(REGISTER_FAILED);
    }
    setIsPending(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {error && <FormAlert message={error} />}
      <FormField name="name" label="Name" autoComplete="name" required error={fieldErrors.name} />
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
        autoComplete="new-password"
        required
        error={fieldErrors.password}
      />
      <FormField
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        required
        error={fieldErrors.confirmPassword}
      />
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
