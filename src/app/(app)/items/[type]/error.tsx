"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface ItemsErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the items page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function ItemsError({ error, retry }: ItemsErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-6xl" />;
}
