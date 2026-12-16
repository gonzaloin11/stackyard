import Link from "next/link";
import { Star } from "lucide-react";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { buttonVariants } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border px-4">
      <div className="flex w-60 items-center gap-2">
        <SidebarTrigger />
        <span className="text-lg font-semibold tracking-tight">devstash</span>
      </div>

      <div className="mx-auto w-full max-w-md min-w-0">
        <SearchTrigger />
      </div>

      <div className="flex items-center gap-2">
        <Link
          href="/favorites"
          aria-label="Favorites"
          title="Favorites"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <Star aria-hidden />
        </Link>
        <NewCollectionDialog />
        <NewItemDialog />
      </div>
    </header>
  );
}
