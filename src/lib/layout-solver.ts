import type { McuItem, McuStudio, McuTrack } from "./mcu";
import { MOVIE_CHAIN_WHITELIST, seriesBaseTitle } from "./mcu";

export type GridPos = { row: number; col: number };

/** Incrémenter quand la logique de grille change — force recentrage du graphe */
export const LAYOUT_REVISION = "2026-12-22-bands-optimized";

/** Première année de la grille : col 1 = 2000 */
export const GRID_BASE_YEAR = 2000;

/**
 * Ordre vertical des pistes (haut → bas), généré par `npm run layout:optimize`
 * (croisements pondérés : nécessaire × nécessaire ≫ croisement avec un optionnel,
 * plus une petite pénalité sur la longueur verticale des liens).
 */
export const TRACK_ROW_ORDER: readonly McuTrack[] = [
  "young-heroes",
  "ghost-rider",
  "spiderverse",
  "animation",
  "hulk",
  "shield",
  "guardians",
  "iron",
  "antman",
  "thor",
  "wakanda",
  "cosmic",
  "merge",
  "series-misc",
  "mystic",
  "falcon",
  "misc",
  "magic",
  "spidey",
  "cap",
  "agent-carter",
  "raimi",
  "amazing",
  "venom",
  "spider-misc",
  "loki",
  "xmen",
  "wolverine",
  "deadpool",
  "fantastic",
  "blade",
  "street",
];

/**
 * Bandes horizontales (haut → bas). Les pistes d'une même bande partagent des lignes
 * quand leurs périodes ne se chevauchent pas : le graphe est bien moins haut et les
 * liens entre pistes voisines plus courts. Les couleurs de piste restent sur les cartes.
 */
export const TRACK_BANDS: readonly { label: string; tracks: readonly McuTrack[] }[] = [
  // Ordre des bandes et des pistes généré par `npx tsx scripts/optimize-band-order.ts`
  { label: "Animation & jeunes héros", tracks: ["spiderverse", "young-heroes", "animation"] },
  {
    label: "Avengers",
    tracks: ["iron", "guardians", "hulk", "antman", "thor", "wakanda", "cosmic", "merge", "cap"],
  },
  {
    label: "Séries, magie & Loki",
    tracks: ["series-misc", "magic", "agent-carter", "mystic", "falcon", "misc", "shield", "loki"],
  },
  { label: "Spider-Man", tracks: ["spidey", "raimi", "amazing", "venom", "spider-misc"] },
  { label: "4 Fantastiques, Blade & Ghost Rider", tracks: ["fantastic", "blade", "ghost-rider"] },
  { label: "Mutants", tracks: ["wolverine", "deadpool", "xmen"] },
  { label: "Street level", tracks: ["street"] },
];

/** Index de bande d'une piste (pistes non listées : bande à part, en fin) */
export function bandIndexOfTrack(track: McuTrack): number {
  const index = TRACK_BANDS.findIndex((band) => band.tracks.includes(track));
  return index === -1 ? TRACK_BANDS.length + TRACK_ROW_ORDER.indexOf(track) : index;
}

/** Ordre des studios au sein d'une piste (sous-lignes) */
const STUDIO_RANK: Record<McuStudio, number> = {
  marvel: 0,
  abc: 1,
  hulu: 2,
  freeform: 3,
  netflix: 4,
  fox: 5,
  sony: 6,
  "sony-animation": 7,
  "new-line": 8,
  universal: 9,
  lionsgate: 10,
  "new-world": 11,
  disney: 12,
};

/** Ajustements manuels optionnels (sous-ligne forcée au sein de la piste) */
export const LANE_OVERRIDES: Record<string, number> = {};

/**
 * Sous-lignes exclusives (une famille = une lane), dans l'ordre haut → bas.
 * Remplace le packing par année pour ces pistes.
 */
export const TRACK_EXCLUSIVE_LANES: Partial<
  Record<McuTrack, readonly string[]>
> = {
  street: [
    "series:Echo",
    "series:Hawkeye",
    "series:Daredevil: Born Again",
    "series:Daredevil",
    "series:Jessica Jones",
    "series:Luke Cage",
    "series:Iron Fist",
    "series:The Punisher",
  ],
  "young-heroes": ["series:Cloak & Dagger", "series:Runaways"],
};

export type GridBuildOptions = {
  compact?: boolean;
  extraOverrides?: Record<string, GridPos>;
  trackOrder?: readonly McuTrack[];
  exclusiveLanes?: Partial<Record<McuTrack, readonly string[]>>;
};

