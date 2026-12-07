#!/usr/bin/env node
/**
 * Download 2 TMDB scene stills per visible animation catalog film.
 * Picks frames that strongly differ from the poster (new visual info).
 * Writes card thumbs + lightbox full-res sidecars (`*-full.jpg`).
 *
 * Usage:
 *   APP_ENV=hosted node scripts/build-catalog-film-stills.mjs --force
 *   APP_ENV=hosted node scripts/build-catalog-film-stills.mjs --limit=20
 *   APP_ENV=hosted node scripts/build-catalog-film-stills.mjs --only=Flow,Persepolis
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { applyAppEnv } from "./load-app-env.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(REPO_ROOT, "public/catalog/stills");
const MANIFEST_PATH = path.join(REPO_ROOT, "lib/catalog-film-stills.json");
const GUIDE_STILL_DIRS = [
  "public/guides/films-like-flow/stills",
  "public/guides/best-animated-movies-for-adults/stills",
  "public/guides/best-family-animated-movies/stills",
];

const GRID_W = 96;
const GRID_H = 54;
/**
 * Min MAE vs other picked stills — scenes must clearly differ from each other.
 * (Weak fallback that allowed ~0.7× this is removed.)
 */
const STILL_DIVERSITY_MIN = 52;
/**
 * Min MAE vs poster — must look like a different scene, not key-art / poster piece.
 * Higher = stricter (Flow poster-like backdrops scored ~2–8).
 * Key-art with title overlays often still clears ~70 via whole-frame MAE alone —
 * `posterDistance` also checks north/centre/south crops, and titled backdrops
 * need POSTER_DIFF_MIN + TITLE_OVERLAY_EXTRA.
 */
const POSTER_DIFF_MIN = 78;
/** Extra MAE required when TMDB marks the backdrop with a language (title cards). */
const TITLE_OVERLAY_EXTRA = 18;
const MAX_BACKDROPS_TO_SCORE = 28;
const STILL_COUNT = 2;
const THUMB_WIDTH = 480;
const FULL_WIDTH = 1920;
const THUMB_JPEG_QUALITY = 80;
const FULL_JPEG_QUALITY = 88;

