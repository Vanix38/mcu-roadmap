import type { McuItem } from "./mcu";

export function canCheckItem(item: McuItem, checked: Set<string>) {
  return item.dependsOn.every((dependencyId) => checked.has(dependencyId));
}

function isAvailable(item: McuItem, checked: Set<string>) {
  return !checked.has(item.id) && canCheckItem(item, checked);
}

/** True si tous les titres non optionnels de la liste sont cochés. */
export function allRequiredDone(
  items: readonly McuItem[],
  checked: Set<string>,
) {
  return items.every((item) => item.optional || checked.has(item.id));
}

/**
 * Prérequis obligatoires (directs ou transitifs) de `id` pas encore vus,
 * triés par `order` — ce qu'il faut cocher pour « débloquer » `id`.
 */
export function getMissingRequired(
  items: readonly McuItem[],
  id: string,
  checked: Set<string>,
): McuItem[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return [...getAncestorIds(items, id)]
    .filter((ancestorId) => !checked.has(ancestorId))
    .map((ancestorId) => byId.get(ancestorId))
    .filter((item): item is McuItem => Boolean(item))
    .sort((a, b) => a.order - b.order);
}

/**
 * « À voir en priorité » : titres non vus qui sont des prérequis d'un titre
 * déjà coché (coché en sautant ses requis). Déduit de `checked`, rien à stocker.
 */
export function getUrgentIds(
  items: readonly McuItem[],
  checked: Set<string>,
): Set<string> {
  const byId = new Map(items.map((item) => [item.id, item]));
  const urgent = new Set<string>();
  const queue: string[] = [];
  for (const id of checked) {
    for (const depId of byId.get(id)?.dependsOn ?? []) {
      if (!checked.has(depId)) queue.push(depId);
    }
  }
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (urgent.has(id) || checked.has(id)) continue;
    urgent.add(id);
    queue.push(...(byId.get(id)?.dependsOn ?? []));
  }
  return urgent;
}

/**
 * Premier item non vu dont les prérequis sont tous cochés, trié par `order`.
 * Les titres « à voir en priorité » passent devant ; les contenus optionnels
 * ne sont proposés qu'une fois tout le nécessaire vu.
 */
export function getNextAvailable(
  items: readonly McuItem[],
  checked: Set<string>,
  urgent: Set<string> = getUrgentIds(items, checked),
): McuItem | null {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const nextUrgent = sorted.find(
    (item) => urgent.has(item.id) && isAvailable(item, checked),
  );
  if (nextUrgent) return nextUrgent;
  const nextRequired = sorted.find(
    (item) => !item.optional && isAvailable(item, checked),
  );
  if (nextRequired) return nextRequired;
  if (!allRequiredDone(items, checked)) return null;
  return sorted.find((item) => item.optional && isAvailable(item, checked)) ?? null;
}

export function getAncestorIds(items: readonly McuItem[], id: string) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ancestors = new Set<string>();
  const queue = [id];

  while (queue.length > 0) {
    const current = queue.pop();
    if (!current) continue;
    const item = byId.get(current);
    if (!item) continue;

    for (const dependencyId of item.dependsOn) {
      if (!ancestors.has(dependencyId)) {
        ancestors.add(dependencyId);
        queue.push(dependencyId);
      }
    }
  }

  ancestors.delete(id);
  return ancestors;
}

export function getDescendantIds(items: readonly McuItem[], id: string) {
  const descendants = new Set<string>();
  const queue = [id];

  while (queue.length > 0) {
    const current = queue.pop();
    if (!current) continue;

    for (const item of items) {
      if (item.dependsOn.includes(current) && !descendants.has(item.id)) {
        descendants.add(item.id);
        queue.push(item.id);
      }
    }
  }

  return descendants;
}

export function getHighlightIds(
  items: readonly McuItem[],
  hoveredId: string | null,
) {
  if (!hoveredId) return null;

  // Tous les requis + ce que le titre débloque directement (toute la descendance
  // allumait la moitié du graphe pour un film de 2018)
  const related = new Set<string>([hoveredId]);
  for (const id of getAncestorIds(items, hoveredId)) related.add(id);
  for (const item of items) {
    if (item.dependsOn.includes(hoveredId)) related.add(item.id);
  }

  return related;
}

export function computeProgress(items: readonly McuItem[], checked: Set<string>) {
  const total = items.length;
  const done = items.reduce((acc, item) => acc + (checked.has(item.id) ? 1 : 0), 0);
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, pct };
}
