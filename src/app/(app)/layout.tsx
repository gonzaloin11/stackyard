import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";

// Shared by /dashboard, /profile, /settings, /items/[type], /collections and /favorites, so the sidebar stays mounted (state and data) between them
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    // A neutral frame, not a sidebar skeleton: any sidebar width here could be the wrong one
    <Suspense fallback={<div className="h-14 border-b border-border" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
