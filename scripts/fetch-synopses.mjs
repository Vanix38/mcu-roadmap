/**
 * Récupère les synopsis (FR privilégié) et les écrit dans mcu.json.
 *
 * Sources :
 *   1. Wikipédia FR (section Synopsis / Intrigue)
 *   2. MCU Wiki / Marvel Database (section Synopsis, EN) en secours
 *
 * Usage :
 *   node scripts/fetch-synopses.mjs                 # dry-run
 *   node scripts/fetch-synopses.mjs --apply         # écrit les manquants
 *   node scripts/fetch-synopses.mjs --apply --force # écrase les existants
 *   node scripts/fetch-synopses.mjs --only=iron-man-2008 --apply
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const MCU_JSON = path.join(ROOT, "src", "data", "mcu.json");

const WIKI_FR = "https://fr.wikipedia.org/w/api.php";
const WIKI_EN = "https://en.wikipedia.org/w/api.php";
const MCU_WIKI = "https://marvelcinematicuniverse.fandom.com/api.php";
const MARVEL_DB = "https://marvel.fandom.com/api.php";

const apply = process.argv.includes("--apply");
const force = process.argv.includes("--force");
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const onlyIds = onlyArg
  ? new Set(onlyArg.slice("--only=".length).split(",").filter(Boolean))
  : null;

const UA =
  "mcu-roadmap-synopses/1.0 (local-dev; https://github.com/Vanix38/mcu-roadmap)";

/** id → page Wikipédia FR exacte */
const WIKI_FR_OVERRIDES = {
  "iron-man-2008": "Iron Man (film, 2008)",
  "iron-man-2-2010": "Iron Man 2",
  "iron-man-3-2013": "Iron Man 3",
  "the-incredible-hulk-2008": "L'Incroyable Hulk (film)",
  "thor-2011": "Thor (film)",
  "thor-the-dark-world-2013": "Thor : Le Monde des ténèbres",
  "thor-ragnarok-2017": "Thor : Ragnarok",
  "thor-love-and-thunder-2022": "Thor: Love and Thunder",
  "captain-america-the-first-avenger-2011": "Captain America: First Avenger",
  "captain-america-the-winter-soldier-2014": "Captain America : Le Soldat de l'hiver",
  "captain-america-civil-war-2016": "Captain America: Civil War",
  "captain-america-brave-new-world-2025": "Captain America: Brave New World",
  "the-avengers-2012": "Avengers (film)",
  "avengers-age-of-ultron-2015": "Avengers : L'Ère d'Ultron",
  "avengers-infinity-war-2018": "Avengers: Infinity War",
  "avengers-endgame-2019": "Avengers: Endgame",
  "guardians-of-the-galaxy-2014": "Les Gardiens de la Galaxie (film)",
  "guardians-of-the-galaxy-vol-2-2017": "Les Gardiens de la Galaxie Vol. 2",
  "guardians-of-the-galaxy-vol-3-2023": "Les Gardiens de la Galaxie Vol. 3",
  "ant-man-2015": "Ant-Man",
  "ant-man-and-the-wasp-2018": "Ant-Man et la Guêpe",
  "ant-man-quantumania-2023": "Ant-Man et la Guêpe : Quantumania",
  "doctor-strange-2016": "Doctor Strange",
  "doctor-strange-mom-2022": "Doctor Strange in the Multiverse of Madness",
  "black-panther-2018": "Black Panther (film)",
  "black-panther-wakanda-forever-2022": "Black Panther: Wakanda Forever",
  "black-widow-2021": "Black Widow (film, 2021)",
  "captain-marvel-2019": "Captain Marvel (film)",
  "the-marvels-2023": "The Marvels",
  "spider-man-homecoming-2017": "Spider-Man: Homecoming",
  "spider-man-far-from-home-2019": "Spider-Man: Far From Home",
  "spider-man-no-way-home-2021": "Spider-Man: No Way Home",
  "shang-chi-2021": "Shang-Chi et la Légende des Dix Anneaux",
  "eternals-2021": "Les Éternels (film)",
  "wandavision-2021": "WandaVision",
  "falcon-winter-soldier-2021": "Falcon et le Soldat de l'Hiver",
  "loki-s1-2021": "Loki (série télévisée)",
  "loki-s2-2023": "Loki (série télévisée)",
  "what-if-s1-2021": "What If...?",
  "hawkeye-2021": "Hawkeye (série télévisée)",
  "moon-knight-2022": "Moon Knight (série télévisée)",
  "ms-marvel-2022": "Ms. Marvel (série télévisée)",
  "she-hulk-2022": "She-Hulk : Avocate",
  "secret-invasion-2023": "Secret Invasion",
  "echo-2024": "Echo (série télévisée)",
  "agatha-all-along-2024": "Agatha All Along",
  "deadpool-wolverine-2024": "Deadpool & Wolverine",
  "deadpool-2016": "Deadpool (film)",
  "deadpool-2-2018": "Deadpool 2",
  "logan-2017": "Logan (film)",
  "x-men-2000": "X-Men (film)",
  "x2-2003": "X-Men 2",
  "x-men-last-stand-2006": "X-Men : L'Affrontement final",
  "x-men-first-class-2011": "X-Men : Le Commencement",
  "x-men-days-of-future-past-2014": "X-Men: Days of Future Past",
  "x-men-apocalypse-2016": "X-Men: Apocalypse",
  "x-men-dark-phoenix-2019": "X-Men: Dark Phoenix",
  "spider-man-2002": "Spider-Man (film, 2002)",
  "spider-man-2-2004": "Spider-Man 2",
  "spider-man-3-2007": "Spider-Man 3",
  "the-amazing-spider-man-2012": "The Amazing Spider-Man",
  "the-amazing-spider-man-2-2014": "The Amazing Spider-Man : Le Destin d'un héros",
  "venom-2018": "Venom (film, 2018)",
  "venom-let-there-be-carnage-2021": "Venom: Let There Be Carnage",
  "spider-man-into-the-spider-verse-2018": "Spider-Man: New Generation",
  "spider-man-across-the-spider-verse-2023": "Spider-Man: Across the Spider-Verse",
  "spider-man-2002": "Spider-Man (film, 2002)",
  "venom-the-last-dance-2024": "Venom: The Last Dance",
  "fant4stic-2015": "Les Quatre Fantastiques (film, 2015)",
  "x-men-origins-wolverine-2009": "X-Men Origins: Wolverine",
  "the-wolverine-2013": "Wolverine : Le Combat de l'immortel",
  "blade-ii-2002": "Blade 2",
  "blade-trinity-2004": "Blade: Trinity",
  "ghost-rider-spirit-of-vengeance-2012": "Ghost Rider 2 : L'Esprit de vengeance",
  "daredevil-s1-2015": "Daredevil (série télévisée)",
  "daredevil-s2-2016": "Daredevil (série télévisée)",
  "daredevil-s3-2018": "Daredevil (série télévisée)",
  "daredevil-born-again-s1-2025": "Daredevil: Born Again",
  "daredevil-born-again-s2-2026": "Daredevil: Born Again",
  "jessica-jones-s1-2015": "Jessica Jones (série télévisée)",
  "luke-cage-s1-2016": "Luke Cage (série télévisée)",
  "the-punisher-s1-2017": "The Punisher (série télévisée)",
  "agents-of-shield-s1-2013": "Agents of S.H.I.E.L.D.",
  "i-am-groot-2022": "I Am Groot",
  "i-am-groot-s2-2023": "I Am Groot",
  "what-if-s2-2023": "What If...?",
  "what-if-s3-2024": "What If...?",
  "thunderbolts-2025": "Thunderbolts*",
  "eyes-of-wakanda-2025": "Eyes of Wakanda",
  "your-friendly-neighborhood-spiderman-s1-2025":
    "Your Friendly Neighborhood Spider-Man",
  "x-men-97-s1-2024": "X-Men '97",
  "x-men-97-s2-2026": "X-Men '97",
  "the-consultant-2011": "Le Consultant (court métrage)",
  "all-hail-the-king-2014": "All Hail the King",
  "team-thor-2016": "Team Thor",
  "team-thor-part-2-2017": "Team Thor: Part 2",
  "team-darryl-2018": "Team Darryl",
  "blade-1998": "Blade (film)",
  "hulk-2003": "Hulk (film)",
};

