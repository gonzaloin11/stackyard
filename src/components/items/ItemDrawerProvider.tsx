"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ItemDrawer } from "@/components/items/ItemDrawer";
import { Sheet } from "@/components/ui/sheet";
import { fetchItemDetail, type ItemDetailState } from "@/lib/fetch-item-detail";
import type { ItemDetail, ItemFlags, ItemSummary } from "@/types/items";

interface ItemDrawerContextValue {
  // false when the user kept unsaved edits in the open drawer, so nothing opened
  openItem: (item: ItemSummary) => boolean;
  // true when there are no unsaved edits or the user agreed to drop them, before leaving the page
  confirmDiscardEdits: () => boolean;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

export function useItemDrawer(): ItemDrawerContextValue {
  const context = useContext(ItemDrawerContext);
  if (!context) throw new Error("useItemDrawer must be used inside ItemDrawerProvider");
  return context;
}

interface ItemDrawerProviderProps {
  children: ReactNode;
}

// Owns the one item drawer for the app's pages, which are server components. Opening an item
// shows its card data at once and fetches the rest; closing or opening another item aborts
// the request in flight.
export function ItemDrawerProvider({ children }: ItemDrawerProviderProps) {
  // Kept after closing, so the drawer still has content while it slides out
  const [summary, setSummary] = useState<ItemSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [detail, setDetail] = useState<ItemDetailState>({ status: "loading" });
  // New on every open, so the drawer remounts and starts in view mode with no leftover edits
  const [openCount, setOpenCount] = useState(0);
  // The edit form has changes not yet saved: closing asks before discarding them
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  // The item on screen, so a save that answers after another item opened is not shown
  const openItemIdRef = useRef<string | null>(null);

  // The provider outlives page changes, so a route change (browser Back, a link) closes the drawer.
  // Adjusted during render rather than in an effect, so the old drawer never paints on the new page.
  const pathname = usePathname();
  const [drawerPathname, setDrawerPathname] = useState(pathname);
  if (pathname !== drawerPathname) {
    setDrawerPathname(pathname);
    setIsOpen(false);
    setHasUnsavedEdits(false);
  }

  useEffect(() => () => requestRef.current?.abort(), []);

  // The command palette can open an item or leave the page over a drawer with unsaved edits
  const confirmDiscardEdits = useCallback(
    () => !hasUnsavedEdits || window.confirm("Discard your unsaved changes?"),
    [hasUnsavedEdits]
  );

  const openItem = useCallback((item: ItemSummary) => {
    if (!confirmDiscardEdits()) return false;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    openItemIdRef.current = item.id;

    setSummary(item);
    setIsOpen(true);
    setOpenCount((count) => count + 1);
    setHasUnsavedEdits(false);
    setDetail({ status: "loading" });

    void fetchItemDetail(item.id, controller.signal).then((state) => {
      if (state && !controller.signal.aborted) setDetail(state);
    });
    return true;
  }, [confirmDiscardEdits]);

  function handleOpenChange(open: boolean) {
    if (open) return;
    // Esc, the close button or a click outside would otherwise drop the edits silently
    if (!confirmDiscardEdits()) return;
    requestRef.current?.abort();
    openItemIdRef.current = null;
    setHasUnsavedEdits(false);
    setIsOpen(false);
  }

  // A save returns the updated item, so the drawer shows it without fetching again. A save
  // that finishes after the drawer closed or moved to another item changes nothing on screen.
  function handleSaved(item: ItemDetail) {
    if (openItemIdRef.current !== item.id) return;
    setHasUnsavedEdits(false);
    setSummary(item);
    setDetail({ status: "loaded", item });
  }

  // A star or pin saved from the drawer. Merged into the latest item rather than a copy taken at
  // click time, so a favorite and a pin saved close together don't undo each other.
  function handleFlagsSaved(id: string, flags: Partial<ItemFlags>) {
    if (openItemIdRef.current !== id) return;
    setSummary((current) => current && { ...current, ...flags });
    setDetail((current) => (current.status === "loaded" ? { status: "loaded", item: { ...current.item, ...flags } } : current));
  }

  // The item is gone, so the drawer closes without asking. A delete that finishes after the
  // drawer closed or moved to another item leaves it alone.
  function handleDeleted(id: string) {
    if (openItemIdRef.current !== id) return;
    requestRef.current?.abort();
    openItemIdRef.current = null;
    setHasUnsavedEdits(false);
    setIsOpen(false);
  }

  const value = useMemo(() => ({ openItem, confirmDiscardEdits }), [openItem, confirmDiscardEdits]);

  return (
    <ItemDrawerContext value={value}>
      {children}
      <Sheet open={isOpen} onOpenChange={handleOpenChange}>
        {summary && (
          <ItemDrawer
            key={openCount}
            summary={summary}
            detail={detail}
            onRetry={() => openItem(summary)}
            onSaved={handleSaved}
            onFlagsSaved={handleFlagsSaved}
            onDeleted={handleDeleted}
            onDirtyChange={setHasUnsavedEdits}
          />
        )}
      </Sheet>
    </ItemDrawerContext>
  );
}
