#!/usr/bin/env node
/**
 * Estimate repo legacy stills vs projected Supabase Storage after cache-scene-stills.
 *
 * Usage:
 *   node scripts/audit-scene-stills-storage.mjs
 *   node scripts/audit-scene-stills-storage.mjs --sample=12
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import catalogFilmStills from "../lib/catalog-film-stills.json" with { type: "json" };
import {
  SCENE_STILL_FULL_JPEG_QUALITY,
  SCENE_STILL_FULL_WIDTH,
  SCENE_STILL_THUMB_JPEG_QUALITY,
  SCENE_STILL_THUMB_WIDTH,
} from "../lib/film-scene-stills-cache.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STILLS_DIR = path.join(__dirname, "../public/catalog/stills");

function parseArgs(argv) {
  let sample = 8;
  for (const arg of argv) {
    if (arg.startsWith("--sample=")) {
      sample = Math.max(1, Number(arg.slice("--sample=".length)) || 8);
    }
  }
  return { sample };
}

function sumBytesUnder(dir) {
  let bytes = 0;
  let files = 0;
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".jpg")) continue;
    const fullPath = path.join(dir, name);
    const stat = statSync(fullPath);
    if (!stat.isFile()) continue;
    bytes += stat.size;
    files += 1;
  }
  return { bytes, files };
}

async function projectEncodedSize(buffer) {
  const thumb = await sharp(buffer)
    .rotate()
    .resize({ width: SCENE_STILL_THUMB_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: SCENE_STILL_THUMB_JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
  const full = await sharp(buffer)
    .rotate()
    .resize({ width: SCENE_STILL_FULL_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: SCENE_STILL_FULL_JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
  return { thumb: thumb.length, full: full.length };
}

function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function main() {
  const { sample } = parseArgs(process.argv.slice(2));
  const legacy = sumBytesUnder(STILLS_DIR);

  const manifestSlots = Object.values(catalogFilmStills.films ?? {}).reduce(
    (count, entry) => count + (entry.stills?.length ?? 0),
    0
  );

  const fullFiles = readdirSync(STILLS_DIR).filter((name) => name.endsWith("-full.jpg"));
  const sampleFiles = fullFiles.slice(0, sample);
  let thumbTotal = 0;
  let fullTotal = 0;

  for (const name of sampleFiles) {
    const buffer = readFileSync(path.join(STILLS_DIR, name));
    const sizes = await projectEncodedSize(buffer);
    thumbTotal += sizes.thumb;
    fullTotal += sizes.full;
  }

  const perSourceAvg =
    sampleFiles.length > 0
      ? {
          thumb: thumbTotal / sampleFiles.length,
          full: fullTotal / sampleFiles.length,
        }
      : { thumb: 0, full: 0 };

  const projectedBytes = manifestSlots * (perSourceAvg.thumb + perSourceAvg.full);

  const report = {
    measuredAt: new Date().toISOString(),
    legacyRepo: {
      files: legacy.files,
      bytes: legacy.bytes,
      human: formatMb(legacy.bytes),
      manifestStillSlots: manifestSlots,
    },
    projectedStorage: {
      sampleCount: sampleFiles.length,
      avgThumbBytes: Math.round(perSourceAvg.thumb),
      avgFullBytes: Math.round(perSourceAvg.full),
      objects: manifestSlots * 2,
      bytes: Math.round(projectedBytes),
      human: formatMb(projectedBytes),
      note: "Per visible legacy still slot: 1 thumb + 1 full in film-scene-stills. New imports add the same shape.",
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});