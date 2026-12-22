"use client";

import { useEffect, useMemo, useRef } from "react";
import type { McuItem } from "@/lib/mcu";
import { getContainerKind, getPhaseColor, getSeasonLabel } from "@/lib/mcu";
import { canCheckItem } from "@/lib/dependency-graph";
import { McuPoster } from "./McuPoster";
import { StudioBadge } from "./StudioBadge";
import { UrgentBadge } from "./UrgentBadge";

type Props = {
  items: McuItem[];
  allItems: McuItem[];
  checked: Set<string>;
  focusId: string | null;
  /** Incrémenté pour re-centrer même si focusId n'a pas changé */
  focusNonce?: number;
  urgentIds: Set<string>;
  onToggle: (item: McuItem) => void;
  onSelect: (item: McuItem) => void;
  onResetFilters?: () => void;
};

type PhaseGroup = {
  phase: string;
  items: McuItem[];
  done: number;
  total: number;
};

/** Distance de glissement (px) au-delà de laquelle le titre est marqué vu */
const SWIPE_COMMIT_PX = 80;

function groupByPhase(items: McuItem[], checked: Set<string>): PhaseGroup[] {
  const groups: PhaseGroup[] = [];
  const indexByPhase = new Map<string, number>();

  for (const item of items) {
    let idx = indexByPhase.get(item.phase);
    if (idx === undefined) {
      idx = groups.length;
      indexByPhase.set(item.phase, idx);
      groups.push({ phase: item.phase, items: [], done: 0, total: 0 });
    }
    const group = groups[idx];
    group.items.push(item);
    group.total += 1;
    if (checked.has(item.id)) group.done += 1;
  }

  return groups;
}

