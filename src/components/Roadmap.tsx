"use client";

import { useCallback, useMemo, useState } from "react";
import { formatRuntime, getPhaseColor, isMilestone, type McuItem } from "@/lib/mcu";
import {
  canCheckItem,
  computeProgress,
  getDescendantIds,
  getMissingRequired,
  getUrgentIds,
} from "@/lib/dependency-graph";
import {
  applyFilters,
  countActiveFilters,
  DEFAULT_FILTERS,
  resetFilters,
  type RoadmapFilters,
} from "@/lib/filters";
import { useCheckedSession } from "@/lib/use-checked-session";
import { usePersistedPrefs } from "@/lib/use-persisted-prefs";
import type { ViewMode } from "@/lib/view-mode";
import {
  filterByUniverse,
  type UniverseId,
} from "@/lib/universe";
import { withBasePath } from "@/lib/media";
import { useIsMobile } from "@/lib/use-media-query";
import { BottomSheet } from "./BottomSheet";
import { Filters, type ListSort } from "./Filters";
import { ItemDetailSheet } from "./ItemDetailSheet";
import { ConfirmSheet } from "./ConfirmSheet";
import { LockedCheckSheet } from "./LockedCheckSheet";
import { UndoToast } from "./UndoToast";
import { Legend } from "./Legend";
import { MobileActionBar } from "./MobileActionBar";
import { RoadmapJourney } from "./RoadmapJourney";
import { RoadmapList } from "./RoadmapList";
import { RoadmapBands } from "./RoadmapBands";
import { RoadmapTree } from "./RoadmapTree";
import { StackDetailSheet } from "./StackDetailSheet";
import { UniverseSwitcher } from "./UniverseSwitcher";
import { ViewSwitcher } from "./ViewSwitcher";
import type { CollapsedChain } from "@/lib/chains";

type Props = { items: McuItem[] };
type SheetKind = "search" | "filters" | "legend" | null;

