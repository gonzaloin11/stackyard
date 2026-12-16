import type { ReactNode } from "react";

interface EyebrowProps {
  children: ReactNode;
}

// The small "// comment" line above a homepage heading
export function Eyebrow({ children }: EyebrowProps) {
  return (
    <p className="mb-4 font-mono text-xs font-medium tracking-wide text-muted-foreground lowercase before:text-muted-foreground/60 before:content-['//_']">
      {children}
    </p>
  );
}
