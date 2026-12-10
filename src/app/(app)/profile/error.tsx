"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface ProfileErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the profile page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function ProfileError({ error, retry }: ProfileErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-3xl" />;
}
