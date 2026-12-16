"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface SettingsErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the settings page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function SettingsError({ error, retry }: SettingsErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-3xl" />;
}
