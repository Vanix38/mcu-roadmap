// Vérif rapide : cocher Endgame sans rien d'autre → ses requis deviennent urgents et passent en tête
import assert from "node:assert/strict";
import data from "../src/data/mcu.json" assert { type: "json" };
import { McuDataSchema } from "../src/lib/mcu";
import { getMissingRequired, getNextAvailable, getUrgentIds } from "../src/lib/dependency-graph";
import { buildJourney } from "../src/lib/journey";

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
