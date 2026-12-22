import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: ReactNode;
  // Narrower pages cap their children (`*:max-w-3xl`) so they stay left-aligned under the same edge
  className?: string;
}

// The one column every (app) page sits in, so page titles start at the same x on every page
export function PageContainer({ children, className }: PageContainerProps) {
  return <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-6", className)}>{children}</div>;
}
