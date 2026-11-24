import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border px-4">
      <div className="flex w-60 items-center gap-2">
        <SidebarTrigger />
        <span className="text-lg font-semibold tracking-tight">devstash</span>
      </div>

      <div className="relative mx-auto w-full max-w-md">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search your stash"
          placeholder="Search your stash..."
          className="pr-12 pl-8"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-border px-1.5 font-mono text-xs text-muted-foreground">
          ⌘K
        </kbd>
      </div>

      <Button>
        <Plus data-icon="inline-start" />
        New item
      </Button>
    </header>
  );
}
