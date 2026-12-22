"use client";

import { useEffect, useState } from "react";
import type { McuItem } from "@/lib/mcu";
import { resolveMcuPosterSrc } from "@/lib/media";

type Props = {
  item: McuItem;
  className?: string;
  milestone?: boolean;
  /** LCP / hero — chargement immédiat */
  priority?: boolean;
  /** `thumb` (défaut) pour listes/graphe ; `full` pour fiche détail */
  quality?: "thumb" | "full";
};

export function McuPoster({
  item,
  className,
  milestone = false,
  priority = false,
  quality = "thumb",
}: Props) {
  // Sources essayées dans l'ordre : vignette, puis affiche pleine si la vignette échoue
  const key = `${item.id}:${quality}`;
  const preferred = resolveMcuPosterSrc(item.id, quality);
  const full = quality === "thumb" ? resolveMcuPosterSrc(item.id, "full") : null;
  const sources = full && full !== preferred ? [preferred, full] : [preferred];
  // Échecs mémorisés par titre : un autre titre repart de zéro sans effet
  const [errors, setErrors] = useState({ key, count: 0 });
  const errorCount = errors.key === key ? errors.count : 0;
  const src = sources[errorCount] ?? null;
  const failed = errorCount >= sources.length;

  useEffect(() => {
    if (!priority || !src || typeof document === "undefined") return;
    const existing = document.head.querySelector(
      `link[data-poster-preload="${item.id}"]`,
    );
    if (existing) return;

    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = src;
    link.dataset.posterPreload = item.id;
    document.head.appendChild(link);
    return () => {
      link.remove();
    };
  }, [priority, src, item.id]);

  if (!src || failed) {
    return (
      <div
        className={[
          "title-fallback",
          milestone ? "title-fallback--milestone" : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {item.title}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={item.title}
      title={item.title}
      width={160}
      height={240}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "low"}
      className={[
        "title-img",
        milestone ? "title-img--milestone" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onError={() => setErrors({ key, count: errorCount + 1 })}
    />
  );
}
