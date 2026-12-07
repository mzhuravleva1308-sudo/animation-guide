/**
 * Research primary_country for co-productions (null primary) via OpenAI web search.
 *
 *   APP_ENV=hosted node scripts/research-primary-country.mjs --dry-run --limit=20
 *   APP_ENV=hosted node scripts/research-primary-country.mjs --apply --media=animation
 *   APP_ENV=hosted node scripts/research-primary-country.mjs --apply --limit=10
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";
import {
  PRIMARY_COUNTRY_RESEARCH_BRIEF,
  normalizeProductionCountries,
  resolvePrimaryCountry,
} from "../lib/film-production-countries.mjs";
import { MEDIA_TYPE } from "../lib/media-type.mjs";
import { parseJsonFromModelText } from "../lib/film-discovery-workflow.mjs";

applyAppEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const limitArg = argv.find((arg) => arg.startsWith("--limit="));
  const mediaArg = argv.find((arg) => arg.startsWith("--media="));
  return {
    dryRun: !argv.includes("--apply"),
    apply: argv.includes("--apply"),
    limit: limitArg ? Number(limitArg.slice("--limit=".length)) : null,
    media: mediaArg?.slice("--media=".length) || MEDIA_TYPE.animation,
    concurrency: Number(
      argv.find((arg) => arg.startsWith("--concurrency="))?.split("=")[1] ?? 3
    ),
  };
}

function extractOutputText(response) {
  if (typeof response?.output_text === "string" && response.output_text.trim()) {
    return response.output_text;
  }
  const chunks = [];
  for (const item of response?.output ?? []) {
    if (item?.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part?.type === "output_text" && part.text) chunks.push(part.text);
    }
  }
  return chunks.join("\n");
}

/**
 * @param {import("openai").default} openai
 * @param {object} film
 */
function isValidHttpUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Enforce evidence gates after model output (do not trust claimed confidence).
 * @param {object} parsed
 * @param {string | null} proposed
 */
function enforceEvidenceGates(parsed, proposed) {
  let confidence = String(parsed?.confidence ?? "none").toLowerCase();
  if (!["high", "medium", "low", "none"].includes(confidence)) {
    confidence = "none";
  }

  const criterion = parsed?.criterion ?? null;
  const quotation = String(parsed?.quotation ?? "").trim();
  const sources = Array.isArray(parsed?.sources)
    ? parsed.sources.map((s) => String(s).trim()).filter(isValidHttpUrl).slice(0, 5)
    : [];
  let researchStatus = String(parsed?.research_status ?? "")
    .toLowerCase()
    .trim();
  if (
    !["ok", "inconclusive", "conflict", "error"].includes(researchStatus)
  ) {
    researchStatus =
      proposed == null
        ? confidence === "none"
          ? "inconclusive"
          : "ok"
        : "ok";
  }

  const demotions = [];

  if (researchStatus === "conflict" || researchStatus === "error") {
    return {
      proposed_primary: null,
      confidence: "none",
      criterion,
      quotation: quotation || null,
      sources,
      research_status: researchStatus,
      demotions: ["status_forces_null"],
    };
  }

  if (criterion === "director_team" && confidence === "high") {
    confidence = "medium";
    demotions.push("director_team_not_high");
  }

  if (confidence === "high") {
    if (!quotation) {
      confidence = "medium";
      demotions.push("high_missing_quotation");
    }
    if (sources.length === 0) {
      confidence = confidence === "high" ? "medium" : confidence;
      demotions.push("high_missing_source_url");
    }
    if (
      criterion === "majority_co_production" ||
      criterion === "financing" ||
      criterion === "lead_producer"
    ) {
      // Keep criterion; prompt owns semantic fit. Gate is quote+URL above.
    }
  }

  if (proposed == null) {
    confidence = "none";
    if (researchStatus === "ok") researchStatus = "inconclusive";
  }

  // Indirect / demoted evidence cannot stay high.
  if (demotions.length > 0 && confidence === "high") {
    confidence = "medium";
  }

  return {
    proposed_primary: proposed,
    confidence,
    criterion,
    quotation: quotation || null,
    sources,
    research_status: researchStatus,
    demotions,
  };
}

