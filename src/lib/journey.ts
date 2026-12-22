import type { McuItem } from "./mcu";
import {
  allRequiredDone,
  canCheckItem,
  getNextAvailable,
} from "./dependency-graph";

export interface JourneySoonEntry {
  item: McuItem;
  missing: McuItem[];
}

export interface Journey {
  next: McuItem | null;
  available: McuItem[];
  soon: JourneySoonEntry[];
  done: McuItem[];
  unlocksById: Map<string, McuItem[]>;
}

function byOrder(a: McuItem, b: McuItem) {
  return a.order - b.order;
}

export function buildJourney(
  items: readonly McuItem[],
  checked: Set<string>,
  urgent: Set<string> = new Set(),
): Journey {
  const byId = new Map(items.map((item) => [item.id, item]));
  const unlocksById = new Map<string, McuItem[]>();
  const requiredComplete = allRequiredDone(items, checked);

  for (const item of items) {
    for (const depId of item.dependsOn) {
      const list = unlocksById.get(depId);
      if (list) list.push(item);
      else unlocksById.set(depId, [item]);
    }
  }

  for (const list of unlocksById.values()) list.sort(byOrder);

  const done: McuItem[] = [];
  const availableAll: McuItem[] = [];
  const soon: JourneySoonEntry[] = [];

  for (const item of [...items].sort(byOrder)) {
    if (checked.has(item.id)) {
      done.push(item);
      continue;
    }

    // Les optionnels restent hors du parcours principal tant que le nécessaire
    // n'est pas entièrement vu (ils peuvent toujours être cochés via liste/graphe).
    if (item.optional && !requiredComplete && !urgent.has(item.id)) continue;

    if (canCheckItem(item, checked)) {
      availableAll.push(item);
      continue;
    }

    const missing = item.dependsOn
      .filter((id) => !checked.has(id))
      .map((id) => byId.get(id))
      .filter((dep): dep is McuItem => Boolean(dep));

    if (missing.length === 1) {
      soon.push({ item, missing });
    }
  }

  const next = getNextAvailable(items, checked, urgent);
  // Les titres « à voir en priorité » remontent en tête (tri stable : `order` conservé)
  const available = (next
    ? availableAll.filter((item) => item.id !== next.id)
    : availableAll
  ).sort((a, b) => Number(urgent.has(b.id)) - Number(urgent.has(a.id)));

  return { next, available, soon, done, unlocksById };
}

/**
 * Mode soirée : remplit le temps dispo avec les titres proposés, dans l'ordre du parcours
 * (on saute ceux qui ne rentrent pas ; les titres sans durée connue sont ignorés).
 */
export function planEvening(candidates: readonly McuItem[], budgetMin: number): McuItem[] {
  const picks: McuItem[] = [];
  let used = 0;
  for (const item of candidates) {
    const rt = item.runtimeMin;
    if (!rt || used + rt > budgetMin) continue;
    picks.push(item);
    used += rt;
  }
  return picks;
}