export function Roadmap({ items }: Props) {
  const isMobile = useIsMobile();
  const [filters, setFilters] = useState<RoadmapFilters>(DEFAULT_FILTERS);
  const [query, setQuery] = useState("");
  const [listSort, setListSort] = useState<ListSort>("order");
  /** Mobile, vue Graphe : frise par bande (défaut) ou graphe complet */
  const [mobileGraph, setMobileGraph] = useState<"bands" | "graph">("bands");
  const { viewMode, setViewMode, universe, setUniverse } = usePersistedPrefs();
  const { checked, loadedAt, toggle, checkIds, restore, resetAll } = useCheckedSession(items);
  /** Dernière action groupée, annulable via le toast */
  const [undo, setUndo] = useState<{ message: string; previous: Set<string> } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const dismissUndo = useCallback(() => setUndo(null), []);
  const [lockedItem, setLockedItem] = useState<McuItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedChain, setSelectedChain] = useState<CollapsedChain | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [openSheet, setOpenSheet] = useState<SheetKind>(null);
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  /** Panneau dépliable sous la recherche (bureau) */
  const [headerPanel, setHeaderPanel] = useState<"filters" | "legend" | null>(null);

  const universeItems = useMemo(
    () => filterByUniverse(items, universe),
    [items, universe],
  );

  const filtered = useMemo(() => {
    const base = applyFilters(items, filters, checked);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((it) => it.title.toLowerCase().includes(q));
  }, [items, filters, checked, query]);

  /** Vue Liste : tri par note à l'intérieur de chaque phase (ordre des phases conservé) */
  const sortedList = useMemo(() => {
    if (listSort === "order") return filtered;
    const phaseRank = new Map<string, number>();
    for (const it of filtered) if (!phaseRank.has(it.phase)) phaseRank.set(it.phase, phaseRank.size);
    const score = (it: McuItem) =>
      (listSort === "critics" ? it.rtCritics : it.rtAudience) ?? -1;
    return [...filtered].sort(
      (a, b) => phaseRank.get(a.phase)! - phaseRank.get(b.phase)! || score(b) - score(a),
    );
  }, [filtered, listSort]);

  const filteredGraph = useMemo(() => {
    const ids = new Set(universeItems.map((item) => item.id));
    return filtered.filter((item) => ids.has(item.id));
  }, [filtered, universeItems]);

  const filteredForJourney = useMemo(() => {
    const base = applyFilters(
      items,
      { ...filters, status: "all" },
      checked,
    );
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((it) => it.title.toLowerCase().includes(q));
  }, [items, filters, checked, query]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter((it) => it.title.toLowerCase().includes(q))
      .slice(0, 20);
  }, [items, query]);

  const urgentIds = useMemo(() => getUrgentIds(items, checked), [items, checked]);

  const lockedMissing = useMemo(
    () => (lockedItem ? getMissingRequired(items, lockedItem.id, checked) : []),
    [items, lockedItem, checked],
  );

  /** Cocher un titre verrouillé ouvre la modale de choix ; sinon bascule simple */
  const handleToggle = useCallback(
    (item: McuItem) => {
      if (!checked.has(item.id) && !canCheckItem(item, checked)) {
        setLockedItem(item);
        return;
      }
      // Toute nouvelle action invalide l'annulation précédente (elle écraserait ce cochage)
      setUndo(null);
      if (checked.has(item.id)) {
        const removed =
          1 + [...getDescendantIds(items, item.id)].filter((id) => checked.has(id)).length;
        if (removed > 1) {
          setUndo({ message: `${removed} titres retirés`, previous: checked });
        }
      }
      toggle(item);
    },
    [checked, items, toggle],
  );

  const progress = useMemo(() => computeProgress(items, checked), [items, checked]);

  /** Minutes vues / minutes totales (titres sans durée connue ignorés) */
  const watchTime = useMemo(() => {
    let seen = 0;
    let total = 0;
    for (const item of items) {
      if (!item.runtimeMin) continue;
      total += item.runtimeMin;
      if (checked.has(item.id)) seen += item.runtimeMin;
    }
    return { seen, total };
  }, [items, checked]);

  /** Prochain film pivot non vu et durée des requis qui manquent avant lui */
  const nextMilestone = useMemo(() => {
    const target = items
      .filter((it) => isMilestone(it.id) && !checked.has(it.id))
      .sort((a, b) => a.order - b.order)[0];
    if (!target) return null;
    const minutes = getMissingRequired(items, target.id, checked).reduce(
      (sum, it) => sum + (it.runtimeMin ?? 0),
      0,
    );
    return { title: target.title, minutes };
  }, [items, checked]);

  const phaseStats = useMemo(() => {
    const map = new Map<string, { done: number; total: number }>();
    const order: string[] = [];
    for (const item of items) {
      if (!map.has(item.phase)) {
        map.set(item.phase, { done: 0, total: 0 });
        order.push(item.phase);
      }
      const stat = map.get(item.phase)!;
      stat.total += 1;
      if (checked.has(item.id)) stat.done += 1;
    }
    return order.map((phase) => ({ phase, ...map.get(phase)! }));
  }, [items, checked]);

  const selectedItem = useMemo(
    () => (selectedId ? items.find((i) => i.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const filterCount = countActiveFilters(
    viewMode === "journey" ? { ...filters, status: "all" } : filters,
  );

  const handleViewMode = useCallback((mode: ViewMode) => {
    setViewMode(mode);
  }, [setViewMode]);

  const handleUniverse = useCallback((next: UniverseId) => {
    setUniverse(next);
  }, [setUniverse]);

  const handlePortalNavigate = useCallback(
    (nextUniverse: UniverseId, id: string) => {
      setUniverse(nextUniverse);
      setFocusId(id);
      setSelectedId(id);
    },
    [setUniverse],
  );

  const handleSwitchView = useCallback((mode: ViewMode, id: string) => {
    setViewMode(mode);
    setFocusId(id);
  }, [setViewMode]);

  const handleSelect = useCallback((item: McuItem) => {
    setSelectedChain(null);
    setSelectedId(item.id);
    setFocusId(item.id);
    setFocusNonce((n) => n + 1);
  }, []);

  const handleSelectChain = useCallback((chain: CollapsedChain) => {
    setSelectedId(null);
    setSelectedChain(chain);
  }, []);

  /** Phase cliquée : centre la vue courante sur son premier titre affiché */
  const handlePhaseJump = useCallback(
    (phase: string) => {
      const pool = viewMode === "graph" ? filteredGraph : filtered;
      let target = pool.find((it) => it.phase === phase);
      if (!target && viewMode === "graph") {
        // Phase hors de l'univers affiché : bascule sur « Tout »
        target = filtered.find((it) => it.phase === phase);
        if (target) setUniverse("all");
      }
      if (!target) return;
      setFocusId(target.id);
      setFocusNonce((n) => n + 1);
    },
    [viewMode, filteredGraph, filtered, setUniverse],
  );

  const handleSearchPick = useCallback((item: McuItem) => {
    setOpenSheet(null);
    setQuery("");
    setFocusId(item.id);
    setSelectedId(item.id);
  }, []);

  const statusLabel = (item: McuItem) => {
    if (checked.has(item.id)) return "Vu";
    if (urgentIds.has(item.id)) return "À voir en priorité";
    if (canCheckItem(item, checked)) return "À voir";
    return "Verrouillé";
  };

  return (
    <div
      className={[
        "relative z-[1] flex h-dvh flex-col overflow-hidden",
        isMobile ? "has-action-bar" : "",
      ].join(" ")}
    >
      <header
        className={[
          "app-header px-4 sm:px-6",
          headerCollapsed && !isMobile ? "app-header--collapsed" : "py-3",
        ].join(" ")}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2.5 text-xl font-bold tracking-tight sm:text-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath("/images/marvel-studios-logo.png")}
                alt="Marvel Studios"
                className="header-logo"
              />
              Roadmap
            </h1>
            {!headerCollapsed || isMobile ? (
              <p className="header-stats">
                <span>
                  {progress.done}/{progress.total} titres · {progress.pct}%
                </span>
                {watchTime.total > 0 ? (
                  <span title="Durée des titres cochés / reste à voir (titres à durée connue)">
                    {formatRuntime(watchTime.seen)} vues ·{" "}
                    {Math.round((watchTime.total - watchTime.seen) / 60)} h restantes
                  </span>
                ) : null}
                {nextMilestone && nextMilestone.minutes > 0 ? (
                  <span title="Durée des requis non vus avant ce film">
                    {formatRuntime(nextMilestone.minutes)} avant {nextMilestone.title}
                  </span>
                ) : null}
                {urgentIds.size > 0 ? (
                  <span className="header-stats-urgent">⚡ {urgentIds.size} en priorité</span>
                ) : null}
              </p>
            ) : (
              <p className="text-[0.65rem] text-[var(--muted)]">
                {progress.pct}% · {progress.done}/{progress.total}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!isMobile ? (
              <ViewSwitcher value={viewMode} onChange={handleViewMode} />
            ) : null}

            {!isMobile && viewMode === "graph" ? (
              <UniverseSwitcher value={universe} onChange={handleUniverse} />
            ) : null}

            {!isMobile && !headerCollapsed ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-9 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent-gold)]"
              >
                Tout décocher
              </button>
            ) : null}

            {!isMobile ? (
              <button
                type="button"
                className="header-collapse-btn"
                aria-expanded={!headerCollapsed}
                aria-controls="app-header-panel"
                aria-label={headerCollapsed ? "Déplier le panneau" : "Replier le panneau"}
                onClick={() => setHeaderCollapsed((v) => !v)}
              >
                <span aria-hidden="true">{headerCollapsed ? "▾" : "▴"}</span>
                <span className="header-collapse-label">
                  {headerCollapsed ? "Panneau" : "Replier"}
                </span>
              </button>
            ) : null}
          </div>
        </div>

        {!headerCollapsed || isMobile ? (
          <div id="app-header-panel">
            <div className="mt-3">
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress.pct}%` }}
                  role="progressbar"
                  aria-valuenow={progress.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </div>

            {isMobile ? (
              <div className="mt-3 flex flex-col gap-2">
                <ViewSwitcher value={viewMode} onChange={handleViewMode} />
                {viewMode === "graph" ? (
                  <>
                    <UniverseSwitcher value={universe} onChange={handleUniverse} />
                    <div className="segmented" role="group" aria-label="Affichage du graphe">
                      {(
                        [
                          ["bands", "Frise"],
                          ["graph", "Graphe complet"],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          className={[
                            "segmented-btn",
                            mobileGraph === mode ? "segmented-btn--active" : "",
                          ].join(" ")}
                          aria-pressed={mobileGraph === mode}
                          onClick={() => setMobileGraph(mode)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {!isMobile ? (
              <div className="mt-3 flex flex-col gap-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Aller à une phase">
                  {phaseStats.map(({ phase, done, total }) =>
                    viewMode === "journey" ? (
                      <span
                        key={phase}
                        className="phase-chip"
                        style={{ "--phase": getPhaseColor(phase) } as React.CSSProperties}
                      >
                        {phase.replace("Phase ", "P")}
                        <strong>
                          {done}/{total}
                        </strong>
                      </span>
                    ) : (
                      <button
                        key={phase}
                        type="button"
                        className="phase-chip phase-chip--btn"
                        style={{ "--phase": getPhaseColor(phase) } as React.CSSProperties}
                        onClick={() => handlePhaseJump(phase)}
                        title={`Aller à ${phase}`}
                      >
                        {phase.replace("Phase ", "P")}
                        <strong>
                          {done}/{total}
                        </strong>
                      </button>
                    ),
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher : Iron Man, Avengers..."
                    className="filter-input min-w-0 flex-1"
                    aria-label="Rechercher un titre"
                  />
                  <button
                    type="button"
                    className={[
                      "header-panel-btn",
                      headerPanel === "filters" ? "header-panel-btn--active" : "",
                    ].join(" ")}
                    aria-expanded={headerPanel === "filters"}
                    onClick={() => setHeaderPanel((p) => (p === "filters" ? null : "filters"))}
                  >
                    Filtres{filterCount > 0 ? ` (${filterCount})` : ""}
                  </button>
                  <button
                    type="button"
                    className={[
                      "header-panel-btn",
                      headerPanel === "legend" ? "header-panel-btn--active" : "",
                    ].join(" ")}
                    aria-expanded={headerPanel === "legend"}
                    aria-label="Légende"
                    title="Légende"
                    onClick={() => setHeaderPanel((p) => (p === "legend" ? null : "legend"))}
                  >
                    ?
                  </button>
                </div>

                {headerPanel === "filters" ? (
                  <>
                    <Filters
                      filters={filters}
                      onChange={setFilters}
                      phases={phaseStats}
                      compact
                      showSearch={false}
                      hideStatus={viewMode === "journey"}
                      sort={listSort}
                      onSort={viewMode === "list" ? setListSort : undefined}
                    />
                    {loadedAt ? (
                      <p className="text-[0.65rem] text-[var(--muted)]">
                        Session: {new Date(loadedAt).toLocaleString("fr-FR")}
                      </p>
                    ) : null}
                  </>
                ) : null}

                {headerPanel === "legend" ? <Legend /> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      {viewMode === "journey" ? (
        <RoadmapJourney
          items={filteredForJourney}
          allItems={items}
          checked={checked}
          focusId={focusId}
          onToggle={handleToggle}
          urgentIds={urgentIds}
          onSelect={handleSelect}
          onResetFilters={() => setFilters(resetFilters())}
        />
      ) : viewMode === "list" ? (
        <RoadmapList
          items={sortedList}
          allItems={items}
          checked={checked}
          focusId={focusId}
          focusNonce={focusNonce}
          onToggle={handleToggle}
          urgentIds={urgentIds}
          onSelect={handleSelect}
          onResetFilters={() => setFilters(resetFilters())}
        />
      ) : !isMobile ? (
        <div className="split-pane">
          <aside className="split-pane-list">
            <RoadmapList
              items={filteredGraph}
              allItems={universeItems}
              checked={checked}
              focusId={selectedId ?? focusId}
              focusNonce={focusNonce}
              onToggle={handleToggle}
          urgentIds={urgentIds}
              onSelect={handleSelect}
              onResetFilters={() => setFilters(resetFilters())}
            />
          </aside>
          <main className="split-pane-graph">
            <RoadmapTree
              allItems={universeItems}
              catalogItems={items}
              visibleItems={filteredGraph}
              checked={checked}
              focusId={focusId}
              focusNonce={focusNonce}
              selectedId={selectedId}
              isMobile={isMobile}
              compactLayout={universe !== "all"}
              universe={universe}
              onToggle={handleToggle}
          urgentIds={urgentIds}
              onSelect={handleSelect}
              onSelectChain={handleSelectChain}
              onPortalNavigate={handlePortalNavigate}
            />
          </main>
        </div>
      ) : mobileGraph === "bands" ? (
        <RoadmapBands
          items={filteredGraph}
          allItems={items}
          checked={checked}
          urgentIds={urgentIds}
          focusId={focusId}
          focusNonce={focusNonce}
          onToggle={handleToggle}
          onSelect={handleSelect}
        />
      ) : (
        <RoadmapTree
          allItems={universeItems}
          catalogItems={items}
          visibleItems={filteredGraph}
          checked={checked}
          focusId={focusId}
          focusNonce={focusNonce}
          selectedId={selectedId}
          isMobile={isMobile}
          compactLayout={universe !== "all"}
          universe={universe}
          onToggle={handleToggle}
          urgentIds={urgentIds}
          onSelect={handleSelect}
          onSelectChain={handleSelectChain}
          onPortalNavigate={handlePortalNavigate}
        />
      )}

      {isMobile ? (
        <MobileActionBar
          openSheet={openSheet}
          onOpenSheet={setOpenSheet}
          filterCount={filterCount}
        />
      ) : null}

      <StackDetailSheet
        chain={selectedChain}
        checked={checked}
        onClose={() => setSelectedChain(null)}
        onToggle={handleToggle}
          urgentIds={urgentIds}
        onSelectMember={(item) => {
          setSelectedChain(null);
          setSelectedId(item.id);
        }}
      />

      <BottomSheet
        open={openSheet === "search"}
        onClose={() => setOpenSheet(null)}
        title="Recherche"
        size="full"
      >
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--muted)]">Recherche</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Iron Man, Avengers..."
            className="filter-input"
            aria-label="Rechercher un film"
            autoFocus
          />
        </label>
        <div className="search-results" role="listbox" aria-label="Résultats">
          {searchResults.map((item) => (
            <button
              key={item.id}
              type="button"
              role="option"
              className="search-result"
              aria-selected={false}
              onClick={() => handleSearchPick(item)}
            >
              <span>{item.title}</span>
              <span className="search-result-meta">
                {item.releaseDate.slice(0, 4)} · {statusLabel(item)}
              </span>
            </button>
          ))}
          {query.trim() && searchResults.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Aucun résultat.</p>
          ) : null}
        </div>
      </BottomSheet>

      <BottomSheet
        open={openSheet === "filters"}
        onClose={() => setOpenSheet(null)}
        title="Filtres"
        size="full"
      >
        <Filters
          filters={filters}
          onChange={setFilters}
          phases={phaseStats}
          compact
          showSearch={false}
          hideStatus={viewMode === "journey"}
          sort={listSort}
          onSort={viewMode === "list" ? setListSort : undefined}
        />
        <div className="filter-actions">
          <button
            type="button"
            className="detail-btn"
            onClick={() => setFilters(resetFilters())}
          >
            Réinitialiser les filtres
          </button>
          <button type="button" className="detail-btn" onClick={() => setConfirmReset(true)}>
            Tout décocher
          </button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={openSheet === "legend"}
        onClose={() => setOpenSheet(null)}
        title="Légende"
        size="half"
      >
        <Legend />
      </BottomSheet>

      <LockedCheckSheet
        item={lockedItem}
        missing={lockedMissing}
        onClose={() => setLockedItem(null)}
        onCheckAll={() => {
          if (lockedItem) {
            setUndo({ message: `${lockedMissing.length + 1} titres cochés`, previous: checked });
            checkIds([...lockedMissing.map((m) => m.id), lockedItem.id]);
          }
          setLockedItem(null);
        }}
        onCheckOnly={() => {
          if (lockedItem) {
            setUndo({ message: `${lockedItem.title} coché`, previous: checked });
            checkIds([lockedItem.id]);
          }
          setLockedItem(null);
        }}
      />

      <ConfirmSheet
        open={confirmReset}
        title="Tout décocher"
        message={`Effacer toute ta progression (${checked.size} titres vus) ? Tu pourras annuler juste après.`}
        confirmLabel="Tout décocher"
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          setUndo({ message: "Progression effacée", previous: checked });
          resetAll();
          setConfirmReset(false);
        }}
      />

      <UndoToast
        message={undo?.message ?? null}
        onDismiss={dismissUndo}
        onUndo={() => {
          if (undo) restore(undo.previous);
          setUndo(null);
        }}
      />

      <ItemDetailSheet
        item={selectedItem}
        allItems={items}
        checked={checked}
        viewMode={viewMode}
        isMobile={isMobile}
        onClose={() => setSelectedId(null)}
        onToggle={handleToggle}
          urgentIds={urgentIds}
        onSelect={handleSelect}
        onSwitchView={handleSwitchView}
      />
    </div>
  );
}
