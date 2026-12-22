/** Pastille « à voir en priorité » : prérequis d'un titre déjà coché */
export function UrgentBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={["urgent-badge", compact ? "urgent-badge--compact" : ""].join(" ")}
      title="Prérequis d'un titre déjà vu : à voir en priorité"
    >
      <span aria-hidden="true">⚡</span>
      {compact ? (
        <span className="sr-only">À voir en priorité</span>
      ) : (
        " À voir en priorité"
      )}
    </span>
  );
}