async function researchPrimaryCountry(openai, film, model) {
  const productionCountries = normalizeProductionCountries(
    film.production_countries?.length
      ? film.production_countries
      : film.country
  );

  const response = await openai.responses.create({
    model,
    temperature: 0,
    tools: [{ type: "web_search_preview" }],
    tool_choice: "auto",
    input: [
      {
        role: "developer",
        content: `${PRIMARY_COUNTRY_RESEARCH_BRIEF}

Use web search (festival pages, national film institutes, production notes, trade press).
Return ONLY JSON:
{"primary_country":"<exact name from production_countries>"|null,"confidence":"high"|"medium"|"low"|"none","criterion":"majority_co_production"|"financing"|"lead_producer"|"creative_initiative"|"director_team"|null,"quotation":"verbatim supporting quote or empty string","rationale":"one short sentence","sources":["https://..."],"research_status":"ok"|"inconclusive"|"conflict"|"error"}

Rules:
- primary_country MUST be one of production_countries, or null
- Prefer null over a guess
- quotation is required for confidence high (verbatim from a source)
- sources must be real http(s) URLs you actually used; never invent them
- research_status=conflict when reliable sources disagree; error when the lookup failed; inconclusive when evidence is insufficient
- Ignore list order and company counts as deciding signals`,
      },
      {
        role: "user",
        content: JSON.stringify({
          title: film.title,
          year: film.year,
          director: film.director,
          production_countries: productionCountries,
          country_legacy: film.country,
          tmdb_id: film.tmdb_id,
        }),
      },
    ],
  });

  const content = extractOutputText(response);
  let parsed;
  try {
    parsed = parseJsonFromModelText(content);
  } catch (err) {
    return {
      id: film.id,
      title: film.title,
      year: film.year,
      production_countries: productionCountries,
      proposed_primary: null,
      confidence: "none",
      criterion: null,
      quotation: null,
      rationale: err instanceof Error ? err.message : String(err),
      sources: [],
      research_status: "error",
      demotions: [],
      rejected_invalid_primary: false,
      parse_error: true,
    };
  }

  if (!parsed || typeof parsed !== "object") {
    return {
      id: film.id,
      title: film.title,
      year: film.year,
      production_countries: productionCountries,
      proposed_primary: null,
      confidence: "none",
      criterion: null,
      quotation: null,
      rationale: "Model response is not valid JSON",
      sources: [],
      research_status: "error",
      demotions: [],
      rejected_invalid_primary: false,
      parse_error: true,
    };
  }

  const proposed = resolvePrimaryCountry(
    productionCountries,
    parsed?.primary_country
  );
  const ok =
    proposed == null ||
    productionCountries.some((country) => country === proposed);
  const gated = enforceEvidenceGates(parsed, ok ? proposed : null);

  return {
    id: film.id,
    title: film.title,
    year: film.year,
    production_countries: productionCountries,
    proposed_primary: gated.proposed_primary,
    confidence: gated.confidence,
    criterion: gated.criterion,
    quotation: gated.quotation,
    rationale: String(parsed?.rationale ?? "").trim() || null,
    sources: gated.sources,
    research_status: gated.research_status,
    demotions: gated.demotions,
    rejected_invalid_primary: !ok ? parsed?.primary_country ?? true : false,
  };
}

async function mapPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(
    Array.from({ length: Math.max(1, concurrency) }, () => worker())
  );
  return results;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!url || !key) throw new Error("Missing Supabase env");
  if (!openaiKey) throw new Error("Missing OPENAI_API_KEY");

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const openai = new OpenAI({ apiKey: openaiKey });
  const model =
    process.env.PRIMARY_COUNTRY_RESEARCH_MODEL ||
    process.env.WEEKLY_FILM_DISCOVERY_MODEL ||
    "gpt-4.1-mini";

  let query = supabase
    .from("films")
    .select(
      "id, title, year, director, country, production_countries, primary_country, tmdb_id, media_type, catalog_visible"
    )
    .eq("media_type", options.media)
    .eq("catalog_visible", true)
    .is("primary_country", null)
    .order("year", { ascending: false })
    .order("title", { ascending: true });

  if (options.limit != null && Number.isFinite(options.limit)) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  const films = data ?? [];
  console.error(
    `Researching ${films.length} ${options.media} films without primary_country (model=${model}, apply=${options.apply})`
  );

  const rows = await mapPool(films, options.concurrency, async (film, index) => {
    process.stderr.write(`[${index + 1}/${films.length}] ${film.title}\n`);
    try {
      return await researchPrimaryCountry(openai, film, model);
    } catch (err) {
      return {
        id: film.id,
        title: film.title,
        year: film.year,
        production_countries: film.production_countries,
        proposed_primary: null,
        confidence: "none",
        criterion: null,
        quotation: null,
        rationale: err instanceof Error ? err.message : String(err),
        sources: [],
        research_status: "error",
        demotions: [],
        error: true,
      };
    }
  });

  const applyable = rows.filter((row) => {
    if (!row.proposed_primary) return false;
    if (row.research_status !== "ok") return false;
    if (row.confidence === "high") {
      return Boolean(row.quotation) && (row.sources?.length ?? 0) > 0;
    }
    return row.confidence === "medium";
  });

  let updated = 0;
  if (options.apply) {
    for (const row of applyable) {
      const { error: updateError } = await supabase
        .from("films")
        .update({ primary_country: row.proposed_primary })
        .eq("id", row.id);
      if (updateError) {
        console.error(`Update failed ${row.title}: ${updateError.message}`);
        continue;
      }
      updated += 1;
    }
  }

  const summary = {
    scanned: rows.length,
    high: rows.filter((r) => r.confidence === "high").length,
    medium: rows.filter((r) => r.confidence === "medium").length,
    low: rows.filter((r) => r.confidence === "low").length,
    none: rows.filter((r) => r.confidence === "none").length,
    research_ok: rows.filter((r) => r.research_status === "ok").length,
    inconclusive: rows.filter((r) => r.research_status === "inconclusive")
      .length,
    conflict: rows.filter((r) => r.research_status === "conflict").length,
    research_error: rows.filter((r) => r.research_status === "error").length,
    demoted: rows.filter((r) => (r.demotions ?? []).length > 0).length,
    proposed_non_null: rows.filter((r) => r.proposed_primary).length,
    applyable: applyable.length,
    updated,
    dryRun: options.dryRun,
  };

  const outPath = path.join(
    ROOT,
    "tmp",
    `primary-country-research-${options.media}-${Date.now()}.json`
  );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify({ summary, rows }, null, 2),
    "utf8"
  );

  console.log(JSON.stringify({ summary, report: outPath }, null, 2));
  console.log("\nSample decisions:");
  for (const row of rows.slice(0, 25)) {
    console.log(
      `- ${row.title} (${row.year}) → ${row.proposed_primary ?? "null"} [${row.confidence}] ${row.criterion ?? ""} ${row.rationale ?? ""}`
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
