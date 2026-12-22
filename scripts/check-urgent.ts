// Vérif rapide : cocher Endgame sans rien d'autre → ses requis deviennent urgents et passent en tête
import assert from "node:assert/strict";
import data from "../src/data/mcu.json" assert { type: "json" };
import { McuDataSchema } from "../src/lib/mcu";
import { getMissingRequired, getNextAvailable, getUrgentIds } from "../src/lib/dependency-graph";
import { buildJourney, planEvening } from "../src/lib/journey";
import type { McuItem } from "../src/lib/mcu";

const items = McuDataSchema.parse(data);
const checked = new Set(["avengers-endgame-2019"]);
const urgent = getUrgentIds(items, checked);
const missing = getMissingRequired(items, "avengers-endgame-2019", new Set());

assert.equal(urgent.size, missing.length, "urgents = requis transitifs manquants");
assert.ok(urgent.has("iron-man-2008"));
assert.ok(!urgent.has("avengers-endgame-2019"));
const next = getNextAvailable(items, checked, urgent);
assert.ok(next && urgent.has(next.id), "le prochain est un urgent");
const journey = buildJourney(items, checked, urgent);
assert.equal(journey.next?.id, next!.id);
// Cocher les requis vide la liste des urgents
assert.equal(getUrgentIds(items, new Set([...checked, ...missing.map((m) => m.id)])).size, 0);
console.log(`OK — ${urgent.size} urgents, prochain : ${next!.title}, dispo en tête : ${journey.available.slice(0, 3).map((i) => i.title).join(", ")}`);

// Mode soirée : remplissage glouton dans l'ordre, sans dépasser le budget
{
  const mk = (id: string, runtimeMin?: number) => ({ id, runtimeMin }) as unknown as McuItem;
  const picks = planEvening([mk("a", 130), mk("b", 50), mk("c"), mk("d", 60), mk("e", 40)], 120);
  assert.deepEqual(picks.map((p) => p.id), ["b", "d"]);
  console.log("OK — soirée 2 h :", picks.map((p) => p.id).join(", "));
}
