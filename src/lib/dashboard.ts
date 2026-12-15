import type { CollectionStats } from "@/lib/db/collections";
import type { ItemStats } from "@/types/items";

// The four dashboard stat cards: item counts plus collection counts
export type DashboardStats = ItemStats & CollectionStats;
