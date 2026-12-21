"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface UpgradeErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the upgrade page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function UpgradeError({ error, retry }: UpgradeErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-5xl" />;
}
