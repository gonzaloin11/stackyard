"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface CollectionsErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the collections page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function CollectionsError({ error, retry }: CollectionsErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-6xl" />;
}
