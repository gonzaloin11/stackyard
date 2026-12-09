"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorFallbackProps {
  error: unknown;
  retry: () => void;
  className?: string;
}

function getDigest(error: unknown): string | undefined {
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return error.digest;
  }
  return undefined;
}

export function ErrorFallback({ error, retry, className }: ErrorFallbackProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Server error messages are masked in production; the digest matches the server log
  const digest = getDigest(error);

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-8 text-center",
        className,
      )}
    >
      <TriangleAlert className="size-6 text-destructive" aria-hidden />
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-medium">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">
          We couldn&apos;t load this content. Try again in a moment.
        </p>
        {digest && <p className="font-mono text-xs text-muted-foreground">Error ID: {digest}</p>}
      </div>
      <Button variant="outline" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
