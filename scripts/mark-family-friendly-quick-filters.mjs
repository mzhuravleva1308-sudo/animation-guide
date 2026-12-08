#!/usr/bin/env node
/**
 * Mark catalog films with the family-friendly quick_filters token and, when
 * possible, films.family_min_age (recommended minimum child age: 3|5|7|9|12).
 *
 * Sources (in order):
 *   1) Editorial family guide titles (+ ages from guide groups)
 *   2) films.kid_safety heuristics
 *   3) TMDB Family genre + US certification (when tmdb_id present)
 *   4) OpenAI for remaining unknowns with synopsis / the_mood
 *
 * Usage:
 *   APP_ENV=hosted node scripts/mark-family-friendly-quick-filters.mjs --dry-run
 *   APP_ENV=hosted node scripts/mark-family-friendly-quick-filters.mjs --dry-run --limit=40
 *   FAMILY_FRIENDLY_MARK_CONFIRM=1 APP_ENV=hosted \
 *     node scripts/mark-family-friendly-quick-filters.mjs --write
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { applyAppEnv } from "./load-app-env.mjs";
import {
  FAMILY_FRIENDLY_QUICK_FILTER,
  assessFamilyFriendlyFromKidSafety,
  assessFamilyFriendlyFromTmdb,
  EDITORIAL_FAMILY_EXCLUDES,
  editorialFamilyAgeByTitle,
  normalizeFamilyMinAge,
  withFamilyFriendlyQuickFilter,
} from "../lib/family-friendly-quick-filter.mjs";
import { parseJsonFromModelText } from "../lib/film-discovery-workflow.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SELECT_WITH_AGE =
  "id, title, original_title, year, kid_safety, quick_filters, family_min_age, synopsis, the_mood, tmdb_id, media_type, catalog_visible";

const SELECT_WITHOUT_AGE =
  "id, title, original_title, year, kid_safety, quick_filters, synopsis, the_mood, tmdb_id, media_type, catalog_visible";

function parseArgs(argv) {
  const options = {
    write: false,
    limit: null,
    media: null,
    skipAi: false,
    skipTmdb: false,
    out: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--write") options.write = true;
    else if (arg === "--dry-run") options.write = false;
    else if (arg === "--skip-ai") options.skipAi = true;
    else if (arg === "--skip-tmdb") options.skipTmdb = true;
    else if (arg === "--limit") options.limit = Number(argv[++i]);
    else if (arg.startsWith("--limit=")) options.limit = Number(arg.slice(8));
    else if (arg === "--media") options.media = argv[++i];
    else if (arg.startsWith("--media=")) options.media = arg.slice(8);
    else if (arg === "--out") options.out = argv[++i];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (options.limit != null && (!Number.isInteger(options.limit) || options.limit < 1)) {
    throw new Error("--limit must be a positive integer");
  }
  return options;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @param {string} apiKey
 * @param {{ title?: string | null, original_title?: string | null, year?: number | null }} film
 * @returns {Promise<number | null>}
 */
async function searchTmdbMovieId(apiKey, film) {
  const queries = [film.title, film.original_title].filter(Boolean);
  for (const query of queries) {
    const params = new URLSearchParams({
      api_key: apiKey,
      query: String(query),
      include_adult: "false",
    });
    if (Number.isInteger(film.year)) params.set("year", String(film.year));
    const res = await fetch(
      `https://api.themoviedb.org/3/search/movie?${params.toString()}`
    );
    if (!res.ok) continue;
    const body = await res.json();
    const results = Array.isArray(body.results) ? body.results : [];
    const exact = results.find(
      (row) =>
        String(row.title ?? "").toLowerCase() === String(query).toLowerCase()
    );
    const hit = exact ?? results[0] ?? null;
    if (hit?.id) return Number(hit.id);
  }
  return null;
}

/**
 * @param {string} apiKey
 * @param {number} tmdbId
 */
