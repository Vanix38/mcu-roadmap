"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_UNIVERSE,
  DEFAULT_VIEW_MODE,
  readUniverse,
  readViewMode,
  writeUniverse,
  writeViewMode,
} from "./storage";
import type { UniverseId } from "./universe";
import type { ViewMode } from "./view-mode";

// Valeurs choisies pendant la session : gardent la main même si localStorage est indisponible
let sessionViewMode: ViewMode | null = null;
let sessionUniverse: UniverseId | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setViewMode(mode: ViewMode) {
  sessionViewMode = mode;
  writeViewMode(mode);
  listeners.forEach((listener) => listener());
}

function setUniverse(universe: UniverseId) {
  sessionUniverse = universe;
  writeUniverse(universe);
  listeners.forEach((listener) => listener());
}

/** Préférences persistées ; le rendu serveur (export statique) utilise les valeurs par défaut */
export function usePersistedPrefs() {
  const viewMode = useSyncExternalStore(
    subscribe,
    () => sessionViewMode ?? readViewMode() ?? DEFAULT_VIEW_MODE,
    () => DEFAULT_VIEW_MODE,
  );
  const universe = useSyncExternalStore(
    subscribe,
    () => sessionUniverse ?? readUniverse() ?? DEFAULT_UNIVERSE,
    () => DEFAULT_UNIVERSE,
  );
  return { viewMode, setViewMode, universe, setUniverse };
}
