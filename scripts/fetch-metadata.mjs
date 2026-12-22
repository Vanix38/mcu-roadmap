/**
 * Durées + notes Rotten Tomatoes (Tomatometer critiques / Popcornmeter public).
 *
 * Sources :
 *   - Wikidata (via page Wikipédia EN) : ID Rotten Tomatoes (P1258), durée film (P2047), IMDb (P345)
 *   - TVmaze (via IMDb) : durée cumulée des épisodes d'une saison
 *   - rottentomatoes.com : scores (JSON embarqué dans la page)
 *
 * Usage :
 *   node scripts/fetch-metadata.mjs              # dry-run
 *   node scripts/fetch-metadata.mjs --apply      # écrit runtimeMin / rtCritics / rtAudience / rtPath
 *   node scripts/fetch-metadata.mjs --only=loki-s1-2021,iron-man-2008 --apply
 *
 * Les champs déjà renseignés à la main ne sont écrasés que si la source donne une valeur.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCU_JSON = path.join(__dirname, "..", "src", "data", "mcu.json");

const apply = process.argv.includes("--apply");
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const onlyIds = onlyArg ? new Set(onlyArg.slice(7).split(",")) : null;

const UA = "mcu-roadmap-metadata/1.0 (local-dev)";
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

/**
 * id (sans suffixe saison/année pour les séries) → page Wikipédia EN.
 * Les saisons sont déduites de `-sN-` dans l'id (1 par défaut pour une série).
 * Absents : contenus sans fiche RT (One-Shots, web-séries…), durée laissée telle quelle.
 */
