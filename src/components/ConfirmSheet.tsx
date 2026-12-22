"use client";

import { BottomSheet } from "./BottomSheet";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
};

/** Confirmation au style de l'appli (remplace window.confirm) */
export function ConfirmSheet({ open, title, message, confirmLabel, onConfirm, onClose }: Props) {
  if (!open) return null;

  return (
    <BottomSheet open onClose={onClose} title={title} size="half">
      <p className="locked-check-intro">{message}</p>
      <div className="detail-actions">
        <button type="button" className="detail-btn detail-btn--primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button type="button" className="detail-btn" onClick={onClose}>
          Annuler
        </button>
      </div>
    </BottomSheet>
  );
}
