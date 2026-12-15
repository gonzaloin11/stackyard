"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { CollectionOption } from "@/types/collections";

// The user's collections for the item forms' picker, or null when they couldn't be loaded
export type CollectionOptionsPromise = Promise<CollectionOption[] | null>;

const CollectionOptionsContext = createContext<CollectionOptionsPromise | null>(null);

// The promise, for reading with use() inside <Suspense>
export function useCollectionOptions(): CollectionOptionsPromise {
  const promise = useContext(CollectionOptionsContext);
  if (!promise) throw new Error("useCollectionOptions must be used inside CollectionOptionsProvider");
  return promise;
}

interface CollectionOptionsProviderProps {
  // Started by AppShell without awaiting, so nothing waits on the query until a form reads it
  options: CollectionOptionsPromise;
  children: ReactNode;
}

// Shares one streamed collections query with New item and the drawer's edit form. AppShell starts
// a fresh promise on every render, so router.refresh() after a save brings new item counts.
export function CollectionOptionsProvider({ options, children }: CollectionOptionsProviderProps) {
  return <CollectionOptionsContext value={options}>{children}</CollectionOptionsContext>;
}