const ENWIKI = {
  "iron-man-2008": "Iron Man (2008 film)",
  "the-incredible-hulk-2008": "The Incredible Hulk (film)",
  "iron-man-2-2010": "Iron Man 2",
  "thor-2011": "Thor (film)",
  "captain-america-the-first-avenger-2011": "Captain America: The First Avenger",
  "the-avengers-2012": "The Avengers (2012 film)",
  "iron-man-3-2013": "Iron Man 3",
  "thor-the-dark-world-2013": "Thor: The Dark World",
  "captain-america-the-winter-soldier-2014": "Captain America: The Winter Soldier",
  "guardians-of-the-galaxy-2014": "Guardians of the Galaxy (film)",
  "avengers-age-of-ultron-2015": "Avengers: Age of Ultron",
  "ant-man-2015": "Ant-Man (film)",
  "captain-america-civil-war-2016": "Captain America: Civil War",
  "doctor-strange-2016": "Doctor Strange (2016 film)",
  "guardians-of-the-galaxy-vol-2-2017": "Guardians of the Galaxy Vol. 2",
  "spider-man-homecoming-2017": "Spider-Man: Homecoming",
  "thor-ragnarok-2017": "Thor: Ragnarok",
  "black-panther-2018": "Black Panther (film)",
  "avengers-infinity-war-2018": "Avengers: Infinity War",
  "ant-man-and-the-wasp-2018": "Ant-Man and the Wasp",
  "captain-marvel-2019": "Captain Marvel (film)",
  "avengers-endgame-2019": "Avengers: Endgame",
  "spider-man-far-from-home-2019": "Spider-Man: Far From Home",
  "black-widow-2021": "Black Widow (2021 film)",
  "shang-chi-2021": "Shang-Chi and the Legend of the Ten Rings",
  "eternals-2021": "Eternals (film)",
  "spider-man-no-way-home-2021": "Spider-Man: No Way Home",
  "doctor-strange-mom-2022": "Doctor Strange in the Multiverse of Madness",
  "thor-love-and-thunder-2022": "Thor: Love and Thunder",
  "werewolf-by-night-2022": "Werewolf by Night (TV special)",
  "black-panther-wakanda-forever-2022": "Black Panther: Wakanda Forever",
  "gotg-holiday-special-2022": "The Guardians of the Galaxy Holiday Special",
  "ant-man-quantumania-2023": "Ant-Man and the Wasp: Quantumania",
  "guardians-of-the-galaxy-vol-3-2023": "Guardians of the Galaxy Vol. 3",
  "the-marvels-2023": "The Marvels",
  "deadpool-wolverine-2024": "Deadpool & Wolverine",
  "captain-america-brave-new-world-2025": "Captain America: Brave New World",
  "thunderbolts-2025": "Thunderbolts*",
  "fantastic-four-first-steps-2025": "The Fantastic Four: First Steps",
  "spider-man-brand-new-day-2026": "Spider-Man: Brand New Day",
  "avengers-doomsday-2026": "Avengers: Doomsday",
  "avengers-secret-wars-2027": "Avengers: Secret Wars",
  "x-men-2000": "X-Men (film)",
  "x2-2003": "X2 (film)",
  "x-men-last-stand-2006": "X-Men: The Last Stand",
  "x-men-origins-wolverine-2009": "X-Men Origins: Wolverine",
  "x-men-first-class-2011": "X-Men: First Class",
  "the-wolverine-2013": "The Wolverine (film)",
  "x-men-days-of-future-past-2014": "X-Men: Days of Future Past",
  "deadpool-2016": "Deadpool (film)",
  "x-men-apocalypse-2016": "X-Men: Apocalypse",
  "logan-2017": "Logan (film)",
  "deadpool-2-2018": "Deadpool 2",
  "x-men-dark-phoenix-2019": "Dark Phoenix (film)",
  "the-new-mutants-2020": "The New Mutants (film)",
  "spider-man-2002": "Spider-Man (2002 film)",
  "spider-man-2-2004": "Spider-Man 2",
  "spider-man-3-2007": "Spider-Man 3",
  "the-amazing-spider-man-2012": "The Amazing Spider-Man (film)",
  "the-amazing-spider-man-2-2014": "The Amazing Spider-Man 2",
  "venom-2018": "Venom (2018 film)",
  "venom-let-there-be-carnage-2021": "Venom: Let There Be Carnage",
  "morbius-2022": "Morbius (film)",
  "madame-web-2024": "Madame Web (film)",
  "venom-the-last-dance-2024": "Venom: The Last Dance",
  "kraven-the-hunter-2024": "Kraven the Hunter (film)",
  "spider-man-into-the-spider-verse-2018": "Spider-Man: Into the Spider-Verse",
  "spider-man-across-the-spider-verse-2023": "Spider-Man: Across the Spider-Verse",
  "spider-man-beyond-the-spider-verse-2027": "Spider-Man: Beyond the Spider-Verse",
  "fantastic-four-2005": "Fantastic Four (2005 film)",
  "fantastic-four-rise-of-the-silver-surfer-2007": "Fantastic Four: Rise of the Silver Surfer",
  "fant4stic-2015": "Fantastic Four (2015 film)",
  "blade-1998": "Blade (1998 film)",
  "blade-ii-2002": "Blade II",
  "blade-trinity-2004": "Blade: Trinity",
  "daredevil-2003": "Daredevil (film)",
  "elektra-2005": "Elektra (2005 film)",
  "the-punisher-1989": "The Punisher (1989 film)",
  "ghost-rider-2007": "Ghost Rider (2007 film)",
  "ghost-rider-spirit-of-vengeance-2012": "Ghost Rider: Spirit of Vengeance",
  "hulk-2003": "Hulk (film)",
  "howard-the-duck-1986": "Howard the Duck (film)",
  "the-punisher-2004": "The Punisher (2004 film)",
  // Séries : clé = id sans `-sN-AAAA` / sans année
  wandavision: "WandaVision",
  "falcon-winter-soldier": "The Falcon and the Winter Soldier",
  loki: "Loki (TV series)",
  "what-if": "What If...? (TV series)",
  hawkeye: "Hawkeye (miniseries)",
  "moon-knight": "Moon Knight (miniseries)",
  "ms-marvel": "Ms. Marvel (miniseries)",
  "i-am-groot": "I Am Groot",
  "she-hulk": "She-Hulk: Attorney at Law",
  "secret-invasion": "Secret Invasion (miniseries)",
  echo: "Echo (miniseries)",
  "agatha-all-along": "Agatha All Along",
  "your-friendly-neighborhood-spiderman": "Your Friendly Neighborhood Spider-Man",
  "daredevil-born-again": "Daredevil: Born Again",
  ironheart: "Ironheart (miniseries)",
  "eyes-of-wakanda": "Eyes of Wakanda",
  "marvel-zombies": "Marvel Zombies (TV series)",
  "wonder-man": "Wonder Man (TV series)",
  "vision-quest": "VisionQuest",
  "x-men-97": "X-Men '97",
  "spider-noir": "Spider-Noir",
  daredevil: "Daredevil (TV series)",
  "jessica-jones": "Jessica Jones (TV series)",
  "luke-cage": "Luke Cage (TV series)",
  "iron-fist": "Iron Fist (TV series)",
  "the-defenders": "The Defenders (miniseries)",
  "the-punisher": "The Punisher (TV series)",
  "agents-of-shield": "Agents of S.H.I.E.L.D.",
  "agent-carter": "Agent Carter (TV series)",
  inhumans: "Inhumans (TV series)",
  "cloak-and-dagger": "Cloak & Dagger (TV series)",
  runaways: "Runaways (TV series)",
  legion: "Legion (TV series)",
  "the-gifted": "The Gifted (American TV series)",
  "blade-the-series": "Blade: The Series",
  helstrom: "Helstrom (TV series)",
  "x-men-tas": "X-Men: The Animated Series",
  modok: "M.O.D.O.K. (TV series)",
  "hit-monkey": "Hit-Monkey (TV series)",
  "moon-girl": "Moon Girl and Devil Dinosaur",
};