/** Familles qui partagent la lane d'une autre (même sous-ligne) */
const TRACK_LANE_ALIASES: Partial<
  Record<McuTrack, Readonly<Record<string, string>>>
> = {
  street: {
    "series:The Defenders": "series:Daredevil",
    "item:punisher-one-last-kill-2026": "series:The Punisher",
  },
};

/** Familles placées seules sur la dernière sous-ligne de leur piste */
const TRACK_SOLO_FAMILIES: Partial<Record<McuTrack, readonly string[]>> = {
  magic: ["series:VisionQuest"],
  animation: ["series:X-Men '97"],
};

export function yearOf(item: Pick<McuItem, "releaseDate">) {
  return Number(item.releaseDate.slice(0, 4));
}

/** Colonne temps : 2000 → 1, 2001 → 2, … */
export function yearToCol(year: number) {
  return year - GRID_BASE_YEAR + 1;
}

const MOVIE_FAMILY_BY_ID = new Map<string, string>();
for (const whitelist of MOVIE_CHAIN_WHITELIST) {
  for (const id of whitelist) MOVIE_FAMILY_BY_ID.set(id, whitelist[0]);
}

/** Regroupe les saisons d'une série / films d'une franchise sur la même sous-ligne */
function familyKey(item: McuItem) {
  if (item.type === "series") return `series:${seriesBaseTitle(item.title)}`;
  const movieFamily = MOVIE_FAMILY_BY_ID.get(item.id);
  if (movieFamily) return `movies:${movieFamily}`;
  return `item:${item.id}`;
}

type Family = {
  key: string;
  members: McuItem[];
  years: Set<number>;
  firstYear: number;
  studioRank: number;
  order: number;
};

function buildFamilies(items: readonly McuItem[]): Family[] {
  const byKey = new Map<string, Family>();

  for (const item of items) {
    const key = familyKey(item);
    const year = yearOf(item);
    const existing = byKey.get(key);
    if (existing) {
      existing.members.push(item);
      existing.years.add(year);
      existing.firstYear = Math.min(existing.firstYear, year);
      existing.studioRank = Math.min(existing.studioRank, STUDIO_RANK[item.studio]);
      existing.order = Math.min(existing.order, item.order);
      continue;
    }
    byKey.set(key, {
      key,
      members: [item],
      years: new Set([year]),
      firstYear: year,
      studioRank: STUDIO_RANK[item.studio],
      order: item.order,
    });
  }

  return [...byKey.values()].sort(
    (a, b) =>
      a.studioRank - b.studioRank ||
      a.firstYear - b.firstYear ||
      a.order - b.order,
  );
}

/**
 * Attribue une sous-ligne (lane) par famille au sein d'une piste :
 * première lane libre sur toutes les années de la famille.
 * Si `exclusiveOrder` est fourni, chaque famille a sa propre lane (ordre donné).
 * `aliases` : famille → clé cible pour partager la même lane.
 * `soloKeys` : familles placées seules sur les dernières sous-lignes.
 */
function assignLanes(
  families: Family[],
  exclusiveOrder?: readonly string[],
  aliases?: Readonly<Record<string, string>>,
  soloKeys?: readonly string[],
): Map<string, number> {
  const laneByFamily = new Map<string, number>();
  const solo = new Set(soloKeys ?? []);

  if (exclusiveOrder) {
    const orderIndex = new Map(exclusiveOrder.map((key, i) => [key, i]));
    const primary = families.filter(
      (f) => !aliases?.[f.key] && !solo.has(f.key),
    );
    const sorted = [...primary].sort((a, b) => {
      const ai = orderIndex.get(a.key);
      const bi = orderIndex.get(b.key);
      if (ai !== undefined && bi !== undefined) return ai - bi;
      if (ai !== undefined) return -1;
      if (bi !== undefined) return 1;
      return a.firstYear - b.firstYear || a.order - b.order;
    });
    sorted.forEach((family, index) => {
      laneByFamily.set(family.key, index);
    });
    for (const family of families) {
      const target = aliases?.[family.key];
      if (!target) continue;
      const lane = laneByFamily.get(target);
      if (lane !== undefined) laneByFamily.set(family.key, lane);
      else laneByFamily.set(family.key, sorted.length);
    }
  } else {
    const laneYears: Set<number>[] = [];
    const primary = families.filter(
      (f) => !aliases?.[f.key] && !solo.has(f.key),
    );

    for (const family of primary) {
      const forced = family.members
        .map((m) => LANE_OVERRIDES[m.id])
        .find((lane) => lane !== undefined);

      let lane = forced ?? 0;
      if (forced === undefined) {
        while (
          laneYears[lane] &&
          [...family.years].some((year) => laneYears[lane].has(year))
        ) {
          lane += 1;
        }
      }

      laneYears[lane] ??= new Set();
      for (const year of family.years) laneYears[lane].add(year);
      laneByFamily.set(family.key, lane);
    }

    for (const family of families) {
      const target = aliases?.[family.key];
      if (!target) continue;
      const lane = laneByFamily.get(target);
      if (lane !== undefined) laneByFamily.set(family.key, lane);
    }
  }

  let nextSoloLane =
    Math.max(-1, ...[...laneByFamily.values()]) + 1;
  for (const key of soloKeys ?? []) {
    if (!families.some((f) => f.key === key)) continue;
    laneByFamily.set(key, nextSoloLane);
    nextSoloLane += 1;
  }

  return laneByFamily;
}

