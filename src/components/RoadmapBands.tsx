"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  formatRuntime,
  getSeasonLabel,
  TRACK_EDGE_COLORS,
  TRACK_LABELS,
  type McuItem,
} from "@/lib/mcu";
import { canCheckItem, getNextAvailable } from "@/lib/dependency-graph";
import { bandIndexOfTrack, TRACK_BANDS } from "@/lib/layout-solver";
import { McuPoster } from "./McuPoster";
import { UrgentBadge } from "./UrgentBadge";

type Props = {
  /** Titres affichés (filtres + univers appliqués) */
  items: McuItem[];
  /** Catalogue complet, pour nommer les requis */
  allItems: McuItem[];
  checked: Set<string>;
  urgentIds: Set<string>;
  focusId: string | null;
  focusNonce?: number;
  onToggle: (item: McuItem) => void;
  onSelect: (item: McuItem) => void;
};

type Band = { index: number; label: string; items: McuItem[]; done: number };

/**
 * Mobile : remplace le graphe par une frise verticale par bande (mêmes bandes que
 * le graphe), à faire défiler au doigt. Les liens deviennent des puces « Requiert ».
 */
export function RoadmapBands({
  items,
  allItems,
  checked,
  urgentIds,
  focusId,
  focusNonce = 0,
  onToggle,
  onSelect,
}: Props) {
  const titleById = useMemo(
    () => new Map(allItems.map((item) => [item.id, item.title])),
    [allItems],
  );

  const bands = useMemo(() => {
    const byBand = new Map<number, Band>();
    for (const item of items) {
      const index = bandIndexOfTrack(item.track);
      let band = byBand.get(index);
      if (!band) {
        band = {
          index,
          label: TRACK_BANDS[index]?.label ?? TRACK_LABELS[item.track],
          items: [],
          done: 0,
        };
        byBand.set(index, band);
      }
      band.items.push(item);
      if (checked.has(item.id)) band.done += 1;
    }
    for (const band of byBand.values()) {
      band.items.sort(
        (a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.order - b.order,
      );
    }
    return [...byBand.values()].sort((a, b) => a.index - b.index);
  }, [items, checked]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const bandRefs = useRef(new Map<number, HTMLElement>());

  // Ouverture : on se place sur le prochain titre à voir (comme le graphe)
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || focusId) return;
    startedRef.current = true;
    const next = getNextAvailable(items, checked);
    if (next) itemRefs.current.get(next.id)?.scrollIntoView({ block: "center" });
  }, [items, checked, focusId]);

  useEffect(() => {
    if (!focusId) return;
    const el = itemRefs.current.get(focusId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("bands-entry--flash");
    const timer = window.setTimeout(() => el.classList.remove("bands-entry--flash"), 1500);
    return () => window.clearTimeout(timer);
  }, [focusId, focusNonce]);

  if (items.length === 0) {
    return (
      <div className="list-empty">
        <p>Aucun titre ne correspond aux filtres.</p>
      </div>
    );
  }

  return (
    <div className="bands-scroll" ref={scrollRef}>
      <nav className="bands-jump" aria-label="Aller à une bande">
        {bands.map((band) => (
          <button
            key={band.index}
            type="button"
            className="bands-jump-chip"
            onClick={() =>
              bandRefs.current.get(band.index)?.scrollIntoView({ behavior: "smooth" })
            }
          >
            {band.label}
            <strong>
              {band.done}/{band.items.length}
            </strong>
          </button>
        ))}
      </nav>

      {bands.map((band) => (
        <section
          key={band.index}
          className="bands-section"
          aria-labelledby={`band-${band.index}`}
          ref={(el) => {
            if (el) bandRefs.current.set(band.index, el);
            else bandRefs.current.delete(band.index);
          }}
        >
          <h2 id={`band-${band.index}`} className="bands-title">
            {band.label}
            <span>
              {band.done}/{band.items.length}
            </span>
          </h2>

          <ol className="bands-timeline">
            {band.items.map((item, i) => {
              const year = item.releaseDate.slice(0, 4);
              const showYear = i === 0 || band.items[i - 1].releaseDate.slice(0, 4) !== year;
              const isChecked = checked.has(item.id);
              const urgent = urgentIds.has(item.id);
              const locked = !isChecked && !canCheckItem(item, checked);
              const missing = item.dependsOn.filter((id) => !checked.has(id));
              const season = getSeasonLabel(item);
              const status = isChecked ? "done" : urgent ? "urgent" : locked ? "locked" : "open";

              return (
                <li
                  key={item.id}
                  className={`bands-entry bands-entry--${status}`}
                  ref={(el) => {
                    if (el) itemRefs.current.set(item.id, el);
                    else itemRefs.current.delete(item.id);
                  }}
                >
                  <span className="bands-year" aria-hidden={!showYear}>
                    {showYear ? year : ""}
                  </span>
                  <span className="bands-dot" aria-hidden="true" />
                  <div className="bands-card">
                    <button
                      type="button"
                      className="bands-card-main"
                      onClick={() => onSelect(item)}
                      aria-label={`Détails de ${item.title}`}
                    >
                      <span className="bands-poster">
                        <McuPoster item={item} />
                      </span>
                      <span className="bands-text">
                        <span className="bands-card-title">{item.title}</span>
                        <span className="bands-meta">
                          <span
                            className="bands-track"
                            style={{ color: TRACK_EDGE_COLORS[item.track] }}
                          >
                            {TRACK_LABELS[item.track]}
                          </span>
                          {season ? ` · ${season}` : ""}
                          {item.runtimeMin ? ` · ${formatRuntime(item.runtimeMin)}` : ""}
                        </span>
                        {urgent ? <UrgentBadge /> : null}
                        {locked && missing.length > 0 ? (
                          <span className="bands-requires">
                            Requiert :{" "}
                            {missing.map((id) => titleById.get(id) ?? id).join(", ")}
                          </span>
                        ) : null}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={["bands-check", isChecked ? "bands-check--done" : ""].join(" ")}
                      onClick={() => onToggle(item)}
                      aria-label={
                        isChecked ? `Retirer ${item.title}` : `Marquer ${item.title} comme vu`
                      }
                    >
                      {isChecked ? "✓" : locked ? "🔒" : ""}
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