/** ID Rotten Tomatoes quand Wikidata ne l'a pas (clé ENWIKI) */
const RT_OVERRIDES = {
  "your-friendly-neighborhood-spiderman": "tv/your_friendly_neighborhood_spider_man",
};

/** Clé ENWIKI + numéro de saison d'un item */
function resolveKey(item) {
  if (ENWIKI[item.id]) return { key: item.id, season: null };
  const season = item.id.match(/-s(\d+)-\d{4}$/);
  const base = item.id.replace(/-s\d+-\d{4}$/, "").replace(/-\d{4}$/, "");
  if (item.type === "series" && ENWIKI[base]) {
    return { key: base, season: season ? Number(season[1]) : 1 };
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, headers = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, ...headers } });
    if (res.status === 429) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    if (!res.ok) return null;
    return res.json();
  }
  return null;
}

/** enwiki titles → { rtId, durationMin, imdb } via Wikidata (par lots de 50) */
async function fetchWikidata(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const url =
      "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks" +
      `&sites=enwiki&redirects=yes&sitefilter=enwiki&titles=${encodeURIComponent(batch.join("|"))}`;
    const data = await getJson(url);
    for (const entity of Object.values(data?.entities ?? {})) {
      const title = entity.sitelinks?.enwiki?.title;
      if (!title) continue;
      const claim = (p) => entity.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;
      const duration = claim("P2047");
      // P2047 : unité minute (Q7727) attendue ; heure (Q25235) convertie
      let durationMin = null;
      if (duration?.amount) {
        const amount = Number(duration.amount);
        durationMin = duration.unit?.endsWith("Q25235") ? Math.round(amount * 60) : Math.round(amount);
      }
      out.set(title, { rtId: claim("P1258") ?? null, durationMin, imdb: claim("P345") ?? null });
    }
    // Wikidata normalise / suit les redirections : rattacher les titres demandés
    for (const n of [...(data?.normalized ?? []), ...(data?.redirects ?? [])]) {
      if (out.has(n.to) && !out.has(n.from)) out.set(n.from, out.get(n.to));
    }
  }
  return out;
}

/** Durée cumulée (min) de chaque saison via TVmaze */
const tvmazeCache = new Map();
async function fetchSeasonRuntimes(imdb) {
  if (tvmazeCache.has(imdb)) return tvmazeCache.get(imdb);
  const show = await getJson(`https://api.tvmaze.com/lookup/shows?imdb=${imdb}`);
  let seasons = null;
  if (show?.id) {
    const episodes = await getJson(`https://api.tvmaze.com/shows/${show.id}/episodes`);
    seasons = new Map();
    for (const ep of episodes ?? []) {
      const minutes = ep.runtime ?? show.averageRuntime ?? 0;
      seasons.set(ep.season, (seasons.get(ep.season) ?? 0) + minutes);
    }
  }
  tvmazeCache.set(imdb, seasons);
  await sleep(300);
  return seasons;
}

const percent = (s) => {
  const n = Number.parseInt(String(s ?? "").replace("%", ""), 10);
  return Number.isFinite(n) ? n : null;
};

