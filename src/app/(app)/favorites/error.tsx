"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface FavoritesErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the favorites page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function FavoritesError({ error, retry }: FavoritesErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-4xl" />;
}
