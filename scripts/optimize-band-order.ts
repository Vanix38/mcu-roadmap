/**
 * Cherche l'ordre des bandes (TRACK_BANDS) qui minimise les croisements du graphe.
 * Usage : npx tsx scripts/optimize-band-order.ts [--quick]
 * Évalue chaque permutation avec les réglages réels du graphe (par univers).
 */
import data from "../src/data/mcu.json" assert { type: "json" };
import { McuDataSchema } from "../src/lib/mcu";
import { buildCollapsedLayout } from "../src/lib/collapsed-layout";
import { measureCrossings, type CrossingStats } from "../src/lib/crossing-cost";
import { TRACK_BANDS } from "../src/lib/layout-solver";
import { filterByUniverse, UNIVERSES, type UniverseId } from "../src/lib/universe";

const items = McuDataSchema.parse(data);
// shortcut: on réordonne le tableau exporté en place (script seulement), plutôt que
// d'ajouter une option d'ordre à toute la chaîne de layout.
const bands = TRACK_BANDS as { label: string; tracks: readonly string[] }[];
const original = [...bands];

/** Poids par univers (mêmes que optimize-track-order) */
const UNIVERSE_WEIGHT: Record<UniverseId, number> = {
  mcu: 3, all: 3, fox: 1, sony: 1, tv: 1, legacy: 0.5,
};
const universeItems = new Map(UNIVERSES.map((u) => [u, filterByUniverse(items, u)]));

function measure(universe: UniverseId): CrossingStats {
  // Mêmes options que RoadmapTree
  return measureCrossings(
    buildCollapsedLayout(universeItems.get(universe)!, {
      compact: universe !== "all",
      collapseMovies: universe !== "fox" && universe !== "sony",
      collapseSeries: universe !== "tv",
    }),
  );
}

function evaluate(order: number[]) {
  bands.splice(0, bands.length, ...order.map((i) => original[i]));
  let score = 0;
  const per: Partial<Record<UniverseId, CrossingStats>> = {};
  for (const u of UNIVERSES) {
    const s = measure(u);
    per[u] = s;
    score += s.cost * UNIVERSE_WEIGHT[u];
  }
  return { score, per };
}

const t0 = Date.now();
const base = evaluate(original.map((_, i) => i));
console.log(`Évaluation : ${Date.now() - t0} ms — score actuel ${base.score.toFixed(1)}`);
if (process.argv.includes("--quick")) process.exit(0);

function* permutations(list: number[]): Generator<number[]> {
  if (list.length <= 1) {
    yield list;
    return;
  }
  for (let i = 0; i < list.length; i += 1) {
    const rest = [...list.slice(0, i), ...list.slice(i + 1)];
    for (const perm of permutations(rest)) yield [list[i], ...perm];
  }
}

// 1) Ordre des bandes : recherche exhaustive
let best = { order: original.map((_, i) => i), score: base.score };
let tested = 0;
for (const order of permutations(original.map((_, i) => i))) {
  const { score } = evaluate(order);
  tested += 1;
  if (score < best.score - 1e-9) best = { order, score };
}
console.log(`Ordres testés : ${tested} — meilleur score ${best.score.toFixed(1)}`);
const bestBands = best.order.map((i) => ({ ...original[i] }));

// 2) Ordre des pistes dans chaque bande : échanges successifs tant que ça améliore
function evalBands(candidate: typeof bestBands) {
  bands.splice(0, bands.length, ...candidate);
  let score = 0;
  for (const u of UNIVERSES) score += measure(u).cost * UNIVERSE_WEIGHT[u];
  return score;
}
let current = bestBands.map((b) => ({ ...b, tracks: [...b.tracks] }));
let currentScore = evalBands(current);
let improved = true;
while (improved) {
  improved = false;
  for (let b = 0; b < current.length; b += 1) {
    const tracks = current[b].tracks as string[];
    for (let i = 0; i < tracks.length; i += 1) {
      for (let j = i + 1; j < tracks.length; j += 1) {
        const next = current.map((band) => ({ ...band, tracks: [...band.tracks] }));
        const t = next[b].tracks as string[];
        [t[i], t[j]] = [t[j], t[i]];
        const score = evalBands(next);
        if (score < currentScore - 1e-9) {
          current = next;
          currentScore = score;
          improved = true;
        }
      }
    }
  }
}
console.log(`Après ordre des pistes : score ${currentScore.toFixed(1)} (départ ${base.score.toFixed(1)})`);

// Résumé par univers
bands.splice(0, bands.length, ...current);
for (const u of UNIVERSES) {
  const s = measure(u);
  console.log(
    `  ${u.padEnd(6)} nécessaires ${s.required} / mixtes ${s.mixed} / optionnels ${s.optional} — coût ${s.cost.toFixed(1)} (avant ${base.per[u]!.cost.toFixed(1)}, croisements avant ${base.per[u]!.required}/${base.per[u]!.mixed}/${base.per[u]!.optional})`,
  );
}
console.log("\nTRACK_BANDS proposé :");
for (const band of current) {
  console.log(`  { label: ${JSON.stringify(band.label)}, tracks: ${JSON.stringify(band.tracks)} },`);
}
