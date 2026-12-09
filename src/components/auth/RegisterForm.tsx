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

interface RegisterResponse {
  success: boolean;
  error: string | null;
}

async function postRegistration(input: RegisterInput): Promise<string | null> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => null)) as RegisterResponse | null;
  if (response.ok && body?.success) return null;
  return body?.error ?? REGISTER_FAILED;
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
      const registerError = await postRegistration(result.data);
      if (!registerError) {
        router.push("/sign-in?registered=1");
        return;
      }
      setError(registerError);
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
