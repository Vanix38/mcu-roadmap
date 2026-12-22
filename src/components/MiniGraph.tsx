"use client";

import { useState } from "react";
import type { McuItem } from "@/lib/mcu";
import { McuPoster } from "./McuPoster";

type Link = { item: McuItem; optional: boolean };

type Props = {
  item: McuItem;
  requires: Link[];
  unlocks: Link[];
  checked: Set<string>;
  urgentIds: Set<string>;
  onSelect: (item: McuItem) => void;
};

/** Au-delà, la colonne se replie derrière « +N » */
const MAX_VISIBLE = 6;

function SideColumn({
  side,
  links,
  emptyLabel,
  checked,
  urgentIds,
  onSelect,
}: {
  side: "left" | "right";
  links: Link[];
  emptyLabel: string;
  checked: Set<string>;
  urgentIds: Set<string>;
  onSelect: (item: McuItem) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? links : links.slice(0, MAX_VISIBLE);
  const hidden = links.length - shown.length;

  return (
    <div className={`mini-col mini-col--${side}`}>
      {links.length === 0 ? <p className="mini-empty">{emptyLabel}</p> : null}
      {shown.map(({ item, optional }) => {
        const status = checked.has(item.id)
          ? "done"
          : urgentIds.has(item.id)
            ? "urgent"
            : "todo";
        return (
          <button
            key={item.id}
            type="button"
            className={[
              "mini-node",
              `mini-node--${status}`,
              optional ? "mini-node--optional" : "",
            ].join(" ")}
            onClick={() => onSelect(item)}
            title={optional ? `${item.title} (optionnel)` : item.title}
          >
            <span className="mini-node-poster">
              <McuPoster item={item} />
            </span>
            <span className="mini-node-text">
              <span className="mini-node-title">{item.title}</span>
              <span className="mini-node-meta">
                {item.releaseDate.slice(0, 4)}
                {optional ? " · optionnel" : ""}
                {status === "done" ? " · vu" : ""}
              </span>
            </span>
          </button>
        );
      })}
      {hidden > 0 ? (
        <button type="button" className="mini-more" onClick={() => setExpanded(true)}>
          +{hidden} autres
        </button>
      ) : null}
    </div>
  );
}

/**
 * Mini-graphe de la fiche : requis → titre → débloque.
 * Un clic sur un voisin recentre la fiche sur lui (navigation de proche en proche).
 */
export function MiniGraph({ item, requires, unlocks, checked, urgentIds, onSelect }: Props) {
  return (
    <section className="detail-section" aria-label="Requis et titres débloqués">
      <h4 className="detail-section-title">Dans le parcours</h4>
      {/* key : repli « +N » réinitialisé à chaque titre */}
      <div
        className={[
          "mini-graph",
          requires.length === 0 ? "mini-graph--no-left" : "",
          unlocks.length === 0 ? "mini-graph--no-right" : "",
        ].join(" ")}
        key={item.id}
      >
        <span className="mini-col-title">Requis</span>
        <span aria-hidden="true" />
        <span className="mini-col-title mini-col-title--right">Débloque</span>
        <SideColumn
          side="left"
          links={requires}
          emptyLabel="Point de départ"
          checked={checked}
          urgentIds={urgentIds}
          onSelect={onSelect}
        />
        <div className="mini-center">
          <span className="mini-center-poster">
            <McuPoster item={item} />
          </span>
          <span className="mini-center-title">{item.title}</span>
        </div>
        <SideColumn
          side="right"
          links={unlocks}
          emptyLabel="Ne débloque rien"
          checked={checked}
          urgentIds={urgentIds}
          onSelect={onSelect}
        />
      </div>
    </section>
  );
}
