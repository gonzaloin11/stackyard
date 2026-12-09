"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface RootErrorProps {
  error: unknown;
  retry: () => void;
}

// Catches errors in segment layouts (e.g. the dashboard sidebar), which their own error.tsx does not wrap
export default function RootError({ error, retry }: RootErrorProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <ErrorFallback error={error} retry={retry} className="w-full max-w-md" />
    </main>
  );
}
