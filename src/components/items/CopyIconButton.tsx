"use client";

import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COPY_LABELS, useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

interface CopyIconButtonProps {
  text: string;
  // The button's accessible name until it reports "Copied" or "Copy failed"
  idleLabel: string;
  title?: string;
  className?: string;
  disabled?: boolean;
}

// An icon-only copy button: a check icon and "Copied" or "Copy failed" for 2 s, announced
// through a status region
export function CopyIconButton({ text, idleLabel, title, className, disabled }: CopyIconButtonProps) {
  const { status, copy } = useCopyToClipboard();

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => void copy(text)}
        disabled={disabled}
        aria-label={status === "idle" ? idleLabel : COPY_LABELS[status]}
        title={title}
        className={className}
      >
        {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
      <span role="status" className="sr-only">
        {status === "idle" ? "" : COPY_LABELS[status]}
      </span>
    </>
  );
}
