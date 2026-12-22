import type { McuItem } from "./mcu";
import { canCheckItem } from "./dependency-graph";

export type FilterType = "All" | "movie" | "series" | "special";
export type FilterStatus = "all" | "available" | "done" | "locked";

export interface RoadmapFilters {
  type: FilterType;
  status: FilterStatus;
  phases: ReadonlySet<string>;
  /** Note critiques RT minimale (0 = désactivé) ; titres sans note conservés */
  minCritics: number;
  /** Masque les titres optionnels notés < 60 % par la critique */
  hideWeakOptional: boolean;
}

export const WEAK_RATING = 60;

export const DEFAULT_FILTERS: RoadmapFilters = {
  type: "All",
  status: "all",
  phases: new Set(),
  minCritics: 0,
  hideWeakOptional: false,
};

export function applyFilters(
  items: readonly McuItem[],
  filters: RoadmapFilters,
  checked: Set<string>,
): McuItem[] {
  return items.filter((item) => {
    if (filters.type !== "All" && item.type !== filters.type) return false;

    if (filters.phases.size > 0 && !filters.phases.has(item.phase)) return false;

    const critics = item.rtCritics ?? null;
    if (filters.minCritics > 0 && critics !== null && critics < filters.minCritics) return false;
    if (filters.hideWeakOptional && item.optional && critics !== null && critics < WEAK_RATING) {
      return false;
    }

    if (filters.status !== "all") {
      const isDone = checked.has(item.id);
      const isAvailable = !isDone && canCheckItem(item, checked);
      const isLocked = !isDone && !isAvailable;

      if (filters.status === "done" && !isDone) return false;
      if (filters.status === "available" && !isAvailable) return false;
      if (filters.status === "locked" && !isLocked) return false;
    }

    return true;
  });
}

export function countActiveFilters(filters: RoadmapFilters): number {
  let count = 0;
  if (filters.type !== "All") count += 1;
  if (filters.status !== "all") count += 1;
  if (filters.phases.size > 0) count += 1;
  if (filters.minCritics > 0) count += 1;
  if (filters.hideWeakOptional) count += 1;
  return count;
}

export function resetFilters(): RoadmapFilters {
  return { ...DEFAULT_FILTERS, phases: new Set() };
}