/** Scores RT : { critics, audience } ou null si la page n'existe pas */
async function fetchRtScores(rtPath) {
  const res = await fetch(`https://www.rottentomatoes.com/${rtPath}`, {
    headers: { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9" },
  });
  await sleep(1200); // poli : ~1 requête/s
  if (!res.ok) return null;
  const html = await res.text();
  const critics = html.match(/"criticsScore":\{[^}]*?"scorePercent":"(\d+)%"/);
  const audience = html.match(/"audienceScore":\{[^}]*?"scorePercent":"(\d+)%"/);
  return { critics: percent(critics?.[1]), audience: percent(audience?.[1]) };
}

async function main() {
  const items = JSON.parse(fs.readFileSync(MCU_JSON, "utf8"));
  const targets = items.filter((item) => !onlyIds || onlyIds.has(item.id));

  const resolved = new Map(targets.map((item) => [item.id, resolveKey(item)]));
  const titles = [...new Set([...resolved.values()].filter(Boolean).map((r) => ENWIKI[r.key]))];
  const wikidata = await fetchWikidata(titles);

  const report = { updated: 0, noSource: [], noWikidata: [], noRt: [], noRuntime: [] };

  for (const item of targets) {
    const ref = resolved.get(item.id);
    if (!ref) {
      report.noSource.push(item.id);
      continue;
    }
    const wd = wikidata.get(ENWIKI[ref.key]);
    if (!wd) {
      report.noWikidata.push(`${item.id} (${ENWIKI[ref.key]})`);
      continue;
    }

    const next = {};
    // Pas encore sorti : TVmaze ne liste qu'une partie des épisodes → durée fausse
    const released = item.releaseDate <= new Date().toISOString().slice(0, 10);
    // Durée : film → Wikidata ; série → somme des épisodes de la saison (TVmaze)
    if (!released) {
      // durée inconnue tant que le titre n'est pas sorti
    } else if (ref.season === null) {
      if (wd.durationMin) next.runtimeMin = wd.durationMin;
    } else if (wd.imdb) {
      const seasons = await fetchSeasonRuntimes(wd.imdb);
      const minutes = seasons?.get(ref.season);
      if (minutes) next.runtimeMin = minutes;
    }
    if (!next.runtimeMin && !item.runtimeMin) report.noRuntime.push(item.id);

    // RT : saison → /sNN, avec repli sur la page série
    const rtId = RT_OVERRIDES[ref.key] ?? wd.rtId;
    if (rtId) {
      const candidates =
        ref.season === null
          ? [rtId]
          : [`${rtId}/s${String(ref.season).padStart(2, "0")}`, ...(ref.season === 1 ? [rtId] : [])];
      for (const rtPath of candidates) {
        const scores = await fetchRtScores(rtPath);
        if (scores && (scores.critics !== null || scores.audience !== null)) {
          next.rtPath = rtPath;
          next.rtCritics = scores.critics;
          next.rtAudience = scores.audience;
          break;
        }
      }
    }
    if (!next.rtPath) report.noRt.push(`${item.id} (${rtId ?? "pas d'ID RT"})`);

    const changed = Object.entries(next).some(([k, v]) => item[k] !== v);
    if (changed) {
      report.updated += 1;
      console.log(
        `${item.id}: ${next.runtimeMin ?? item.runtimeMin ?? "?"} min | RT ${next.rtCritics ?? "–"}% / ${next.rtAudience ?? "–"}% ${next.rtPath ?? ""}`,
      );
      Object.assign(item, next);
    }
  }

  console.log("\n--- Résumé ---");
  console.log(`Mis à jour : ${report.updated}`);
  for (const [label, list] of [
    ["Sans source (hors mapping)", report.noSource],
    ["Introuvable sur Wikidata", report.noWikidata],
    ["Sans note RT", report.noRt],
    ["Sans durée", report.noRuntime],
  ]) {
    if (list.length) console.log(`${label} (${list.length}) : ${list.join(", ")}`);
  }

  if (apply) {
    fs.writeFileSync(MCU_JSON, `${JSON.stringify(items, null, 2)}\n`);
    console.log("\nÉcrit →", path.relative(process.cwd(), MCU_JSON));
  } else {
    console.log("\nDry-run. Relancer avec --apply pour écrire.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
