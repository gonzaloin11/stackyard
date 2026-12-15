import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { CollectionOptionsProvider } from "@/components/collections/CollectionOptionsProvider";
import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { loadCollectionOptions } from "@/lib/collection-options";

// Written by SidebarProvider on every toggle (src/components/ui/sidebar.tsx)
const SIDEBAR_COOKIE = "sidebar_state";

interface AppShellProps {
  children: ReactNode;
}

// Reads the saved sidebar state, so it renders at request time inside the layout's <Suspense>.
// The server renders the saved width, so a reload never flashes the other one.
export async function AppShell({ children }: AppShellProps) {
  const cookieStore = await cookies();
  // Expanded unless the user collapsed it, the same default as SidebarProvider's
  const defaultOpen = cookieStore.get(SIDEBAR_COOKIE)?.value !== "false";

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={defaultOpen} className="h-dvh min-h-0 flex-col">
        {/* Not awaited: only the forms' picker waits for it, inside its own <Suspense> */}
        <CollectionOptionsProvider options={loadCollectionOptions()}>
          <TopBar />
          <div className="flex min-h-0 flex-1">
            <AppSidebar />
            <main className="min-w-0 flex-1 overflow-y-auto p-6">
              <ItemDrawerProvider>{children}</ItemDrawerProvider>
            </main>
          </div>
        </CollectionOptionsProvider>
      </SidebarProvider>
    </TooltipProvider>
  );
}
