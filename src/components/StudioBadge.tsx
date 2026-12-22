"use client";

import { useState } from "react";
import type { McuStudio } from "@/lib/mcu";
import { STUDIO_BADGE, STUDIO_LABELS } from "@/lib/mcu";
import { resolveStudioLogoSrc } from "@/lib/media";

type Props = {
  studio: McuStudio;
  /** Compact pour la légende */
  compact?: boolean;
  className?: string;
};

export function StudioBadge({ studio, compact = false, className }: Props) {
  const label = STUDIO_LABELS[studio];
  // Échec mémorisé par studio : changer de studio réessaie le logo sans effet
  const [failedStudio, setFailedStudio] = useState<McuStudio | null>(null);
  const src = failedStudio === studio ? null : resolveStudioLogoSrc(studio);
  const hasLogo = Boolean(src);

  const shellClass = [
    compact ? "legend-studio" : "node-studio",
    `node-studio--${studio}`,
    hasLogo ? "node-studio--logo" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (!hasLogo) {
    return (
      <span className={shellClass} title={label} aria-label={label}>
        {STUDIO_BADGE[studio]}
      </span>
    );
  }

  return (
    <span className={shellClass} title={label} aria-label={label}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src!}
        alt=""
        width={compact ? 20 : 24}
        height={compact ? 20 : 24}
        decoding="async"
        loading="lazy"
        className="node-studio-logo"
        onError={() => setFailedStudio(studio)}
      />
    </span>
  );
}
