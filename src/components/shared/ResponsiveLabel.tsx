import type { ReactNode } from "react";

// A button's label that hides below sm, where only the icon fits; screen readers keep it
export function ResponsiveLabel({ children }: { children: ReactNode }) {
  return <span className="sr-only sm:not-sr-only">{children}</span>;
}
