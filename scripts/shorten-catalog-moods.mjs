#!/usr/bin/env node
/**
 * Shorten films.the_mood to one desktop card line for catalog titles
 * that were not already rewritten in the Flow/adults stills batches.
 *
 * Usage:
 *   APP_ENV=hosted node scripts/shorten-catalog-moods.mjs
 *   APP_ENV=hosted node scripts/shorten-catalog-moods.mjs --dry-run --limit=20
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const MAX_CHARS = 78;
const BATCH_SIZE = 20;

/** Titles already rewritten short in prior Flow / adults stills work. */
const ALREADY_SHORTENED = new Set(
  [
    "A Boat in the Garden",
    "Miss Hokusai",
    "Lucy Lost",
    "Louise by the Shore",
    "Sirocco and the Kingdom of the Winds",
    "Long Way North",
    "Boy and the World",
    "Birdboy: The Forgotten Children",
    "Marona's Fantastic Tale",
    "Padak",
    "My Love Affair with Marriage",
    "Blind Willow, Sleeping Woman",
    "The Summit of the Gods",
    "Night Is Short, Walk On Girl",
    "Mars Express",
    "The Girl Without Hands",
    "Unicorn Wars",
    "Buñuel in the Labyrinth of the Turtles",
    "Another Day of Life",
    "Funan",
  ].map((title) => title.toLowerCase())
);

function parseArgs(argv) {
  let dryRun = false;
  let limit = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") dryRun = true;
    if (arg.startsWith("--limit=")) limit = Number(arg.slice("--limit=".length));
    if (arg === "--limit") {
      limit = Number(argv[i + 1]);
      i += 1;
    }
  }
  return { dryRun, limit };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function openaiChat(apiKey, messages) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MOOD_MODEL || "gpt-4o-mini",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages,
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI ${response.status}: ${body.slice(0, 400)}`);
  }
  const json = await response.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty OpenAI response");
  return JSON.parse(content);
}

function normalizeMood(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .replace(/\s+—\s+/g, " — ")
    .trim();
}

async function shortenBatch(apiKey, films) {
  const payload = films.map((film) => ({
    id: film.id,
    title: film.title,
    the_mood: film.the_mood,
  }));

  const result = await openaiChat(apiKey, [
    {
      role: "system",
      content: `You shorten animated-film mood lines for a catalog card.
Return JSON: {"moods":[{"id":"uuid","the_mood":"..."}]}

Rules for each the_mood:
- ONE line, max ${MAX_CHARS} characters including spaces and punctuation
- Form: "Adj/Adj phrase — concrete sensory or visual clause."
- Keep the film's emotional/visual truth; do not invent new plot
- No quotes, no title mention, no trailing period unless needed for abbreviation
- Prefer em dash (—) once
- English only`,
    },
    {
      role: "user",
      content: JSON.stringify({ films: payload }),
    },
  ]);

  const moods = Array.isArray(result?.moods) ? result.moods : [];
  /** @type {Map<string, string>} */
  const byId = new Map();
  for (const row of moods) {
    const id = String(row?.id ?? "").trim();
    const mood = normalizeMood(row?.the_mood);
    if (!id || !mood) continue;
    byId.set(id, mood.slice(0, MAX_CHARS));
  }
  return byId;
}

async function main() {
  applyAppEnv({
    mode: process.env.APP_ENV === "hosted" ? "hosted" : "local",
  });
  const { dryRun, limit } = parseArgs(process.argv.slice(2));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!url || !key) {
    throw new Error("Missing Supabase credentials");
  }
  if (!openaiKey) {
    throw new Error("Missing OPENAI_API_KEY");
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .from("films")
    .select("id,title,the_mood")
    .eq("media_type", "animation")
    .eq("catalog_visible", true)
    .not("the_mood", "is", null)
    .order("title", { ascending: true });
  if (error) throw error;

  let candidates = (data ?? [])
    .map((row) => ({
      id: row.id,
      title: row.title,
      the_mood: normalizeMood(row.the_mood),
    }))
    .filter(
      (row) =>
        row.the_mood &&
        row.the_mood.length > MAX_CHARS &&
        !ALREADY_SHORTENED.has(String(row.title).toLowerCase())
    );

  if (limit && Number.isFinite(limit)) {
    candidates = candidates.slice(0, limit);
  }

  console.log(`candidates ${candidates.length} (max ${MAX_CHARS} chars)`);
  /** @type {Array<{id:string,title:string,before:string,after:string}>} */
  const updates = [];

  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE);
    console.log(
      `batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(candidates.length / BATCH_SIZE)} (${batch.length})`
    );
    let shortened;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        shortened = await shortenBatch(openaiKey, batch);
        break;
      } catch (error) {
        console.warn(
          `retry ${attempt + 1}`,
          error instanceof Error ? error.message : error
        );
        await sleep(1000 * (attempt + 1));
      }
    }
    if (!shortened) {
      throw new Error(`Failed batch starting ${batch[0]?.title}`);
    }

    for (const film of batch) {
      let after = shortened.get(film.id);
      if (!after) {
        console.warn("missing", film.title);
        continue;
      }
      after = normalizeMood(after);
      if (after.length > MAX_CHARS) {
        after = after.slice(0, MAX_CHARS).replace(/\s+\S*$/, "").trim();
      }
      if (after.length < 20) {
        console.warn("too short, skip", film.title, after);
        continue;
      }
      updates.push({
        id: film.id,
        title: film.title,
        before: film.the_mood,
        after,
      });
    }
    await sleep(200);
  }

  const reportPath = path.join(
    REPO_ROOT,
    "tmp",
    `shorten-catalog-moods-${Date.now()}.json`
  );
  writeFileSync(
    reportPath,
    `${JSON.stringify({ maxChars: MAX_CHARS, updates }, null, 2)}\n`
  );
  console.log(`report ${reportPath} (${updates.length} updates)`);

  if (dryRun) {
    console.log("dry-run: no DB writes");
    return;
  }

  let written = 0;
  for (const row of updates) {
    const { error: updateError } = await supabase
      .from("films")
      .update({
        the_mood: row.after,
      })
      .eq("id", row.id);
    if (updateError) {
      console.warn("update fail", row.title, updateError.message);
      continue;
    }
    written += 1;
  }
  console.log(`updated ${written}/${updates.length}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
