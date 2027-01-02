import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { applyAppEnv } from "./load-app-env.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const DEFAULT_MIGRATION_FILES = [
  "supabase/migrations/20260629_add_film_semantic_descriptions.sql",
  "supabase/migrations/20260630_add_film_editorial_copy.sql",
  "supabase/migrations/20260719_add_film_catalog_visible.sql",
  "supabase/migrations/20260807_film_discovery_candidates_media.sql",
  "supabase/migrations/20260808_film_discovery_candidates_content.sql",
  "supabase/migrations/20260808_film_discovery_candidates_aesthetic_tags.sql",
  "supabase/migrations/20260808_film_discovery_candidates_quick_filters.sql",
  "supabase/migrations/20260808_film_discovery_candidates_festival_recognitions.sql",
  "supabase/migrations/20260808_film_discovery_candidates_has_festival.sql",
  "supabase/migrations/20260816_live_action_visual_world_storytelling.sql",
  "supabase/migrations/20260816_live_action_cold_start_top20.sql",
  "supabase/migrations/20260816_live_action_material_fact.sql",
  "supabase/migrations/20261016_profile_film_lists_note.sql",
  "supabase/migrations/20261018_film_rating_details.sql",
  "supabase/migrations/20261019_profile_film_scores_native_3axis.sql",
  "supabase/migrations/20261019_profile_film_lists_vibe_hidden.sql",
  "supabase/migrations/20261020_films_plot_charge.sql",
  "supabase/migrations/20261028_film_discovery_candidates_review_flags.sql",
  "supabase/migrations/20261102_films_watch_availability.sql",
  "supabase/migrations/20261122_film_rating_details_enqueue_score_rebuild.sql",
  "supabase/migrations/20261208_films_family_min_age.sql",
  "supabase/migrations/20261225_guest_onboarding_score_jobs.sql",
  "supabase/migrations/20261226_guest_onboarding_email_bind.sql",
  "supabase/migrations/20261228_profile_score_worker_skip_idle.sql",
  "supabase/migrations/20261228_score_replace_statement_timeout.sql",
  "supabase/migrations/20261228_restrict_films_anon_select.sql",
  "supabase/migrations/20261228_public_content_cache_invalidation.sql",
  "supabase/migrations/20261231_seed_for_adults_quick_filter.sql",
  "supabase/migrations/20270101_film_scene_stills_and_discovery_age.sql",
  "supabase/migrations/20270103_film_scene_stills_storage.sql",
];

function parseArgs(argv) {
  let dbPassword = process.env.SUPABASE_DB_PASSWORD?.trim() || null;
  let databaseUrl = process.env.DATABASE_URL?.trim() || null;
  /** @type {string[]} */
  let onlyFiles = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--db-password") {
      dbPassword = argv[index + 1]?.trim() || null;
      index += 1;
      continue;
    }

    if (arg.startsWith("--db-password=")) {
      dbPassword = arg.slice("--db-password=".length).trim() || null;
      continue;
    }

    if (arg === "--database-url") {
      databaseUrl = argv[index + 1]?.trim() || null;
      index += 1;
      continue;
    }

    if (arg.startsWith("--database-url=")) {
      databaseUrl = arg.slice("--database-url=".length).trim() || null;
      continue;
    }

    if (arg === "--file" || arg === "--only") {
      const value = argv[index + 1]?.trim();
      if (!value) {
        throw new Error(`${arg} requires a migration path`);
      }
      onlyFiles.push(value);
      index += 1;
      continue;
    }

    if (arg.startsWith("--file=") || arg.startsWith("--only=")) {
      const value = arg.slice(arg.indexOf("=") + 1).trim();
      if (!value) {
        throw new Error(`${arg} requires a migration path`);
      }
      onlyFiles.push(value);
    }
  }

  return { dbPassword, databaseUrl, onlyFiles };
}

function getProjectRef(supabaseUrl) {
  const match = supabaseUrl?.match(/^https:\/\/([^.]+)\.supabase\.co/i);
  if (!match) {
    throw new Error(`Could not parse Supabase project ref from ${supabaseUrl}`);
  }

  return match[1];
}

function readAccessToken() {
  if (process.env.SUPABASE_ACCESS_TOKEN?.trim()) {
    return process.env.SUPABASE_ACCESS_TOKEN.trim();
  }

  const tokenPath = path.join(os.homedir(), ".supabase", "access-token");
  if (fs.existsSync(tokenPath)) {
    return fs.readFileSync(tokenPath, "utf8").trim();
  }

  return null;
}

function buildDatabaseUrl(projectRef, dbPassword) {
  return `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${projectRef}.supabase.co:5432/postgres`;
}

async function applyViaManagementApi(projectRef, accessToken, sql) {
  const response = await fetch(
    `https://api.supabase.com/v1/projects/${projectRef}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: sql }),
    }
  );

  const body = await response.text();
  if (!response.ok) {
    throw new Error(
      `Management API query failed (${response.status}): ${body.slice(0, 500)}`
    );
  }
}

async function applyViaPostgres(databaseUrl, sql) {
  const client = new pg.Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

async function main() {
  applyAppEnv({ mode: "hosted" });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL for hosted mode");
  }

  const projectRef = getProjectRef(supabaseUrl);
  const { dbPassword, databaseUrl, onlyFiles } = parseArgs(process.argv.slice(2));
  const accessToken = readAccessToken();
  const resolvedDatabaseUrl =
    databaseUrl || (dbPassword ? buildDatabaseUrl(projectRef, dbPassword) : null);

  const migrationFiles =
    onlyFiles.length > 0 ? onlyFiles : DEFAULT_MIGRATION_FILES;

  for (const relativePath of migrationFiles) {
    const filePath = path.join(REPO_ROOT, relativePath);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Migration file not found: ${relativePath}`);
    }
    const sql = fs.readFileSync(filePath, "utf8");

    console.log(`Applying ${relativePath}...`);

    if (accessToken) {
      await applyViaManagementApi(projectRef, accessToken, sql);
    } else if (resolvedDatabaseUrl) {
      await applyViaPostgres(resolvedDatabaseUrl, sql);
    } else {
      throw new Error(
        "Hosted migration requires SUPABASE_ACCESS_TOKEN, DATABASE_URL, or SUPABASE_DB_PASSWORD."
      );
    }
  }

  console.log("Hosted migrations applied.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
