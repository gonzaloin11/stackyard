"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface CollectionErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the collection page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function CollectionError({ error, retry }: CollectionErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-6xl" />;
}