/** Prefer Fandom EN when FR pages are missing / unreliable */
const FANDOM_FIRST = new Set([
  "i-am-groot-2022",
  "i-am-groot-s2-2023",
  "what-if-s2-2023",
  "what-if-s3-2024",
  "thunderbolts-2025",
  "eyes-of-wakanda-2025",
  "your-friendly-neighborhood-spiderman-s1-2025",
  "marvel-zombies-2025",
  "vision-quest-2026",
  "avengers-doomsday-2026",
  "avengers-secret-wars-2027",
  "spider-man-brand-new-day-2026",
  "spider-noir-2026",
  "spider-man-beyond-the-spider-verse-2027",
  "punisher-one-last-kill-2026",
  "daredevil-born-again-s1-2025",
  "daredevil-born-again-s2-2026",
  "x-men-97-s1-2024",
  "x-men-97-s2-2026",
  "the-consultant-2011",
  "a-funny-thing-happened-2011",
  "item-47-2012",
  "agent-carter-one-shot-2013",
  "all-hail-the-king-2014",
  "team-thor-2016",
  "team-thor-part-2-2017",
  "team-darryl-2018",
  "black-widow-2021",
  "eternals-2021",
  "fantastic-four-first-steps-2025",
  "spider-man-2002",
  "avengers-secret-wars-2027",
]);

