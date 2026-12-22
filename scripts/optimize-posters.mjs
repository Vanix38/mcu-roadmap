/**
 * Compresse les affiches pleine taille (WebP, 1200 px de haut), génère des
 * vignettes WebP + un manifeste d'extensions exactes.
 *
 * Usage:
 *   node scripts/optimize-posters.mjs
 *   node scripts/optimize-posters.mjs --force
 *
 * Sorties:
 *   public/images/mcu-thumbs/{id}.webp
 *   src/data/poster-manifest.json
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SRC_DIR = path.join(ROOT, "public", "images", "mcu-wiki");
const THUMB_DIR = path.join(ROOT, "public", "images", "mcu-thumbs");
const MANIFEST_PATH = path.join(ROOT, "src", "data", "poster-manifest.json");
const MCU_JSON = path.join(ROOT, "src", "data", "mcu.json");

const EXT_PRIORITY = ["webp", "avif", "jpg", "jpeg", "png"];
const THUMB_WIDTH = 360;
/** Affiche de la fiche détail : 1200 px de haut suffit en écran retina */
const FULL_HEIGHT = 1200;
const FULL_MAX_BYTES = 600_000;
const force = process.argv.includes("--force");

/** Réduit l'affiche pleine taille en WebP ; supprime l'original non-WebP. Renvoie la nouvelle source. */
async function compressFull(id, source) {
  // Lecture en mémoire : sur Windows, sharp verrouille le fichier ouvert (EBUSY à l'écriture)
  const input = fs.readFileSync(source.file);
  const bytes = input.length;
  const { height = 0 } = await sharp(input).metadata();
  if (source.ext === "webp" && height <= FULL_HEIGHT && bytes <= FULL_MAX_BYTES) {
    return { source, saved: 0 };
  }
  const buffer = await sharp(input)
    .rotate()
    .resize({ height: FULL_HEIGHT, withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toBuffer();
  // Pas de gain → on garde le fichier tel quel (évite de recompresser en boucle)
  if (source.ext === "webp" && buffer.length >= bytes * 0.9) {
    return { source, saved: 0 };
  }
  const out = path.join(SRC_DIR, `${id}.webp`);
  fs.writeFileSync(out, buffer);
  // Supprime les autres formats du même id (originaux devenus inutiles)
  for (const ext of EXT_PRIORITY) {
    const other = path.join(SRC_DIR, `${id}.${ext}`);
    if (ext !== "webp" && fs.existsSync(other)) fs.unlinkSync(other);
  }
  return { source: { file: out, ext: "webp" }, saved: bytes - buffer.length };
}

function findSourceFile(id) {
  for (const ext of EXT_PRIORITY) {
    const file = path.join(SRC_DIR, `${id}.${ext}`);
    if (fs.existsSync(file)) return { file, ext };
  }
  return null;
}

async function main() {
  const items = JSON.parse(fs.readFileSync(MCU_JSON, "utf8"));
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  /** @type {Record<string, { ext: string, thumb: boolean }>} */
  const manifest = {};
  let made = 0;
  let skipped = 0;
  let missing = 0;
  let compressed = 0;
  let savedBytes = 0;

  for (const item of items) {
    let source = findSourceFile(item.id);
    if (!source) {
      missing += 1;
      continue;
    }

    try {
      const result = await compressFull(item.id, source);
      source = result.source;
      if (result.saved) {
        compressed += 1;
        savedBytes += result.saved;
      }
    } catch (error) {
      console.warn(`full fail ${item.id}:`, error.message);
    }

    const thumbPath = path.join(THUMB_DIR, `${item.id}.webp`);
    let hasThumb = fs.existsSync(thumbPath);

    if (!hasThumb || force) {
      try {
        await sharp(source.file)
          .rotate()
          .resize({
            width: THUMB_WIDTH,
            height: Math.round(THUMB_WIDTH * 1.5),
            fit: "cover",
            position: "centre",
          })
          .webp({ quality: 72, effort: 4 })
          .toFile(thumbPath);
        hasThumb = true;
        made += 1;
      } catch (error) {
        console.warn(`thumb fail ${item.id}:`, error.message);
        hasThumb = false;
      }
    } else {
      skipped += 1;
    }

    manifest[item.id] = { ext: source.ext, thumb: hasThumb };
  }

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `Posters: ${Object.keys(manifest).length} | thumbs new ${made} | cached ${skipped} | missing ${missing}`,
  );
  console.log(
    `Full: ${compressed} compressées | −${(savedBytes / 1e6).toFixed(1)} Mo`,
  );
  console.log(`Manifest →${path.relative(ROOT, MANIFEST_PATH)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
