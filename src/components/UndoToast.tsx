"use client";

import { useEffect } from "react";

type Props = {
  /** Message affiché ; `null` masque le toast */
  message: string | null;
  onUndo: () => void;
  onDismiss: () => void;
  /** Durée d'affichage avant disparition automatique */
  durationMs?: number;
};

/** Toast « … · Annuler » après une action qui modifie plusieurs titres */
export function UndoToast({ message, onUndo, onDismiss, durationMs = 7000 }: Props) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss, durationMs]);

  if (!message) return null;

  return (
    <div className="undo-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <button type="button" className="undo-toast-btn" onClick={onUndo}>
        Annuler
      </button>
      <button
        type="button"
        className="undo-toast-close"
        onClick={onDismiss}
        aria-label="Fermer"
      >
        ×
      </button>
    </div>
  );
}
