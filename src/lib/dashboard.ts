import type { CollectionStats } from "@/lib/db/collections";
import type { ItemStats } from "@/lib/db/items";

// The four dashboard stat cards: item counts plus collection counts
export type DashboardStats = ItemStats & CollectionStats;