/**
 * Bande multi-pistes : chaque famille va sur la première sous-ligne libre.
 * Même piste → conflit si une année est commune (comme avant) ;
 * pistes différentes → conflit si les périodes se chevauchent (évite d'intercaler
 * une autre saga entre deux films d'une même famille).
 */
function assignBandLanes(families: (Family & { track: McuTrack; trackIndex: number })[]) {
  const lanes: (typeof families)[] = [];
  const laneByFamily = new Map<string, number>();
  const sorted = [...families].sort(
    (a, b) =>
      a.trackIndex - b.trackIndex ||
      a.studioRank - b.studioRank ||
      a.firstYear - b.firstYear ||
      a.order - b.order,
  );
  const lastYear = (f: Family) => Math.max(...f.years);
  const conflicts = (a: (typeof families)[number], b: (typeof families)[number]) =>
    a.track === b.track
      ? [...a.years].some((year) => b.years.has(year))
      : !(lastYear(a) < b.firstYear || lastYear(b) < a.firstYear);

  for (const family of sorted) {
    let lane = 0;
    while (lanes[lane]?.some((other) => conflicts(family, other))) lane += 1;
    (lanes[lane] ??= []).push(family);
    laneByFamily.set(family.key, lane);
  }
  return { laneByFamily, laneCount: lanes.length };
}

/** Grille par bandes (affichage par défaut du graphe) */
function buildYearBandGrid(items: readonly McuItem[]): Record<string, GridPos> {
  const byBand = new Map<number, McuItem[]>();
  for (const item of items) {
    const band = bandIndexOfTrack(item.track);
    const list = byBand.get(band);
    if (list) list.push(item);
    else byBand.set(band, [item]);
  }

  const positions: Record<string, GridPos> = {};
  let rowCursor = 1;
  for (const band of [...byBand.keys()].sort((a, b) => a - b)) {
    const bandItems = byBand.get(band)!;
    const tracks = [...new Set(bandItems.map((item) => item.track))];
    let laneCount: number;
    let place: (item: McuItem) => number;

    if (tracks.length === 1) {
      // Piste seule : règles fines d'origine (sous-lignes exclusives, alias…)
      const grid = buildYearTrackGrid(bandItems, { trackOrder: tracks });
      const rows = Object.values(grid).map((p) => p.row);
      laneCount = Math.max(...rows);
      place = (item) => grid[item.id].row - 1;
    } else {
      const trackIndex = (t: McuTrack) => {
        const i = TRACK_BANDS[band]?.tracks.indexOf(t) ?? -1;
        return i === -1 ? TRACK_ROW_ORDER.indexOf(t) : i;
      };
      const families = tracks.flatMap((track) =>
        buildFamilies(bandItems.filter((item) => item.track === track)).map((f) => ({
          ...f,
          track,
          trackIndex: trackIndex(track),
        })),
      );
      const result = assignBandLanes(families);
      laneCount = result.laneCount;
      const laneByMember = new Map<string, number>();
      for (const family of families) {
        for (const member of family.members) {
          laneByMember.set(member.id, result.laneByFamily.get(family.key) ?? 0);
        }
      }
      place = (item) => laneByMember.get(item.id) ?? 0;
    }

    for (const item of bandItems) {
      positions[item.id] = { row: rowCursor + place(item), col: yearToCol(yearOf(item)) };
    }
    rowCursor += laneCount;
  }
  return positions;
}