function parseArgs(argv) {
  let limit = null;
  let only = null;
  let force = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--force") force = true;
    if (arg.startsWith("--limit=")) {
      limit = Number(arg.slice("--limit=".length));
    }
    if (arg === "--limit") {
      limit = Number(argv[i + 1]);
      i += 1;
    }
    if (arg.startsWith("--only=")) {
      only = new Set(
        arg
          .slice("--only=".length)
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      );
    }
    if (arg === "--only") {
      only = new Set(
        String(argv[i + 1] ?? "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      );
      i += 1;
    }
  }
  return { limit, only, force };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function slugifyTitle(title) {
  return String(title ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function stillPathsForFilm(filmId) {
  return Array.from(
    { length: STILL_COUNT },
    (_, index) => `/catalog/stills/${filmId}-${index + 1}.jpg`
  );
}

function fullStillPath(thumbPublicPath) {
  return String(thumbPublicPath).replace(/(\.[a-z0-9]+)$/i, "-full$1");
}

function absoluteStillPath(publicPath) {
  return path.join(REPO_ROOT, "public", publicPath.replace(/^\//, ""));
}

function loadExistingManifest() {
  if (!existsSync(MANIFEST_PATH)) {
    return { version: 1, generatedAt: null, films: {} };
  }
  try {
    return JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  } catch {
    return { version: 1, generatedAt: null, films: {} };
  }
}

/** Map guide still slug prefixes → absolute file paths for optional reuse. */
function indexGuideStills() {
  /** @type {Map<string, (string | null)[]>} */
  const bySlug = new Map();
  for (const relDir of GUIDE_STILL_DIRS) {
    const dir = path.join(REPO_ROOT, relDir);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      const match = name.match(/^(.+)-([123])\.jpg$/i);
      if (!match) continue;
      const slug = match[1];
      const index = Number(match[2]) - 1;
      const list = bySlug.get(slug) ?? [null, null, null];
      list[index] = path.join(dir, name);
      bySlug.set(slug, list);
    }
  }
  return bySlug;
}

async function tmdb(apiKey, apiPath, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${apiPath}`);
  url.searchParams.set("api_key", apiKey);
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const res = await fetch(url);
    if (res.status === 429) {
      await sleep(1000 * (attempt + 1));
      continue;
    }
    if (!res.ok) {
      throw new Error(`${apiPath} ${res.status}`);
    }
    return res.json();
  }
  throw new Error(`${apiPath} rate limited`);
}

async function fetchImage(filePath) {
  const res = await fetch(`https://image.tmdb.org/t/p/w1920${filePath}`);
  if (!res.ok) {
    throw new Error(`img ${filePath} ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

/** Crop into grid so portrait posters compare fairly to landscape stills. */
async function toGrid(buf, position = "centre") {
  return sharp(buf)
    .resize(GRID_W, GRID_H, { fit: "cover", position })
    .removeAlpha()
    .raw()
    .toBuffer();
}

/**
 * Min MAE across vertical poster bands vs the still.
 * Catches key-art and partial poster pieces that only match the top or bottom
 * of the one-sheet (whole-frame centre crop alone misses those).
 */
async function posterDistance(posterBuf, stillGrid) {
  const positions = ["north", "centre", "south", "entropy"];
  let best = Number.POSITIVE_INFINITY;
  for (const position of positions) {
    const posterGrid = await toGrid(posterBuf, position);
    best = Math.min(best, mae(posterGrid, stillGrid));
  }
  return best;
}

function mae(a, b) {
  let sum = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    sum += Math.abs(a[i] - b[i]);
  }
  return n ? sum / n : Number.POSITIVE_INFINITY;
}

async function resolveTmdbMovie(apiKey, film) {
  if (film.tmdb_id) {
    try {
      const detail = await tmdb(apiKey, `/movie/${film.tmdb_id}`);
      if (detail?.id) {
        return detail;
      }
    } catch {
      // fall through to search
    }
  }

  const search = await tmdb(apiKey, "/search/movie", {
    query: film.title,
    include_adult: false,
    year: film.year || undefined,
  });
  const results = search.results ?? [];
  const year = Number(film.year) || null;
  const candidates = results.filter((row) => {
    const y = Number(String(row.release_date || "").slice(0, 4));
    return !year || !y || Math.abs(y - year) <= 2;
  });
  const q = String(film.title).toLowerCase();
  const exact =
    candidates.find((row) => String(row.title || "").toLowerCase() === q) ||
    candidates.find(
      (row) => String(row.original_title || "").toLowerCase() === q
    ) ||
    results.find((row) => String(row.title || "").toLowerCase() === q);
  return exact || candidates[0] || results[0] || null;
}

/** Rough mean chroma — catches mis-tagged live-action on grayscale clay films. */
async function meanChroma(buf) {
  const stats = await sharp(buf).stats();
  const [r, g, b] = stats.channels.map((c) => c.mean);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min;
}

async function pickBackdrops(apiKey, tmdbId, posterPath) {
  const images = await tmdb(apiKey, `/movie/${tmdbId}/images`);
  let backdrops = (images.backdrops || [])
    .filter((b) => (b.aspect_ratio || 0) >= 1.5)
    // Drop unvoted junk — often mis-tagged uploads from other titles.
    .filter((b) => (b.vote_average || 0) >= 0.5)
    .slice()
    .sort(
      (a, b) =>
        Number(!a.iso_639_1) - Number(!b.iso_639_1) ||
        (b.vote_average || 0) - (a.vote_average || 0) ||
        (b.width || 0) - (a.width || 0)
    );

  // Prefer language-null scene stills when available.
  const nullLang = backdrops.filter((b) => !b.iso_639_1);
  if (nullLang.length >= STILL_COUNT) {
    backdrops = nullLang.concat(backdrops.filter((b) => b.iso_639_1));
  }

  /** @type {{ path: string, buf: Buffer, grid: Buffer, vsPoster: number, vote: number }[]} */
  const scored = [];
  let primaryPosterBuf = null;
  if (posterPath) {
    try {
      primaryPosterBuf = await fetchImage(posterPath);
    } catch {
      primaryPosterBuf = null;
    }
  }

  let posterChroma = null;
  if (primaryPosterBuf) {
    try {
      posterChroma = await meanChroma(primaryPosterBuf);
    } catch {
      posterChroma = null;
    }
  }

  for (const backdrop of backdrops.slice(0, MAX_BACKDROPS_TO_SCORE)) {
    try {
      const buf = await fetchImage(backdrop.file_path);
      const grid = await toGrid(buf);
      const vsPoster = primaryPosterBuf
        ? await posterDistance(primaryPosterBuf, grid)
        : POSTER_DIFF_MIN + 20;
      const titled = Boolean(backdrop.iso_639_1);
      const minDiff = POSTER_DIFF_MIN + (titled ? TITLE_OVERLAY_EXTRA : 0);
      if (primaryPosterBuf && vsPoster < minDiff) {
        // Poster-like / key-art / titled marketing frame — skip.
        continue;
      }
      if (posterChroma != null) {
        const stillChroma = await meanChroma(buf);
        // Mis-tagged photoreal stills on clay/B&W films blow chroma distance.
        if (posterChroma < 35 && stillChroma > 70) continue;
        if (posterChroma > 70 && stillChroma < 25) continue;
      }
      scored.push({
        path: backdrop.file_path,
        buf,
        grid,
        vsPoster,
        vote: backdrop.vote_average || 0,
        titled,
      });
    } catch {
      // skip broken asset
    }
  }

  // First still: farthest from the poster; prefer untitled scene frames over key art.
  scored.sort(
    (a, b) =>
      Number(a.titled) - Number(b.titled) ||
      b.vsPoster - a.vsPoster ||
      a.vote - b.vote
  );

  /** @type {typeof scored} */
  const picked = [];
  if (scored[0]) {
    picked.push(scored[0]);
  }

  // Later stills: maximize distance from already picked (and stay far from poster).
  while (picked.length < STILL_COUNT) {
    let best = null;
    let bestScore = -1;
    for (const candidate of scored) {
      if (picked.some((p) => p.path === candidate.path)) continue;
      const minVsPicked = Math.min(
        ...picked.map((p) => mae(p.grid, candidate.grid))
      );
      if (minVsPicked < STILL_DIVERSITY_MIN) continue;
      // Prefer mutual diversity, then poster distance; soft-penalize titled key art.
      const score =
        minVsPicked * 1.25 + candidate.vsPoster - (candidate.titled ? 25 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    if (!best) break;
    picked.push(best);
  }

  return picked;
}

async function writePickedStills(filmId, picked) {
  const publicPaths = stillPathsForFilm(filmId);
  mkdirSync(OUT_DIR, { recursive: true });
  const written = [];
  for (let i = 0; i < STILL_COUNT; i += 1) {
    const source = picked[i];
    const thumbPath = absoluteStillPath(publicPaths[i]);
    const fullPath = absoluteStillPath(fullStillPath(publicPaths[i]));
    if (!source) {
      // Drop stale slots so a short pick can't keep an old twin still.
      for (const stale of [thumbPath, fullPath]) {
        if (existsSync(stale)) unlinkSync(stale);
      }
      continue;
    }
    const thumb = await sharp(source.buf)
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: THUMB_JPEG_QUALITY, mozjpeg: true })
      .toBuffer();
    const full = await sharp(source.buf)
      .resize({ width: FULL_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: FULL_JPEG_QUALITY, mozjpeg: true })
      .toBuffer();
    writeFileSync(thumbPath, thumb);
    writeFileSync(fullPath, full);
    written.push(publicPaths[i]);
  }
  // Also clear any legacy 3rd still from older runs.
  for (const legacy of [
    `/catalog/stills/${filmId}-3.jpg`,
    `/catalog/stills/${filmId}-3-full.jpg`,
  ]) {
    const abs = absoluteStillPath(legacy);
    if (existsSync(abs)) unlinkSync(abs);
  }
  return written;
}

async function copyGuideStillsIfPresent(film, guideIndex) {
  const slug = slugifyTitle(film.title);
  const files = guideIndex.get(slug);
  if (!files || files.filter(Boolean).length < STILL_COUNT) {
    return null;
  }
  const publicPaths = stillPathsForFilm(film.id);
  mkdirSync(OUT_DIR, { recursive: true });
  for (let i = 0; i < STILL_COUNT; i += 1) {
    const buf = readFileSync(files[i]);
    writeFileSync(absoluteStillPath(publicPaths[i]), buf);
  }
  return publicPaths;
}

function existingStillPublicPaths(filmId) {
  return stillPathsForFilm(filmId).filter((publicPath) => {
    const thumbOk = existsSync(absoluteStillPath(publicPath));
    const fullOk = existsSync(absoluteStillPath(fullStillPath(publicPath)));
    return thumbOk && fullOk;
  });
}

async function main() {
  applyAppEnv({
    mode: process.env.APP_ENV === "hosted" ? "hosted" : "local",
  });
  const { limit, only, force } = parseArgs(process.argv.slice(2));
  const apiKey = process.env.TMDB_API_KEY?.trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!apiKey) throw new Error("Missing TMDB_API_KEY");
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data: films, error } = await supabase
    .from("films")
    .select("id,title,year,tmdb_id")
    .eq("media_type", "animation")
    .eq("catalog_visible", true)
    .order("title", { ascending: true });
  if (error) throw error;

  let list = films ?? [];
  if (only?.size) {
    list = list.filter((film) => only.has(String(film.title).toLowerCase()));
  }
  if (limit && Number.isFinite(limit)) {
    list = list.slice(0, limit);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const manifest = loadExistingManifest();
  // Guide still reuse disabled: curated guide frames often echo poster key art.
  void indexGuideStills;
  void copyGuideStillsIfPresent;
  const report = [];

  for (let index = 0; index < list.length; index += 1) {
    const film = list[index];
    const label = `[${index + 1}/${list.length}] ${film.title}`;

    const existingPaths = existingStillPublicPaths(film.id);
    if (!force && existingPaths.length >= STILL_COUNT) {
      manifest.films[film.id] = {
        title: film.title,
        stills: existingPaths.slice(0, STILL_COUNT),
      };
      console.log("SKIP", label, `${existingPaths.length}/${STILL_COUNT}`);
      report.push({ id: film.id, title: film.title, status: "skip" });
      continue;
    }

    try {
      const match = await resolveTmdbMovie(apiKey, film);
      if (!match?.id) {
        console.log("NOMATCH", label);
        report.push({ id: film.id, title: film.title, status: "nomatch" });
        continue;
      }

      const picked = await pickBackdrops(
        apiKey,
        match.id,
        match.poster_path || null
      );
      if (picked.length === 0) {
        console.log("NONE", label, "tmdb", match.id);
        report.push({
          id: film.id,
          title: film.title,
          status: "none",
          tmdb: match.id,
        });
        continue;
      }

      const paths = await writePickedStills(film.id, picked);
      manifest.films[film.id] = { title: film.title, stills: paths };
      console.log(
        "WRITE",
        label,
        `${paths.length}/${STILL_COUNT}`,
        "tmdb",
        match.id
      );
      report.push({
        id: film.id,
        title: film.title,
        status: paths.length >= STILL_COUNT ? "ok" : "short",
        tmdb: match.id,
        count: paths.length,
      });
      // light pacing for TMDB
      await sleep(120);
    } catch (error) {
      console.log(
        "ERR",
        label,
        error instanceof Error ? error.message : error
      );
      report.push({
        id: film.id,
        title: film.title,
        status: "error",
        error: error instanceof Error ? error.message : String(error),
      });
      await sleep(500);
    }

    // Persist progress periodically.
    if ((index + 1) % 10 === 0) {
      manifest.generatedAt = new Date().toISOString();
      writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest)}\n`);
    }
  }

  manifest.generatedAt = new Date().toISOString();
  manifest.fingerprint = createHash("sha256")
    .update(
      Object.keys(manifest.films)
        .sort()
        .join(",")
    )
    .digest("hex")
    .slice(0, 16);
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest)}\n`);

  const counts = report.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] || 0) + 1;
    return acc;
  }, {});
  console.log("done", counts, "manifest", MANIFEST_PATH);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
