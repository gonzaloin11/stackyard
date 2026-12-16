"use client";

import { ChevronDown, FilePlus, FolderPlus, Plus } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NewDialog = "item" | "collection";

// The top bar's one "New" button: a menu that opens the New item or New collection dialog.
// Icon-only below lg, where the label would squeeze the search box.
export function NewMenu() {
  const [openDialog, setOpenDialog] = useState<NewDialog | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // The top bar outlives page changes, so a route change (browser Back, a link) closes the dialog.
  // Adjusted during render, as in ItemDrawerProvider, so it never paints on the new page.
  const pathname = usePathname();
  const [dialogPathname, setDialogPathname] = useState(pathname);
  if (pathname !== dialogPathname) {
    setDialogPathname(pathname);
    setOpenDialog(null);
  }

  // Each dialog closes only itself: a save that finishes after a route change already closed it
  // must not close the other dialog, opened since
  function closeDialog(dialog: NewDialog) {
    setOpenDialog((current) => (current === dialog ? null : current));
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={triggerRef}
          render={<Button aria-label="New" className="size-10 sm:size-8 lg:w-auto lg:px-2.5" />}
        >
          <Plus data-icon="inline-start" />
          <span className="hidden lg:inline">New</span>
          <ChevronDown aria-hidden data-icon="inline-end" className="hidden lg:block" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setOpenDialog("item")}>
            <FilePlus />
            New item
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDialog("collection")}>
            <FolderPlus />
            New collection
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <NewItemDialog
        open={openDialog === "item"}
        onOpenChange={(open) => !open && closeDialog("item")}
        finalFocus={triggerRef}
      />
      <NewCollectionDialog
        open={openDialog === "collection"}
        onOpenChange={(open) => !open && closeDialog("collection")}
        finalFocus={triggerRef}
      />
    </>
  );
}
