import { UpgradeLink } from "@/components/billing/UpgradeLink";
import { Logo } from "@/components/home/Logo";
import { NewMenu } from "@/components/layout/NewMenu";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { SidebarTrigger } from "@/components/ui/sidebar";

// Below sm: the sidebar toggle and name on the left, the search, Upgrade (Free users) and New
// buttons on the right.
// From sm the search box sits in the middle; from lg the name column lines up with the sidebar.
export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:gap-4 sm:px-4">
      <div className="flex items-center gap-2 lg:w-60">
        <SidebarTrigger className="size-10 sm:size-8" />
        <Logo href="/dashboard" />
      </div>

      <div className="ml-auto flex min-w-0 sm:mx-auto sm:w-full sm:max-w-md">
        <SearchTrigger />
      </div>

      <UpgradeLink />
      <NewMenu />
    </header>
  );
}