export function RoadmapList({
  items,
  allItems,
  checked,
  focusId,
  focusNonce = 0,
  urgentIds,
  onToggle,
  onSelect,
  onResetFilters,
}: Props) {
  const titleById = useMemo(
    () => new Map(allItems.map((item) => [item.id, item.title])),
    [allItems],
  );
  const groups = useMemo(() => groupByPhase(items, checked), [items, checked]);
  const itemRefs = useRef(new Map<string, HTMLElement>());
  /** Glissement tactile en cours (une ligne à la fois) */
  const swipe = useRef<{ id: string; x: number; y: number; dx: number; active: boolean } | null>(
    null,
  );
  /** Empêche le clic « détails » qui suit un glissement validé */
  const swallowClick = useRef(false);

  const endSwipe = (el: HTMLElement, item: McuItem, commit: boolean) => {
    const s = swipe.current;
    swipe.current = null;
    el.style.transform = "";
    delete el.dataset.swipe;
    if (!s?.active) return;
    swallowClick.current = true;
    window.setTimeout(() => (swallowClick.current = false), 300);
    if (commit && s.dx > SWIPE_COMMIT_PX) onToggle(item);
  };

  useEffect(() => {
    if (!focusId) return;
    const el = itemRefs.current.get(focusId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("list-item--flash");
    const timer = window.setTimeout(() => {
      el.classList.remove("list-item--flash");
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [focusId, focusNonce]);

  const scrollToItem = (id: string) => {
    const el = itemRefs.current.get(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("list-item--flash");
      window.setTimeout(() => el.classList.remove("list-item--flash"), 1500);
      return;
    }
    const target = allItems.find((i) => i.id === id);
    if (target) onSelect(target);
  };

  if (items.length === 0) {
    return (
      <div className="list-empty">
        <p>Aucun film ne correspond aux filtres.</p>
        {onResetFilters ? (
          <button type="button" className="detail-btn" onClick={onResetFilters}>
            Réinitialiser les filtres
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="list-scroll" role="list" aria-label="Liste MCU">
      {groups.map((group) => (
        <section
          key={group.phase}
          aria-labelledby={`phase-${group.phase}`}
          style={{ "--phase": getPhaseColor(group.phase) } as React.CSSProperties}
        >
          <header className="list-phase">
            <h2 id={`phase-${group.phase}`} className="list-phase-title">
              {group.phase}
            </h2>
            <div className="list-phase-meta">
              <span>
                {group.done}/{group.total}
              </span>
              <div className="list-phase-bar" aria-hidden="true">
                <div
                  className="list-phase-fill"
                  style={{
                    width: `${group.total ? (group.done / group.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </header>

          {group.items.map((item) => {
            const isChecked = checked.has(item.id);
            const locked = !isChecked && !canCheckItem(item, checked);
            const urgent = urgentIds.has(item.id);
            const season = getSeasonLabel(item);
            const kind = getContainerKind(item);
            const year = item.releaseDate.slice(0, 4);
            const missingPrereqs = locked
              ? item.dependsOn.filter((id) => !checked.has(id))
              : [];

            return (
              <div
                key={item.id}
                role="listitem"
                ref={(el) => {
                  if (el) itemRefs.current.set(item.id, el);
                  else itemRefs.current.delete(item.id);
                }}
                onPointerDown={(e) => {
                  // Tactile seulement, et seulement pour marquer comme vu
                  if (e.pointerType !== "touch" || isChecked) return;
                  swipe.current = { id: item.id, x: e.clientX, y: e.clientY, dx: 0, active: false };
                }}
                onPointerMove={(e) => {
                  const s = swipe.current;
                  if (!s || s.id !== item.id) return;
                  const dx = e.clientX - s.x;
                  const dy = e.clientY - s.y;
                  if (!s.active) {
                    if (Math.abs(dy) > 12) {
                      swipe.current = null; // défilement vertical : on laisse faire
                      return;
                    }
                    if (dx < 12) return;
                    s.active = true;
                  }
                  s.dx = Math.max(0, dx);
                  const el = e.currentTarget;
                  el.style.transform = `translateX(${Math.min(s.dx, 140)}px)`;
                  el.dataset.swipe = s.dx > SWIPE_COMMIT_PX ? "ready" : "on";
                }}
                onPointerUp={(e) => endSwipe(e.currentTarget, item, true)}
                onPointerCancel={(e) => endSwipe(e.currentTarget, item, false)}
                onClickCapture={(e) => {
                  if (!swallowClick.current) return;
                  e.stopPropagation();
                  e.preventDefault();
                }}
                className={[
                  "list-row",
                  isChecked ? "list-item--checked" : "",
                  locked ? "list-item--locked" : "",
                  urgent ? "list-item--urgent" : "",
                ].join(" ")}
                style={{
                  display: "flex",
                  alignItems: "stretch",
                  gap: "0.75rem",
                  padding: "0.75rem 1rem",
                  borderBottom: "1px solid rgba(42, 58, 92, 0.45)",
                  borderLeftWidth: 3,
                  borderLeftStyle: kind === "anim" ? "dashed" : "solid",
                  borderLeftColor:
                    kind === "anim"
                      ? "color-mix(in srgb, var(--muted) 65%, var(--accent-gold))"
                      : urgent
                        ? "var(--urgent)"
                        : isChecked
                        ? "var(--accent-emerald)"
                        : "var(--edge)",
                }}
              >
                <button
                  type="button"
                  className="list-item"
                  style={{
                    flex: 1,
                    padding: 0,
                    border: "none",
                    borderBottom: "none",
                    minWidth: 0,
                    background: "transparent",
                  }}
                  onClick={() => onSelect(item)}
                  aria-label={`Détails de ${item.title}`}
                >
                  <div className="list-poster">
                    <McuPoster item={item} />
                  </div>
                  <div className="list-body">
                    <p className="list-title">{item.title}</p>
                    <div className="list-meta">
                      <span>{year}</span>
                      <StudioBadge studio={item.studio} compact />
                      {season ? <span>{season}</span> : null}
                      {locked ? <span aria-hidden="true">🔒</span> : null}
                    </div>
                    {urgent ? <UrgentBadge /> : null}
                    {missingPrereqs.length > 0 ? (
                      <div className="list-prereqs">
                        <span className="text-[0.65rem] text-[var(--muted)]">
                          Prérequis :
                        </span>
                        {missingPrereqs.map((id) => (
                          <span
                            key={id}
                            role="button"
                            tabIndex={0}
                            className="list-prereq-chip"
                            onClick={(e) => {
                              e.stopPropagation();
                              scrollToItem(id);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                scrollToItem(id);
                              }
                            }}
                          >
                            {titleById.get(id) ?? id}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </button>

                <button
                  type="button"
                  className={[
                    "list-check",
                    isChecked ? "list-check--done" : "",
                  ].join(" ")}
                  onClick={() => onToggle(item)}
                  aria-label={
                    isChecked
                      ? `Retirer ${item.title}`
                      : `Marquer ${item.title} comme vu`
                  }
                  aria-pressed={isChecked}
                >
                  {isChecked ? "✓" : locked ? "🔒" : ""}
                </button>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