/** Pages Fandom (même mapping que fetch-mcu-posters) — extrait succinct */
const FANDOM_OVERRIDES = {
  "iron-man-2008": "Iron Man (film)",
  "iron-man-2-2010": "Iron Man 2",
  "iron-man-3-2013": "Iron Man 3",
  "the-incredible-hulk-2008": "The Incredible Hulk",
  "thor-2011": "Thor (film)",
  "thor-the-dark-world-2013": "Thor: The Dark World",
  "thor-ragnarok-2017": "Thor: Ragnarok",
  "thor-love-and-thunder-2022": "Thor: Love and Thunder",
  "captain-america-the-first-avenger-2011": "Captain America: The First Avenger",
  "captain-america-the-winter-soldier-2014": "Captain America: The Winter Soldier",
  "captain-america-civil-war-2016": "Captain America: Civil War",
  "captain-america-brave-new-world-2025": "Captain America: Brave New World",
  "the-avengers-2012": "The Avengers",
  "avengers-age-of-ultron-2015": "Avengers: Age of Ultron",
  "avengers-infinity-war-2018": "Avengers: Infinity War",
  "avengers-endgame-2019": "Avengers: Endgame",
  "avengers-doomsday-2026": "Avengers: Doomsday",
  "avengers-secret-wars-2027": "Avengers: Secret Wars",
  "guardians-of-the-galaxy-2014": "Guardians of the Galaxy",
  "guardians-of-the-galaxy-vol-2-2017": "Guardians of the Galaxy Vol. 2",
  "guardians-of-the-galaxy-vol-3-2023": "Guardians of the Galaxy Vol. 3",
  "gotg-holiday-special-2022": "The Guardians of the Galaxy Holiday Special",
  "ant-man-2015": "Ant-Man (film)",
  "ant-man-and-the-wasp-2018": "Ant-Man and the Wasp",
  "ant-man-quantumania-2023": "Ant-Man and the Wasp: Quantumania",
  "doctor-strange-2016": "Doctor Strange (film)",
  "doctor-strange-mom-2022": "Doctor Strange in the Multiverse of Madness",
  "black-panther-2018": "Black Panther (film)",
  "black-panther-wakanda-forever-2022": "Black Panther: Wakanda Forever",
  "black-widow-2021": "Black Widow (film)",
  "captain-marvel-2019": "Captain Marvel (film)",
  "the-marvels-2023": "The Marvels",
  "spider-man-homecoming-2017": "Spider-Man: Homecoming",
  "spider-man-far-from-home-2019": "Spider-Man: Far From Home",
  "spider-man-no-way-home-2021": "Spider-Man: No Way Home",
  "spider-man-brand-new-day-2026": "Spider-Man: Brand New Day",
  "shang-chi-2021": "Shang-Chi and the Legend of the Ten Rings",
  "eternals-2021": "Eternals (film)",
  "wandavision-2021": "WandaVision",
  "falcon-winter-soldier-2021": "The Falcon and the Winter Soldier",
  "loki-s1-2021": "Loki (TV series)",
  "loki-s2-2023": "Loki (TV series)/Season Two",
  "what-if-s1-2021": "What If...?",
  "what-if-s2-2023": "What If...?/Season Two",
  "what-if-s3-2024": "What If...?/Season Three",
  "hawkeye-2021": "Hawkeye (TV series)",
  "moon-knight-2022": "Moon Knight (TV series)",
  "ms-marvel-2022": "Ms. Marvel (TV series)",
  "she-hulk-2022": "She-Hulk: Attorney at Law",
  "secret-invasion-2023": "Secret Invasion (TV series)",
  "echo-2024": "Echo (TV series)",
  "agatha-all-along-2024": "Agatha All Along",
  "ironheart-2025": "Ironheart (TV series)",
  "daredevil-born-again-s1-2025": "Daredevil: Born Again",
  "daredevil-born-again-s2-2026": "Daredevil: Born Again/Season Two",
  "eyes-of-wakanda-2025": "Eyes of Wakanda",
  "marvel-zombies-2025": "Marvel Zombies",
  "wonder-man-2026": "Wonder Man (TV series)",
  "vision-quest-2026": "VisionQuest",
  "your-friendly-neighborhood-spiderman-s1-2025":
    "Your Friendly Neighborhood Spider-Man",
  "i-am-groot-2022": "I Am Groot",
  "i-am-groot-s2-2023": "I Am Groot/Season Two",
  "werewolf-by-night-2022": "Werewolf by Night (TV special)",
  "thunderbolts-2025": "Thunderbolts*",
  "fantastic-four-first-steps-2025": "The Fantastic Four: First Steps",
  "deadpool-wolverine-2024": "Deadpool & Wolverine",
  "the-consultant-2011": "Marvel One-Shot: The Consultant",
  "a-funny-thing-happened-2011":
    "Marvel One-Shot: A Funny Thing Happened on the Way to Thor's Hammer",
  "item-47-2012": "Marvel One-Shot: Item 47",
  "agent-carter-one-shot-2013": "Marvel One-Shot: Agent Carter",
  "all-hail-the-king-2014": "Marvel One-Shot: All Hail the King",
  "team-thor-2016": "Marvel One-Shot: Team Thor: Part 1",
  "team-thor-part-2-2017": "Marvel One-Shot: Team Thor: Part 2",
  "team-darryl-2018": "Marvel One-Shot: Team Darryl",
  "x-men-2000": "X-Men (film)",
  "x2-2003": "X2",
  "x-men-last-stand-2006": "X-Men: The Last Stand",
  "x-men-origins-wolverine-2009": "X-Men Origins: Wolverine",
  "x-men-first-class-2011": "X-Men: First Class",
  "the-wolverine-2013": "The Wolverine",
  "x-men-days-of-future-past-2014": "X-Men: Days of Future Past",
  "deadpool-2016": "Deadpool (film)",
  "x-men-apocalypse-2016": "X-Men: Apocalypse",
  "logan-2017": "Logan (film)",
  "deadpool-2-2018": "Deadpool 2",
  "x-men-dark-phoenix-2019": "Dark Phoenix (film)",
  "the-new-mutants-2020": "The New Mutants (film)",
  "x-men-97-s1-2024": "X-Men '97",
  "spider-man-2002": "Spider-Man (2002 film)",
  "spider-man-2-2004": "Spider-Man 2 (film)",
  "spider-man-3-2007": "Spider-Man 3 (film)",
  "the-amazing-spider-man-2012": "The Amazing Spider-Man (2012 film)",
  "the-amazing-spider-man-2-2014": "The Amazing Spider-Man 2 (film)",
  "venom-2018": "Venom (film)",
  "venom-let-there-be-carnage-2021": "Venom: Let There Be Carnage",
  "morbius-2022": "Morbius (film)",
  "madame-web-2024": "Madame Web (film)",
  "venom-the-last-dance-2024": "Venom: The Last Dance",
  "kraven-the-hunter-2024": "Kraven the Hunter (film)",
  "spider-man-into-the-spider-verse-2018": "Spider-Man: Into the Spider-Verse",
  "spider-man-across-the-spider-verse-2023":
    "Spider-Man: Across the Spider-Verse",
  "fantastic-four-2005": "Fantastic Four (2005 film)",
  "fantastic-four-rise-of-the-silver-surfer-2007":
    "Fantastic Four: Rise of the Silver Surfer",
  "fant4stic-2015": "Fantastic Four (2015 film)",
  "daredevil-s1-2015": "Marvel's Daredevil",
  "daredevil-s2-2016": "Marvel's Daredevil",
  "daredevil-s3-2018": "Marvel's Daredevil",
  "jessica-jones-s1-2015": "Marvel's Jessica Jones",
  "jessica-jones-s2-2018": "Marvel's Jessica Jones",
  "jessica-jones-s3-2019": "Marvel's Jessica Jones",
  "luke-cage-s1-2016": "Marvel's Luke Cage",
  "luke-cage-s2-2018": "Marvel's Luke Cage",
  "iron-fist-s1-2017": "Marvel's Iron Fist",
  "iron-fist-s2-2018": "Marvel's Iron Fist",
  "the-defenders-2017": "Marvel's The Defenders",
  "the-punisher-s1-2017": "Marvel's The Punisher",
  "the-punisher-s2-2019": "Marvel's The Punisher",
  "agents-of-shield-s1-2013": "Marvel's Agents of S.H.I.E.L.D.",
  "agents-of-shield-s2-2014": "Marvel's Agents of S.H.I.E.L.D.",
  "agents-of-shield-s3-2015": "Marvel's Agents of S.H.I.E.L.D.",
  "agents-of-shield-s4-2016": "Marvel's Agents of S.H.I.E.L.D.",
  "agents-of-shield-s5-2017": "Marvel's Agents of S.H.I.E.L.D.",
  "agents-of-shield-s6-2019": "Marvel's Agents of S.H.I.E.L.D.",
  "agents-of-shield-s7-2020": "Marvel's Agents of S.H.I.E.L.D.",
  "agent-carter-s1-2015": "Marvel's Agent Carter",
  "agent-carter-s2-2016": "Marvel's Agent Carter",
  "blade-1998": "Blade (film)",
  "blade-ii-2002": "Blade II",
  "blade-trinity-2004": "Blade: Trinity",
  "daredevil-2003": "Daredevil (film)",
  "elektra-2005": "Elektra (film)",
  "ghost-rider-2007": "Ghost Rider (film)",
  "ghost-rider-spirit-of-vengeance-2012": "Ghost Rider: Spirit of Vengeance",
  "hulk-2003": "Hulk (film)",
  "the-punisher-2004": "The Punisher (2004 film)",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastCallAt = 0;

async function wikiFetch(apiBase, params, gapMs = 900) {
  const elapsed = Date.now() - lastCallAt;
  if (elapsed < gapMs) await sleep(gapMs - elapsed);
  lastCallAt = Date.now();

  const url = new URL(apiBase);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, {
      headers: {
        "User-Agent": UA,
        Accept: "application/json",
        "Api-User-Agent": UA,
      },
    });
    const text = await res.text();
    if (res.status === 429 || /too many requests/i.test(text)) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} ${apiBase}`);
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`JSON invalide: ${text.slice(0, 120)}`);
    }
  }
  throw new Error(`Rate limit: ${apiBase}`);
}

function htmlToPlain(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/\[\s*modifier[^\]]*\]/gi, "")
    .replace(/\[\s*\d+\s*\]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s\u00a0]*(Synopsis|Intrigue|Plot)[\s\u00a0]+/i, "")
    .trim();
}

function wikitextToPlain(wt) {
  return wt
    .replace(/^==+[^=]+==+\s*/m, "")
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeSynopsis(text, maxLen = 700) {
  if (!text) return "";
  let s = text
    .replace(/^[\s\u00a0]*(Synopsis|Intrigue|Plot)[\s\u00a0]+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (/^to be added\.?$/i.test(s) || /^tba\.?$/i.test(s)) return "";
  if (s.length < 40) return "";
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return (lastStop > 200 ? cut.slice(0, lastStop + 1) : `${cut.trim()}…`).trim();
}

function searchQuery(item) {
  const year = item.releaseDate.slice(0, 4);
  if (item.type === "series") return `${item.title} série ${year}`;
  if (item.type === "special") return `${item.title} ${year}`;
  return `${item.title} film ${year}`;
}

function isWeakWikiPage(title) {
  return /liste des|box-office|phase \d|série de films|serie de films|univers cinématographique|franchise/i.test(
    title,
  );
}

async function synopsisFromWikiFr(item) {
  let page = WIKI_FR_OVERRIDES[item.id] ?? null;
  if (!page) {
    const data = await wikiFetch(WIKI_FR, {
      action: "query",
      list: "search",
      srsearch: searchQuery(item),
      srlimit: 8,
    });
    const hits = (data.query?.search ?? []).filter((h) => !isWeakWikiPage(h.title));
    page =
      hits.find((h) =>
        /film|série|serie|télévisée|televisee|spécial|special|court métrage|téléfilm|telefilm/i.test(
          h.title,
        ),
      )?.title ?? hits[0]?.title ?? null;
  }
  if (!page || isWeakWikiPage(page)) return null;

  // Évite les homonymes (ex. VisionQuest sport vs Vision Quest MCU)
  const titleTokens = item.title
    .toLowerCase()
    .replace(/[^a-z0-9àâäéèêëïîôùûüç\s]/gi, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !/^(the|les|des|une|and|film|série|serie)$/i.test(t));
  const pageTokens = new Set(
    page
      .toLowerCase()
      .replace(/[^a-z0-9àâäéèêëïîôùûüç\s]/gi, " ")
      .split(/\s+/)
      .filter(Boolean),
  );
  const overlap = titleTokens.filter((t) => pageTokens.has(t)).length;
  if (titleTokens.length > 0 && overlap === 0) return null;

  const sections = await wikiFetch(WIKI_FR, {
    action: "parse",
    page,
    prop: "sections",
  });
  const idx = sections.parse?.sections?.find((s) =>
    /Synopsis|Intrigue/i.test(s.line),
  )?.index;
  if (idx == null) {
    // Intro seule
    const intro = await wikiFetch(WIKI_FR, {
      action: "query",
      prop: "extracts",
      exintro: 1,
      explaintext: 1,
      redirects: 1,
      titles: page,
    });
    const extract = Object.values(intro.query?.pages ?? {})[0]?.extract ?? "";
    return extract ? { text: normalizeSynopsis(extract, 450), source: `frwiki:${page}` } : null;
  }

  const parsed = await wikiFetch(WIKI_FR, {
    action: "parse",
    page,
    prop: "text",
    section: idx,
  });
  const plain = htmlToPlain(parsed.parse?.text?.["*"] ?? "");
  if (plain.length < 40) return null;
  return { text: normalizeSynopsis(plain), source: `frwiki:${page}` };
}

async function synopsisFromFandom(item) {
  const page = FANDOM_OVERRIDES[item.id];
  if (!page) return null;
  const api = item.studio === "marvel" ? MCU_WIKI : MARVEL_DB;

  const sections = await wikiFetch(api, {
    action: "parse",
    page,
    prop: "sections",
  });
  const idx = sections.parse?.sections?.find((s) =>
    /Synopsis|Plot|Overview/i.test(s.line),
  )?.index;
  if (idx == null) return null;

  const parsed = await wikiFetch(api, {
    action: "parse",
    page,
    prop: "wikitext",
    section: idx,
  });
  const plain = wikitextToPlain(parsed.parse?.wikitext?.["*"] ?? "");
  const text = normalizeSynopsis(plain);
  if (!text) {
    // Intro Fandom si la section Synopsis est encore « To be added »
    const intro = await wikiFetch(api, {
      action: "query",
      prop: "extracts",
      exintro: 1,
      explaintext: 1,
      redirects: 1,
      titles: page,
    });
    const extract = Object.values(intro.query?.pages ?? {})[0]?.extract ?? "";
    const introText = normalizeSynopsis(extract, 450);
    return introText ? { text: introText, source: `fandom-intro:${page}` } : null;
  }
  return { text, source: `fandom:${page}` };
}

/** Pages EN Wikipedia (secours quand FR/Fandom échouent) */
const WIKI_EN_OVERRIDES = {
  "spider-man-2002": "Spider-Man (2002 film)",
  "avengers-secret-wars-2027": "Avengers: Secret Wars",
  "avengers-doomsday-2026": "Avengers: Doomsday",
  "vision-quest-2026": "VisionQuest (TV series)",
  "punisher-one-last-kill-2026": "Punisher: One Last Kill",
};

async function synopsisFromWikiEn(item) {
  const page = WIKI_EN_OVERRIDES[item.id];
  if (!page) return null;
  const sections = await wikiFetch(WIKI_EN, {
    action: "parse",
    page,
    prop: "sections",
  });
  const idx = sections.parse?.sections?.find((s) =>
    /Synopsis|Plot|Premise/i.test(s.line),
  )?.index;
  if (idx == null) {
    const intro = await wikiFetch(WIKI_EN, {
      action: "query",
      prop: "extracts",
      exintro: 1,
      explaintext: 1,
      redirects: 1,
      titles: page,
    });
    const extract = Object.values(intro.query?.pages ?? {})[0]?.extract ?? "";
    const text = normalizeSynopsis(extract, 450);
    return text ? { text, source: `enwiki:${page}` } : null;
  }
  const parsed = await wikiFetch(WIKI_EN, {
    action: "parse",
    page,
    prop: "text",
    section: idx,
  });
  const text = normalizeSynopsis(htmlToPlain(parsed.parse?.text?.["*"] ?? ""));
  return text ? { text, source: `enwiki:${page}` } : null;
}

async function fetchSynopsis(item) {
  const preferFandom = FANDOM_FIRST.has(item.id);
  const tryFr = async () => {
    try {
      return await synopsisFromWikiFr(item);
    } catch (err) {
      console.warn(`  FR fail ${item.id}: ${err.message}`);
      return null;
    }
  };
  const tryFandom = async () => {
    try {
      return await synopsisFromFandom(item);
    } catch (err) {
      console.warn(`  Fandom fail ${item.id}: ${err.message}`);
      return null;
    }
  };

  const tryEn = async () => {
    try {
      return await synopsisFromWikiEn(item);
    } catch (err) {
      console.warn(`  EN fail ${item.id}: ${err.message}`);
      return null;
    }
  };

  if (preferFandom) {
    // Pas de FR en secours : trop de faux positifs sur les titres à venir
    return (await tryFandom()) ?? (await tryEn());
  }
  return (await tryFr()) ?? (await tryFandom()) ?? (await tryEn());
}

const items = JSON.parse(fs.readFileSync(MCU_JSON, "utf8"));
const targets = items.filter((item) => {
  if (onlyIds && !onlyIds.has(item.id)) return false;
  if (!force && typeof item.synopsis === "string" && item.synopsis.trim()) return false;
  return true;
});

console.log(
  `${apply ? "APPLY" : "DRY-RUN"} — ${targets.length} titres à traiter (force=${force})`,
);

let ok = 0;
let miss = 0;
const updates = new Map();

for (const [i, item] of targets.entries()) {
  process.stdout.write(`[${i + 1}/${targets.length}] ${item.id} … `);
  const result = await fetchSynopsis(item);
  if (result) {
    updates.set(item.id, result.text);
    ok += 1;
    console.log(`OK (${result.source}, ${result.text.length} car.)`);
  } else {
    miss += 1;
    console.log("MANQUANT");
  }
}

if (apply && updates.size > 0) {
  const withField = items.map((item) => {
    if (!updates.has(item.id)) return item;
    return { ...item, synopsis: updates.get(item.id) };
  });
  fs.writeFileSync(MCU_JSON, `${JSON.stringify(withField, null, 2)}\n`, "utf8");
  console.log(`Écrit ${updates.size} synopsis dans src/data/mcu.json`);
} else if (!apply) {
  console.log("Dry-run : relancer avec --apply pour écrire.");
}

console.log(`Résultat : ${ok} ok, ${miss} manquants`);
