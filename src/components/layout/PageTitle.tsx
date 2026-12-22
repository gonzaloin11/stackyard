import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageTitleProps {
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

// The h1 of every (app) page
export function PageTitle({ children, icon, className }: PageTitleProps) {
  return (
    <h1 className={cn("flex items-center gap-2 text-2xl font-semibold", className)}>
      {icon}
      {children}
    </h1>
  );
}
