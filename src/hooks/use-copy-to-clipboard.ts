"use client";

import { useEffect, useRef, useState } from "react";

const COPIED_RESET_MS = 2000;

export type CopyStatus = "idle" | "copied" | "failed";

export const COPY_LABELS: Record<CopyStatus, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Copy failed",
};

// Copies text and reports "copied" or "failed" for 2 s, then goes back to "idle"
export function useCopyToClipboard() {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
  }, []);

  async function copy(text: string) {
    let next: CopyStatus;
    try {
      await navigator.clipboard.writeText(text);
      next = "copied";
    } catch {
      // Clipboard access denied (permissions or an insecure context): say so on the button
      next = "failed";
    }
    setStatus(next);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => setStatus("idle"), COPIED_RESET_MS);
  }

  return { status, copy };
}
