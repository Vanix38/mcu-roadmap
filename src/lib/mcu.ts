import { z } from "zod";

export const MCU_TRACKS = [
  "iron",
  "hulk",
  "thor",
  "cap",
  "falcon",
  "guardians",
  "magic",
  "mystic",
  "loki",
  "animation",
  "antman",
  "spidey",
  "raimi",
  "amazing",
  "venom",
  "spider-misc",
  "spiderverse",
  "wakanda",
  "cosmic",
  "xmen",
  "wolverine",
  "deadpool",
  "fantastic",
  "blade",
  "ghost-rider",
  "shield",
  "agent-carter",
  "street",
  "young-heroes",
  "series-misc",
  "misc",
  "merge",
] as const;

export type McuTrack = (typeof MCU_TRACKS)[number];

/** Couleurs des arêtes par piste (CSS var) */
export const TRACK_EDGE_COLORS: Record<McuTrack, string> = {
  iron: "var(--track-iron)",
  hulk: "var(--track-hulk)",
  thor: "var(--track-thor)",
  cap: "var(--track-cap)",
  falcon: "var(--track-falcon)",
  guardians: "var(--track-guardians)",
  magic: "var(--track-magic)",
  mystic: "var(--track-mystic)",
  loki: "var(--track-loki)",
  animation: "var(--track-animation)",
  antman: "var(--track-antman)",
  spidey: "var(--track-spidey)",
  raimi: "var(--track-raimi)",
  amazing: "var(--track-amazing)",
  venom: "var(--track-venom)",
  "spider-misc": "var(--track-spider-misc)",
  spiderverse: "var(--track-spiderverse)",
  wakanda: "var(--track-wakanda)",
  cosmic: "var(--track-cosmic)",
  xmen: "var(--track-xmen)",
  wolverine: "var(--track-wolverine)",
  deadpool: "var(--track-deadpool)",
  fantastic: "var(--track-fantastic)",
  blade: "var(--track-blade)",
  "ghost-rider": "var(--track-ghost-rider)",
  shield: "var(--track-shield)",
  "agent-carter": "var(--track-agent-carter)",
  street: "var(--track-street)",
  "young-heroes": "var(--track-young-heroes)",
  "series-misc": "var(--track-series-misc)",
  misc: "var(--track-misc)",
  merge: "var(--track-merge)",
};

export const TRACK_LABELS: Record<McuTrack, string> = {
  iron: "Iron Man",
  hulk: "Hulk",
  thor: "Thor",
  cap: "Captain America",
  falcon: "Falcon",
  guardians: "Gardiens",
  magic: "Magie",
  mystic: "Mystique",
  loki: "Loki",
  animation: "Animation",
  antman: "Ant-Man",
  spidey: "Spider-Man MCU",
  raimi: "Spider-Man Raimi",
  amazing: "The Amazing",
  venom: "Venom",
  "spider-misc": "Spider divers",
  spiderverse: "Spider-Verse",
  wakanda: "Wakanda",
  cosmic: "Cosmique",
  xmen: "X-Men",
  wolverine: "Wolverine",
  deadpool: "Deadpool",
  fantastic: "4 Fantastiques",
  blade: "Blade",
  "ghost-rider": "Ghost Rider",
  shield: "S.H.I.E.L.D.",
  "agent-carter": "Agent Carter",
  street: "Street level",
  "young-heroes": "Jeunes héros",
  "series-misc": "Séries divers",
  misc: "Divers",
  merge: "Convergence",
};

export const MCU_STUDIOS = [
  "marvel",
  "fox",
  "sony",
  "sony-animation",
  "netflix",
  "abc",
  "freeform",
  "hulu",
  "new-line",
  "universal",
  "lionsgate",
  "new-world",
  "disney",
] as const;

export type McuStudio = (typeof MCU_STUDIOS)[number];

/** Abréviation pastille */
export const STUDIO_BADGE: Record<McuStudio, string> = {
  marvel: "MS",
  fox: "FOX",
  sony: "SNY",
  "sony-animation": "ANI",
  netflix: "NFX",
  abc: "ABC",
  freeform: "FRM",
  hulu: "HLU",
  "new-line": "NL",
  universal: "UNI",
  lionsgate: "LG",
  "new-world": "NW",
  disney: "DIS",
};