async function fetchTmdbFamilySignals(apiKey, tmdbId) {
  const detailRes = await fetch(
    `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${apiKey}`
  );
  if (!detailRes.ok) {
    throw new Error(`TMDB detail ${detailRes.status}`);
  }
  const detail = await detailRes.json();
  const genres = (detail.genres ?? []).map((g) => String(g.name));

  const datesRes = await fetch(
    `https://api.themoviedb.org/3/movie/${tmdbId}/release_dates?api_key=${apiKey}`
  );
  let usCertification = null;
  if (datesRes.ok) {
    const dates = await datesRes.json();
    const us = (dates.results ?? []).find((row) => row.iso_3166_1 === "US");
    const certs = (us?.release_dates ?? [])
      .map((row) => String(row.certification ?? "").trim())
      .filter(Boolean);
    usCertification = certs[0] ?? null;
  }

  return { genres, usCertification };
}

/**
 * @param {import("openai").default} openai
 * @param {object[]} films
 */
async function classifyUnknownBatch(openai, films) {
  const payload = films.map((film) => ({
    id: film.id,
    title: film.title,
    year: film.year,
    kid_safety: film.kid_safety,
    synopsis: film.synopsis,
    the_mood: film.the_mood,
  }));

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You mark Resonale catalog films for the public "Family-friendly" chip.
Family-friendly = suitable for shared family viewing (parents + kids together).
Mild peril, spooky fairy-tale moments, or gentle grief are OK when the overall tone stays family.
Omit adult-only, graphic violence, sexual content, Holocaust-primary, self-harm-primary, or primarily adult festival/arthouse films children should skip.
When family_friendly is true, also give recommended_min_age from ONLY {3,5,7,9,12}:
  3 = preschool-gentle, 5 = early adventure, 7 = richer folklore/emotion, 9 = older kids, 12 = preteen/teen-leaning family.
Prefer omit over guessing. Return JSON only.`,
      },
      {
        role: "user",
        content: `Classify each film. Return:
{
  "results": [
    {
      "id": "...",
      "family_friendly": true|false,
      "recommended_min_age": 3|5|7|9|12|null,
      "confidence": "high"|"medium"|"low",
      "reason": "short"
    }
  ]
}

Films:
${JSON.stringify(payload, null, 2)}`,
      },
    ],
  });

  const parsed = parseJsonFromModelText(
    response.choices?.[0]?.message?.content
  );
  const rows = Array.isArray(parsed?.results) ? parsed.results : [];
  /** @type {Map<string, { family_friendly: boolean, recommended_min_age: number | null, confidence: string, reason: string }>} */
  const byId = new Map();
  for (const row of rows) {
    const id = String(row?.id ?? "");
    if (!id) continue;
    byId.set(id, {
      family_friendly: Boolean(row.family_friendly),
      recommended_min_age: normalizeFamilyMinAge(row.recommended_min_age),
      confidence: String(row.confidence ?? "low"),
      reason: String(row.reason ?? "model"),
    });
  }
  return byId;
}

/**
 * @param {object} row
 * @param {3 | 5 | 7 | 9 | 12 | null | undefined} age
 * @param {string} source
 */
function assignAge(row, age, source) {
  const normalized = normalizeFamilyMinAge(age);
  if (normalized == null) return;
  if (row.family_min_age != null && row.family_min_age_source === "family_guide") {
    return;
  }
  row.family_min_age = normalized;
  row.family_min_age_source = source;
}

async function main() {
  applyAppEnv({ mode: "hosted" });
  const options = parseArgs(process.argv.slice(2));

  if (options.write && process.env.FAMILY_FRIENDLY_MARK_CONFIRM !== "1") {
    throw new Error(
      "Refusing write. Re-run with FAMILY_FRIENDLY_MARK_CONFIRM=1 --write"
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const tmdbKey =
    process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || "";
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!url || !key) throw new Error("Supabase env required");
  if (!options.skipAi && !openaiKey) throw new Error("OPENAI_API_KEY required");
  if (!options.skipTmdb && !tmdbKey) {
    console.warn("TMDB key missing — continuing without TMDB signals");
    options.skipTmdb = true;
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const openai = options.skipAi ? null : new OpenAI({ apiKey: openaiKey });
  const guideAges = editorialFamilyAgeByTitle();

  let hasFamilyMinAgeColumn = true;
  let query = supabase
    .from("films")
    .select(SELECT_WITH_AGE)
    .eq("catalog_visible", true)
    .order("title", { ascending: true });
  if (options.media) query = query.eq("media_type", options.media);

  let { data, error } = await query;
  if (error && /family_min_age/i.test(error.message)) {
    hasFamilyMinAgeColumn = false;
    console.warn(
      "films.family_min_age missing — will write ages to lib/catalog-family-min-ages.json only. Apply supabase/migrations/20261208_films_family_min_age.sql to persist on films."
    );
    query = supabase
      .from("films")
      .select(SELECT_WITHOUT_AGE)
      .eq("catalog_visible", true)
      .order("title", { ascending: true });
    if (options.media) query = query.eq("media_type", options.media);
    ({ data, error } = await query);
  }
  if (error) throw error;

  let films = data ?? [];
  if (options.limit) films = films.slice(0, options.limit);

  /** @type {object[]} */
  const decisions = [];

  for (const film of films) {
    const already = Array.isArray(film.quick_filters)
      ? film.quick_filters.includes(FAMILY_FRIENDLY_QUICK_FILTER)
      : false;
    const guideAge = guideAges.get(String(film.title ?? "").trim());

    /** @type {object} */
    const row = {
      id: film.id,
      title: film.title,
      original_title: film.original_title,
      year: film.year,
      kid_safety: film.kid_safety,
      synopsis: film.synopsis,
      the_mood: film.the_mood,
      tmdb_id: film.tmdb_id,
      before: film.quick_filters ?? [],
      before_family_min_age: film.family_min_age ?? null,
      already,
      decision: "unknown",
      confidence: "none",
      source: "pending",
      reason: null,
      family_min_age: null,
      family_min_age_source: null,
    };

    if (EDITORIAL_FAMILY_EXCLUDES.has(String(film.title ?? "").trim())) {
      row.decision = "no";
      row.confidence = "high";
      row.source = "editorial_exclude";
      row.reason = "editorial family-friendly exclude";
      row.family_min_age = null;
      decisions.push(row);
      continue;
    }

    if (guideAge != null) {
      row.decision = "yes";
      row.confidence = "high";
      row.source = "family_guide";
      row.reason = "best-family-animated-movies guide";
      assignAge(row, guideAge, "family_guide");
      decisions.push(row);
      continue;
    }

    const fromSafety = assessFamilyFriendlyFromKidSafety(film.kid_safety);
    if (fromSafety.decision === "yes" || fromSafety.decision === "no") {
      row.decision = fromSafety.decision;
      row.confidence = fromSafety.confidence;
      row.source = "kid_safety";
      row.reason = fromSafety.reason;
      if (fromSafety.decision === "yes") {
        assignAge(row, fromSafety.family_min_age, "kid_safety");
      }
      decisions.push(row);
      continue;
    }

    row.reason = fromSafety.reason;
    decisions.push(row);
  }

  if (!options.skipTmdb) {
    const pending = decisions.filter((row) => row.decision === "unknown");
    console.error(`TMDB lookup for ${pending.length} films…`);
    for (let i = 0; i < pending.length; i += 1) {
      const row = pending[i];
      try {
        let tmdbId = row.tmdb_id ? Number(row.tmdb_id) : null;
        if (!tmdbId) {
          tmdbId = await searchTmdbMovieId(tmdbKey, {
            title: row.title,
            original_title: row.original_title,
            year: row.year,
          });
          row.tmdb_id = tmdbId;
          await sleep(80);
        }
        if (!tmdbId) {
          row.reason = "no TMDB match";
        } else {
          const signals = await fetchTmdbFamilySignals(tmdbKey, tmdbId);
          const assessed = assessFamilyFriendlyFromTmdb(signals);
          row.tmdb = signals;
          if (assessed.decision === "yes" || assessed.decision === "no") {
            row.decision = assessed.decision;
            row.confidence = assessed.confidence;
            row.source = "tmdb";
            row.reason = assessed.reason;
            if (assessed.decision === "yes") {
              assignAge(row, assessed.family_min_age, "tmdb");
            }
          } else {
            row.reason = assessed.reason ?? row.reason;
            if (assessed.family_min_age != null) {
              assignAge(row, assessed.family_min_age, "tmdb");
            }
          }
        }
      } catch (err) {
        row.tmdb_error = err instanceof Error ? err.message : String(err);
      }
      if ((i + 1) % 25 === 0 || i === pending.length - 1) {
        console.error(`  TMDB ${i + 1}/${pending.length}`);
      }
      await sleep(120);
    }
  }

  const needsAi = decisions.filter((row) => row.decision === "unknown");
  if (!options.skipAi && openai && needsAi.length) {
    console.error(`OpenAI classify ${needsAi.length} unknowns…`);
    const BATCH = 20;
    for (let i = 0; i < needsAi.length; i += BATCH) {
      const batch = needsAi.slice(i, i + BATCH);
      console.error(
        `  AI batch ${Math.floor(i / BATCH) + 1}/${Math.ceil(needsAi.length / BATCH)}`
      );
      let byId = new Map();
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          byId = await classifyUnknownBatch(openai, batch);
          break;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.warn("AI retry", attempt + 1, message);
          if (/credits remaining|insufficient_quota|429/.test(message)) {
            console.warn("OpenAI credits/quota exhausted — skipping remaining AI batches");
            i = needsAi.length;
            break;
          }
          await sleep(1000 * (attempt + 1));
        }
      }
      for (const row of batch) {
        const hit = byId.get(row.id);
        if (!hit) {
          row.reason = "model missing row";
          continue;
        }
        if (hit.family_friendly && hit.confidence !== "low") {
          row.decision = "yes";
          row.confidence = hit.confidence;
          row.source = "openai";
          row.reason = hit.reason;
          assignAge(row, hit.recommended_min_age, "openai");
        } else if (!hit.family_friendly) {
          row.decision = "no";
          row.confidence = hit.confidence;
          row.source = "openai";
          row.reason = hit.reason;
          row.family_min_age = null;
          row.family_min_age_source = null;
        } else {
          row.decision = "no";
          row.confidence = "low";
          row.source = "openai";
          row.reason = `low-confidence keep omitted: ${hit.reason}`;
          row.family_min_age = null;
          row.family_min_age_source = null;
        }
      }
      await sleep(250);
    }
  }

  /** @type {object[]} */
  const writes = [];
  for (const row of decisions) {
    // Preserve an existing keep when this pass stays unknown (e.g. --skip-tmdb).
    // Only an explicit "no" clears the token / age.
    let include = row.decision === "yes";
    if (row.decision === "unknown" && row.already) {
      include = true;
      if (row.family_min_age == null) {
        row.family_min_age = normalizeFamilyMinAge(row.before_family_min_age);
        row.family_min_age_source = row.family_min_age_source ?? "preserved";
      }
    }
    const nextFilters = withFamilyFriendlyQuickFilter(row.before, include);
    const nextAge = include ? normalizeFamilyMinAge(row.family_min_age) : null;
    const beforeSorted = [...(row.before ?? [])].map(String).sort().join("|");
    const afterSorted = [...nextFilters].sort().join("|");
    const ageChanged = (row.before_family_min_age ?? null) !== nextAge;
    row.after = nextFilters;
    row.after_family_min_age = nextAge;
    row.changed = beforeSorted !== afterSorted || ageChanged;
    if (row.changed) {
      writes.push({
        id: row.id,
        title: row.title,
        before: row.before,
        after: nextFilters,
        before_family_min_age: row.before_family_min_age,
        after_family_min_age: nextAge,
        source: row.source,
        family_min_age_source: row.family_min_age_source,
        reason: row.reason,
        confidence: row.confidence,
      });
    }
  }

  const yes = decisions.filter((d) => d.decision === "yes");
  const yesWithAge = yes.filter((d) => d.family_min_age != null);
  const report = {
    dry_run: !options.write,
    write: options.write,
    total: decisions.length,
    family_friendly_yes: yes.length,
    family_friendly_yes_with_age: yesWithAge.length,
    family_friendly_no: decisions.filter((d) => d.decision === "no").length,
    still_unknown: decisions.filter((d) => d.decision === "unknown").length,
    rows_to_update: writes.length,
    by_source: Object.fromEntries(
      ["family_guide", "kid_safety", "tmdb", "openai", "pending"].map((source) => [
        source,
        decisions.filter((d) => d.source === source && d.decision === "yes")
          .length,
      ])
    ),
    age_histogram: Object.fromEntries(
      [3, 5, 7, 9, 12].map((age) => [
        String(age),
        yes.filter((d) => d.family_min_age === age).length,
      ])
    ),
    yes_titles: yes
      .map((d) =>
        d.family_min_age != null ? `${d.title} (${d.family_min_age}+)` : d.title
      )
      .sort(),
    updates: writes,
    decisions,
  };

  /** @type {Record<string, { title: string, family_min_age: number, source: string | null }>} */
  const ageCatalog = {};
  for (const row of yes) {
    const age = normalizeFamilyMinAge(row.family_min_age);
    if (age == null) continue;
    ageCatalog[row.id] = {
      title: row.title,
      family_min_age: age,
      source: row.family_min_age_source,
    };
  }

  const outPath =
    options.out ||
    path.join(
      ROOT,
      "tmp",
      `family-friendly-mark-${options.write ? "write" : "dry"}-${Date.now()}.json`
    );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);

  const ageCatalogPath = path.join(ROOT, "lib/catalog-family-min-ages.json");
  if (options.write) {
    /** @type {Record<string, { title: string, family_min_age: number, source: string | null }>} */
    let mergedAges = { ...ageCatalog };
    if (options.media && fs.existsSync(ageCatalogPath)) {
      try {
        const previous = JSON.parse(fs.readFileSync(ageCatalogPath, "utf8"));
        const prevFilms =
          previous?.films && typeof previous.films === "object"
            ? previous.films
            : {};
        mergedAges = { ...prevFilms, ...ageCatalog };
        // Drop titles cleared in this scoped run.
        for (const row of decisions) {
          if (row.decision === "no") delete mergedAges[row.id];
        }
      } catch {
        // ignore corrupt sidecar
      }
    }
    fs.writeFileSync(
      ageCatalogPath,
      `${JSON.stringify(
        {
          updated_at: new Date().toISOString().slice(0, 10),
          ages: FAMILY_MIN_AGES_NOTE,
          films: mergedAges,
        },
        null,
        2
      )}\n`
    );
  }

  console.log(
    JSON.stringify(
      {
        dry_run: report.dry_run,
        has_family_min_age_column: hasFamilyMinAgeColumn,
        total: report.total,
        family_friendly_yes: report.family_friendly_yes,
        family_friendly_yes_with_age: report.family_friendly_yes_with_age,
        family_friendly_no: report.family_friendly_no,
        still_unknown: report.still_unknown,
        rows_to_update: report.rows_to_update,
        by_source: report.by_source,
        age_histogram: report.age_histogram,
        report: outPath,
        age_catalog: options.write ? ageCatalogPath : null,
      },
      null,
      2
    )
  );

  if (!options.write) {
    console.error("dry-run: no DB writes");
    return;
  }

  let updated = 0;
  for (const row of writes) {
    /** @type {Record<string, unknown>} */
    const patch = { quick_filters: row.after };
    if (hasFamilyMinAgeColumn) {
      patch.family_min_age = row.after_family_min_age;
    }
    const { error: updateError } = await supabase
      .from("films")
      .update(patch)
      .eq("id", row.id);
    if (updateError) {
      console.warn("update fail", row.title, updateError.message);
      continue;
    }
    updated += 1;
  }
  console.error(`updated ${updated}/${writes.length}`);
  if (!hasFamilyMinAgeColumn) {
    console.error(
      `Wrote ${Object.keys(ageCatalog).length} ages to ${ageCatalogPath}. Apply migration to persist family_min_age on films.`
    );
  }
}

const FAMILY_MIN_AGES_NOTE =
  "Recommended minimum child age for shared family viewing: 3|5|7|9|12.";


main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