/**
 * Colonnes denses : une colonne par année réellement présente (les années vides
 * de 1986–2000 ne coûtent plus de largeur). L'ordre est conservé.
 */
function compressColumns(positions: Record<string, GridPos>): Record<string, GridPos> {
  const cols = [...new Set(Object.values(positions).map((p) => p.col))].sort((a, b) => a - b);
  const colIndex = new Map(cols.map((col, i) => [col, i + 1]));
  const result: Record<string, GridPos> = {};
  for (const [id, pos] of Object.entries(positions)) {
    result[id] = { row: pos.row, col: colIndex.get(pos.col)! };
  }
  return result;
}

/**
 * Grille année × piste : col = année de sortie, row = piste (+ sous-lignes
 * quand plusieurs sorties la même année sur la même piste).
 */
export function buildYearTrackGrid(
  items: readonly McuItem[],
  options?: Pick<GridBuildOptions, "trackOrder" | "exclusiveLanes">,
): Record<string, GridPos> {
  const byTrack = new Map<McuTrack, McuItem[]>();
  for (const item of items) {
    const list = byTrack.get(item.track);
    if (list) list.push(item);
    else byTrack.set(item.track, [item]);
  }

  const trackOrder = options?.trackOrder ?? TRACK_ROW_ORDER;
  const exclusiveLanes = options?.exclusiveLanes ?? TRACK_EXCLUSIVE_LANES;

  const positions: Record<string, GridPos> = {};
  let rowCursor = 1;

  for (const track of trackOrder) {
    const trackItems = byTrack.get(track);
    if (!trackItems || trackItems.length === 0) continue;

    const families = buildFamilies(trackItems);
    const laneByFamily = assignLanes(
      families,
      exclusiveLanes[track],
      TRACK_LANE_ALIASES[track],
      TRACK_SOLO_FAMILIES[track],
    );
    let laneCount = 0;

    for (const family of families) {
      const lane = laneByFamily.get(family.key) ?? 0;
      laneCount = Math.max(laneCount, lane + 1);
      for (const member of family.members) {
        positions[member.id] = {
          row: rowCursor + lane,
          col: yearToCol(yearOf(member)),
        };
      }
    }

    rowCursor += laneCount;
  }

  return positions;
}

/** Compacte : lignes densifiées (sans trous), colonnes décalées au minimum (axe temps linéaire). */
export function compactGridPositions(
  positions: Record<string, GridPos>,
): Record<string, GridPos> {
  const entries = Object.entries(positions);
  if (entries.length === 0) return {};

  const rows = [...new Set(entries.map(([, pos]) => pos.row))].sort(
    (a, b) => a - b,
  );
  const rowIndex = new Map(rows.map((row, index) => [row, index + 1]));
  const minCol = Math.min(...entries.map(([, pos]) => pos.col));

  const result: Record<string, GridPos> = {};
  for (const [id, pos] of entries) {
    result[id] = {
      row: rowIndex.get(pos.row) ?? pos.row,
      col: pos.col - minCol + 1,
    };
  }
  return result;
}

/** Positions grille pour les items donnés (chaînes synthétiques incluses). */
export function getGridPositions(
  items: readonly McuItem[],
  options?: GridBuildOptions,
): Record<string, GridPos> {
  // Ordre de pistes explicite (scripts d'optimisation) : grille par piste d'origine
  const positions = options?.trackOrder || options?.exclusiveLanes
    ? buildYearTrackGrid(items, {
        trackOrder: options?.trackOrder,
        exclusiveLanes: options?.exclusiveLanes,
      })
    : compressColumns(buildYearBandGrid(items));

  if (options?.extraOverrides) {
    for (const [id, pos] of Object.entries(options.extraOverrides)) {
      if (items.some((item) => item.id === id)) positions[id] = { ...pos };
    }
  }

  if (options?.compact) return compactGridPositions(positions);
  return positions;
}

/** @deprecated Alias de getGridPositions */
export const solveGridPositions = getGridPositions;

export function formatGridPositions(positions: Record<string, GridPos>): string {
  const lines = Object.entries(positions)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, pos]) => `  "${id}": { row: ${pos.row}, col: ${pos.col} },`);
  return `export const MCU_GRID_POSITIONS: Record<string, { row: number; col: number }> = {\n${lines.join("\n")}\n};`;
}