export const STUDIO_LABELS: Record<McuStudio, string> = {
  marvel: "Marvel Studios",
  fox: "20th Century Fox",
  sony: "Sony Pictures",
  "sony-animation": "Sony Animation",
  netflix: "Netflix",
  abc: "ABC",
  freeform: "Freeform",
  hulu: "Hulu",
  "new-line": "New Line",
  universal: "Universal",
  lionsgate: "Lionsgate",
  "new-world": "New World",
  disney: "Disney Channel",
};

export const STUDIO_COLORS: Record<McuStudio, string> = {
  marvel: "var(--studio-marvel)",
  fox: "var(--studio-fox)",
  sony: "var(--studio-sony)",
  "sony-animation": "var(--studio-sony-animation)",
  netflix: "var(--studio-netflix)",
  abc: "var(--studio-abc)",
  freeform: "var(--studio-freeform)",
  hulu: "var(--studio-hulu)",
  "new-line": "var(--studio-new-line)",
  universal: "var(--studio-universal)",
  lionsgate: "var(--studio-lionsgate)",
  "new-world": "var(--studio-new-world)",
  disney: "var(--studio-disney)",
};

export const MCU_FORMATS = ["live", "animated"] as const;

export type McuFormat = (typeof MCU_FORMATS)[number];

export type ContainerKind = "film" | "tv" | "anim";

/** Franchises films à empiler dans le graphe (jamais le spine MCU). */
export const MOVIE_CHAIN_WHITELIST: readonly (readonly string[])[] = [
  ["spider-man-2002", "spider-man-2-2004", "spider-man-3-2007"],
  ["the-amazing-spider-man-2012", "the-amazing-spider-man-2-2014"],
  ["venom-2018", "venom-let-there-be-carnage-2021", "venom-the-last-dance-2024"],
  [
    "fantastic-four-2005",
    "fantastic-four-rise-of-the-silver-surfer-2007",
  ],
  [
    "spider-man-into-the-spider-verse-2018",
    "spider-man-across-the-spider-verse-2023",
    "spider-man-beyond-the-spider-verse-2027",
  ],
  ["x-men-2000", "x2-2003", "x-men-last-stand-2006"],
  ["blade-1998", "blade-ii-2002", "blade-trinity-2004"],
  ["ghost-rider-2007", "ghost-rider-spirit-of-vengeance-2012"],
  ["daredevil-2003", "elektra-2005"],
  ["team-thor-2016", "team-thor-part-2-2017", "team-darryl-2018"],
];

/** Films pivots — affichés plus grands dans le graphe */
export const MCU_MILESTONE_IDS = new Set([
  "the-avengers-2012",
  "avengers-age-of-ultron-2015",
  "captain-america-civil-war-2016",
  "avengers-infinity-war-2018",
  "avengers-endgame-2019",
  "spider-man-no-way-home-2021",
  "doctor-strange-mom-2022",
  "deadpool-wolverine-2024",
  "x-men-days-of-future-past-2014",
  "avengers-doomsday-2026",
  "avengers-secret-wars-2027",
]);

export function isMilestone(id: string) {
  return MCU_MILESTONE_IDS.has(id);
}

/** Axe horizontal central du graphe (Iron Man → Avengers → Civil War → …) */
export const MCU_SPINE_IDS = new Set([
  "iron-man-2008",
  "the-avengers-2012",
  "avengers-age-of-ultron-2015",
  "captain-america-civil-war-2016",
  "avengers-infinity-war-2018",
  "avengers-endgame-2019",
  "avengers-doomsday-2026",
  "avengers-secret-wars-2027",
]);

export function isSpine(id: string) {
  return MCU_SPINE_IDS.has(id);
}

