"use client";

import { useMemo } from "react";
import type { McuItem } from "@/lib/mcu";
import { formatRuntime } from "@/lib/mcu";
import { canCheckItem, getDescendantIds } from "@/lib/dependency-graph";
import type { ViewMode } from "@/lib/view-mode";
import { BottomSheet } from "./BottomSheet";
import { McuPoster } from "./McuPoster";
import { UrgentBadge } from "./UrgentBadge";

type Props = {
  item: McuItem | null;
  allItems: McuItem[];
  checked: Set<string>;
  urgentIds: Set<string>;
  viewMode: ViewMode;
  isMobile: boolean;
  onClose: () => void;
  onToggle: (item: McuItem) => void;
  onSelect: (item: McuItem) => void;
  onSwitchView: (mode: ViewMode, focusId: string) => void;
};

export function ItemDetailSheet({
  item,
  allItems,
  checked,
  urgentIds,
  viewMode,
  isMobile,
  onClose,
  onToggle,
  onSelect,
  onSwitchView,
}: Props) {
  const byId = useMemo(
    () => new Map(allItems.map((i) => [i.id, i])),
    [allItems],
  );

  const unlocks = useMemo(() => {
    if (!item) return [];
    return allItems.filter((i) => i.dependsOn.includes(item.id));
  }, [allItems, item]);

  const unlocksOptional = useMemo(() => {
    if (!item) return [];
    return allItems.filter((i) => i.dependsOnOptional.includes(item.id));
  }, [allItems, item]);

  const descendantCount = useMemo(() => {
    if (!item || !checked.has(item.id)) return 0;
    return getDescendantIds(allItems, item.id).size;
  }, [allItems, item, checked]);

  if (!item) return null;

  const isChecked = checked.has(item.id);
  const locked = !isChecked && !canCheckItem(item, checked);
  const dateLabel = new Date(item.releaseDate + "T12:00:00").toLocaleDateString(
    "fr-FR",
    {
      year: "numeric",
      month: item.releasePrecision === "year" ? undefined : "long",
      day: item.releasePrecision === "day" ? "numeric" : undefined,
    },
  );

  let toggleLabel = "Marquer comme vu";
  if (isChecked) {
    toggleLabel =
      descendantCount > 0
        ? `Retirer (+${descendantCount} dépendants)`
        : "Retirer";
  }

  return (
    <BottomSheet
      open={Boolean(item)}
      onClose={onClose}
      title="Détail"
      size="half"
      className="detail-sheet"
    >
      <div className="detail-hero">
        <div className="detail-poster">
          <McuPoster item={item} priority quality="full" />
        </div>
        {/* Colonne limitée à la hauteur de l'affiche ; le synopsis défile au-delà */}
        <div className="detail-info detail-info--fit">
          <div className="detail-head">
            <div className="min-w-0">
              <h3 className="detail-title">{item.title}</h3>
              <p className="detail-meta">
                {dateLabel}
                {item.runtimeMin ? (
                  <>
                    <br />
                    {formatRuntime(item.runtimeMin)}
                  </>
                ) : null}
              </p>
            </div>
            {item.rtPath ? (
              <a
                className="detail-rt"
                href={`https://www.rottentomatoes.com/${item.rtPath}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Rotten Tomatoes : critiques ${item.rtCritics ?? "non noté"} %, public ${item.rtAudience ?? "non noté"} %`}
              >
                <span title="Tomatometer (critiques)">
                  <span aria-hidden="true">🍅</span> {item.rtCritics ?? "–"}%
                </span>
                <span title="Popcornmeter (public)">
                  <span aria-hidden="true">🍿</span> {item.rtAudience ?? "–"}%
                </span>
              </a>
            ) : null}
          </div>
          {item.synopsis ? <p className="detail-synopsis">{item.synopsis}</p> : null}
        </div>
      </div>

      {urgentIds.has(item.id) ? <UrgentBadge /> : null}

      {item.optional ? (
        <p className="detail-hint">Contenu optionnel — ne bloque aucun parcours.</p>
      ) : null}

      {item.dependsOn.length > 0 ? (
        <section className="detail-section">
          <h4 className="detail-section-title">Prérequis</h4>
          {item.dependsOn.map((id) => {
            const dep = byId.get(id);
            if (!dep) return null;
            const done = checked.has(id);
            return (
              <button
                key={id}
                type="button"
                className="detail-link"
                onClick={() => onSelect(dep)}
              >
                <span
                  className={["detail-dot", done ? "detail-dot--done" : ""].join(
                    " ",
                  )}
                  aria-hidden="true"
                />
                {dep.title}
              </button>
            );
          })}
        </section>
      ) : null}

      {item.dependsOnOptional.length > 0 ? (
        <section className="detail-section">
          <h4 className="detail-section-title">Prérequis optionnels</h4>
          {item.dependsOnOptional.map((id) => {
            const dep = byId.get(id);
            if (!dep) return null;
            const done = checked.has(id);
            return (
              <button
                key={id}
                type="button"
                className="detail-link"
                onClick={() => onSelect(dep)}
              >
                <span
                  className={["detail-dot", done ? "detail-dot--done" : ""].join(
                    " ",
                  )}
                  aria-hidden="true"
                />
                {dep.title}
              </button>
            );
          })}
        </section>
      ) : null}

      {unlocks.length > 0 ? (
        <section className="detail-section">
          <h4 className="detail-section-title">Débloque</h4>
          {unlocks.map((child) => (
            <button
              key={child.id}
              type="button"
              className="detail-link"
              onClick={() => onSelect(child)}
            >
              <span
                className={[
                  "detail-dot",
                  checked.has(child.id) ? "detail-dot--done" : "",
                ].join(" ")}
                aria-hidden="true"
              />
              {child.title}
            </button>
          ))}
        </section>
      ) : null}

      {unlocksOptional.length > 0 ? (
        <section className="detail-section">
          <h4 className="detail-section-title">Recommandé pour</h4>
          {unlocksOptional.map((child) => (
            <button
              key={child.id}
              type="button"
              className="detail-link"
              onClick={() => onSelect(child)}
            >
              <span
                className={[
                  "detail-dot",
                  checked.has(child.id) ? "detail-dot--done" : "",
                ].join(" ")}
                aria-hidden="true"
              />
              {child.title}
            </button>
          ))}
        </section>
      ) : null}

      <div className="detail-actions">
        <button
          type="button"
          className="detail-btn detail-btn--primary"
          onClick={() => onToggle(item)}
        >
          {toggleLabel}
        </button>
        {locked ? (
          <p className="detail-hint">
            Prérequis non vus : tu pourras choisir de les cocher aussi.
          </p>
        ) : null}

        {viewMode !== "graph" ? (
          <button
            type="button"
            className="detail-btn"
            onClick={() => {
              onSwitchView("graph", item.id);
              onClose();
            }}
          >
            Voir dans le graphe
          </button>
        ) : null}

        {isMobile && viewMode !== "list" ? (
          <button
            type="button"
            className="detail-btn"
            onClick={() => {
              onSwitchView("list", item.id);
              onClose();
            }}
          >
            Voir dans la liste
          </button>
        ) : null}
      </div>
    </BottomSheet>
  );
}
