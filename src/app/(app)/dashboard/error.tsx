"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

interface DashboardErrorProps {
  error: unknown;
  retry: () => void;
}

// Wraps the dashboard page only; the sidebar and top bar in (app)/layout.tsx stay rendered
export default function DashboardError({ error, retry }: DashboardErrorProps) {
  return <ErrorFallback error={error} retry={retry} className="mx-auto max-w-6xl" />;
}