export const McuItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(["movie", "series", "special"]),
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Date officielle incomplète : seuls le mois ou l’année de `releaseDate` font foi */
  releasePrecision: z.enum(["day", "month", "year"]).default("day"),
  phase: z.string().min(1),
  order: z.number().int().positive(),
  track: z.enum(MCU_TRACKS),
  studio: z.enum(MCU_STUDIOS),
  format: z.enum(MCU_FORMATS),
  dependsOn: z.array(z.string()).default([]),
  /** Prérequis soft : visibles (trait pointillé) mais ne bloquent pas le déblocage */
  dependsOnOptional: z.array(z.string()).default([]),
  /** Contenu satellite (badge Opt. sur la carte) */
  optional: z.boolean().default(false),
  /** Résumé / intrigue (affiché dans Parcours → Prochain à voir) */
  synopsis: z.string().default(""),
  runtimeMin: z.number().int().positive().optional(),
  /** Rotten Tomatoes : Tomatometer (critiques) / Popcornmeter (public), en % */
  rtCritics: z.number().int().min(0).max(100).nullable().optional(),
  rtAudience: z.number().int().min(0).max(100).nullable().optional(),
  /** Chemin rottentomatoes.com (ex. `m/iron_man`, `tv/loki/s01`) */
  rtPath: z.string().optional(),
});

export const McuDataSchema = z
  .array(McuItemSchema)
  .nonempty()
  .superRefine((items, ctx) => {
    const seenIds = new Set<string>();
    const seenOrders = new Set<number>();
    const ids = new Set(items.map((item) => item.id));

    for (const item of items) {
      if (seenIds.has(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate id: ${item.id}`,
        });
      }
      seenIds.add(item.id);

      if (seenOrders.has(item.order)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate order: ${item.order}`,
        });
      }
      seenOrders.add(item.order);

      for (const dependencyId of item.dependsOn) {
        if (!ids.has(dependencyId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Unknown dependency "${dependencyId}" for ${item.id}`,
          });
        }
        if (dependencyId === item.id) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Self dependency for ${item.id}`,
          });
        }
      }

      const hardDeps = new Set(item.dependsOn);
      for (const dependencyId of item.dependsOnOptional) {
        if (!ids.has(dependencyId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Unknown optional dependency "${dependencyId}" for ${item.id}`,
          });
        }
        if (dependencyId === item.id) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Self optional dependency for ${item.id}`,
          });
        }
        if (hardDeps.has(dependencyId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Dependency "${dependencyId}" cannot be both required and optional for ${item.id}`,
          });
        }
      }
    }
  });

export type McuItem = z.infer<typeof McuItemSchema>;

/** Ex. "Daredevil (Saison 2)" → "Daredevil" */
export function seriesBaseTitle(title: string) {
  return title.replace(/\s*\(Saison\s+\d+\)\s*$/i, "").trim();
}

/** Ex. "Daredevil (Saison 2)" → "S2" */
export function getSeasonLabel(item: Pick<McuItem, "title" | "id" | "type">): string | null {
  if (item.type !== "series") return null;
  const fromTitle = item.title.match(/\(Saison\s+(\d+)\)/i);
  if (fromTitle) return `S${fromTitle[1]}`;
  const fromId = item.id.match(/-s(\d+)(?:-|$)/i);
  if (fromId) return `S${fromId[1]}`;
  return null;
}

/** Forme du conteneur : film / série TV / série animée */
export function getContainerKind(item: Pick<McuItem, "type" | "format">): ContainerKind {
  if (item.type === "series") {
    return item.format === "animated" ? "anim" : "tv";
  }
  return "film";
}

/** 126 → "2 h 06", 45 → "45 min" */
export function formatRuntime(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

/** Couleur d'accent par phase / regroupement (liste, puces de phase, parcours) */
const PHASE_COLORS: Record<string, string> = {
  "Phase One": "#60a5fa",
  "Phase Two": "#a78bfa",
  "Phase Three": "#f472b6",
  "Phase Four": "#2dd4bf",
  "Phase Five": "#fbbf24",
  "Phase Six": "#f87171",
  "X-Men Saga": "#facc15",
  "Spider-Man Legacy": "#ef4444",
  SSU: "#dc2626",
  "Marvel Netflix": "#e11d48",
  "Spider-Verse": "#ec4899",
  "Fantastic Four Legacy": "#38bdf8",
  "ABC / Freeform": "#818cf8",
  Hulu: "#4ade80",
  "Blade Legacy": "#a3a3a3",
  "Street Legacy": "#fb923c",
  "Ghost Rider Legacy": "#f97316",
  "Hulk Legacy": "#22c55e",
  "Howard Legacy": "#d6d3d1",
  "Marvel Hors MCU": "#94a3b8",
};

export function getPhaseColor(phase: string) {
  return PHASE_COLORS[phase] ?? "var(--muted)";
}
