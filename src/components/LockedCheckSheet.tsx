"use client";

import type { McuItem } from "@/lib/mcu";
import { BottomSheet } from "./BottomSheet";

type Props = {
  item: McuItem | null;
  /** Prérequis obligatoires non vus, triés par ordre de visionnage */
  missing: McuItem[];
  onClose: () => void;
  onCheckAll: () => void;
  onCheckOnly: () => void;
};

/** Choix proposé quand on coche un titre dont les prérequis ne sont pas vus */
export function LockedCheckSheet({ item, missing, onClose, onCheckAll, onCheckOnly }: Props) {
  if (!item) return null;
  const count = missing.length;
  const plural = count > 1 ? "s" : "";

  return (
    <BottomSheet open onClose={onClose} title="Prérequis non vus" size="half">
      <p className="locked-check-intro">
        <strong>{item.title}</strong> demande d&apos;avoir vu {count} titre{plural}{" "}
        requis que tu n&apos;as pas encore coché{plural} :
      </p>

      <ul className="locked-check-list">
        {missing.map((dep) => (
          <li key={dep.id}>
            {dep.title}
            <span className="locked-check-year"> · {dep.releaseDate.slice(0, 4)}</span>
          </li>
        ))}
      </ul>

      <div className="detail-actions">
        <button type="button" className="detail-btn detail-btn--primary" onClick={onCheckAll}>
          Cocher {item.title} + {count} requis
        </button>
        <button type="button" className="detail-btn" onClick={onCheckOnly}>
          Cocher seulement {item.title}
        </button>
        <p className="detail-hint">
          Les requis non cochés passeront « à voir en priorité » dans le parcours.
        </p>
        <button type="button" className="detail-btn" onClick={onClose}>
          Annuler
        </button>
      </div>
    </BottomSheet>
  );
}
