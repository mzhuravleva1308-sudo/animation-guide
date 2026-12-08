#!/usr/bin/env node
/**
 * Apply editorial Family-friendly ages (and membership) from a closed title map.
 *
 *   FAMILY_FRIENDLY_MARK_CONFIRM=1 APP_ENV=hosted \
 *     node scripts/apply-family-age-editorial.mjs --write
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";
import {
  FAMILY_FRIENDLY_QUICK_FILTER,
  withFamilyFriendlyQuickFilter,
} from "../lib/family-friendly-quick-filter.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** @type {Record<string, 5 | 7 | 9 | 12>} */
export const EDITORIAL_FAMILY_AGE_ROSTER = {
  // 5+
  "Ernest & Celestine": 5,
  "The Big Bad Fox and Other Tales": 5,
  "Minuscule - La Vallée des fourmis perdues": 5,
  "Moomins and the Winter Wonderland": 5,
  "My Neighbor Totoro": 5,
  "The Ape Star": 5,
  "Yuku and the Himalayan Flower": 5,

  // 7+
  "A Boat in the Garden": 7,
  "A Town Called Panic": 7,
  Away: 7,
  "Azur & Asmar: The Princes' Quest": 7,
  "Boy and the World": 7,
  "Chicken for Linda!": 7,
  "Fantastic Mr. Fox": 7,
  Flow: 7,
  "Kiki's Delivery Service": 7,
  "Kirikou and the Sorceress": 7,
  "Little Nicholas: Happy as Can Be": 7,
  "Lu Over the Wall": 7,
  "Mia and the Migoo": 7,
  Mirai: 7,
  "Missing Link": 7,
  "Moomins on the Riviera": 7,
  "My Father's Dragon": 7,
  "My Neighbors the Yamadas": 7,
  "Nahuel and the Magic Book": 7,
  Oink: 7,
  Pachamama: 7,
  "Princes and Princesses": 7,
  "Sirocco and the Kingdom of the Winds": 7,
  "Song of the Sea": 7,
  "Tales from the Magic Garden": 7,
  "Tales of the Night": 7,
  "The Bears' Famous Invasion of Sicily": 7,
  "The Inventor": 7,
  "The Painting": 7,
  "The Point": 7,
  "Tony, Shelly and the Magic Light": 7,
  "The Wonderland": 7,

  // 9+
  "A Cat in Paris": 9,
  "A Letter to Momo": 9,
  "A New Dawn": 9,
  "April and the Extraordinary World": 9,
  "Aunt Hilda!": 9,
  "Big Fish & Begonia": 9,
  ChaO: 9,
  "Children of the Sea": 9,
  Coraline: 9,
  "Corpse Bride": 9,
  "Ethel & Ernest": 9,
  "Even Mice Belong in Heaven": 9,
  Frankenweenie: 9,
  "From Up On Poppy Hill": 9,
  "Ghost Cat Anzu": 9,
  "Jack and the Cuckoo-Clock Heart": 9,
  "James and the Giant Peach": 9,
  "Kensuke's Kingdom": 9,
  "Kubo and the Two Strings": 9,
  "Little Amélie or the Character of Rain": 9,
  "Living Large": 9,
  "Long Way North": 9,
  "Lucy Lost": 9,
  "Ma maman est en Amérique, elle a rencontré Buffalo Bill": 9,
  "Marcel the Shell with Shoes On": 9,
  "Marona's Fantastic Tale": 9,
  "Mary Anning": 9,
  "Okko's Inn": 9,
  ParaNorman: 9,
  "Phantom Boy": 9,
  "Poupelle of Chimney Town": 9,
  Savages: 9,
  "Spirited Away": 9,
  "The Adventures of Mark Twain": 9,
  "The Adventures of Prince Achmed": 9,
  "The Boxtrolls": 9,
  "The Imaginary": 9,
  "The Legend of Hei": 9,
  "The Nightmare Before Christmas": 9,
  "The Prince's Voyage": 9,
  "The Red Turtle": 9,
  "The Secret of Kells": 9,
  "Toys in the Attic": 9,
  "Whisper of the Heart": 9,
  Wolfwalkers: 9,
  Zarafa: 9,
  "The Illusionist": 9,

  // 12+
  "A Story About Fire": 12,
  "Adama: The World of Wind": 12,
  "Dilili in Paris": 12,
  "Dounia and the Princess of Aleppo": 12,
  "Her Blue Sky": 12,
  "Howl's Moving Castle": 12,
  "Iron Boy": 12,
  "Lonely Castle in the Mirror": 12,
  "Look Back": 12,
  "My Life as a Courgette": 12,
  "Nausicaä of the Valley of the Wind": 12,
  Nobody: 12,
  "Olivia and the Invisible Earthquake": 12,
  "Pom Poko": 12,
  "Princess Mononoke": 12,
  "The Girl Who Leapt Through Time": 12,
  "The Glassworker": 12,
  "The Tale of the Princess Kaguya": 12,
  "Tito and the Birds": 12,
  "Totto-Chan: The Little Girl at the Window": 12,
  "Wolf Children": 12,
  "The Triplets of Belleville": 12,
  "Komada – A Whisky Family": 12,
};

async function main() {
  applyAppEnv({ mode: "hosted" });
  const write = process.argv.includes("--write");
  if (write && process.env.FAMILY_FRIENDLY_MARK_CONFIRM !== "1") {
    throw new Error("Refusing write. Set FAMILY_FRIENDLY_MARK_CONFIRM=1");
  }

  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );

  const { data, error } = await sb
    .from("films")
    .select("id, title, quick_filters, family_min_age, catalog_visible")
    .eq("catalog_visible", true);
  if (error) throw error;

  const byTitle = new Map(data.map((row) => [row.title, row]));
  const missing = Object.keys(EDITORIAL_FAMILY_AGE_ROSTER).filter(
    (title) => !byTitle.has(title)
  );
  if (missing.length) {
    console.error("Missing catalog titles:", missing);
    throw new Error(`Roster titles missing from catalog: ${missing.length}`);
  }

  /** @type {object[]} */
  const updates = [];
  const rosterTitles = new Set(Object.keys(EDITORIAL_FAMILY_AGE_ROSTER));

  for (const row of data) {
    const age = EDITORIAL_FAMILY_AGE_ROSTER[row.title];
    const hasToken = Array.isArray(row.quick_filters)
      ? row.quick_filters.includes(FAMILY_FRIENDLY_QUICK_FILTER)
      : false;

    if (age != null) {
      const nextFilters = withFamilyFriendlyQuickFilter(row.quick_filters, true);
      if (
        !hasToken ||
        row.family_min_age !== age ||
        JSON.stringify(nextFilters) !== JSON.stringify(row.quick_filters ?? [])
      ) {
        updates.push({
          id: row.id,
          title: row.title,
          action: "keep",
          before_age: row.family_min_age,
          after_age: age,
          before_filters: row.quick_filters ?? [],
          after_filters: nextFilters,
        });
      }
      continue;
    }

    if (hasToken) {
      updates.push({
        id: row.id,
        title: row.title,
        action: "remove",
        before_age: row.family_min_age,
        after_age: null,
        before_filters: row.quick_filters ?? [],
        after_filters: withFamilyFriendlyQuickFilter(row.quick_filters, false),
      });
    }
  }

  const hist = { 5: 0, 7: 0, 9: 0, 12: 0 };
  for (const age of Object.values(EDITORIAL_FAMILY_AGE_ROSTER)) hist[age] += 1;

  console.log(
    JSON.stringify(
      {
        dry_run: !write,
        roster_size: rosterTitles.size,
        updates: updates.length,
        keep: updates.filter((u) => u.action === "keep").length,
        remove: updates.filter((u) => u.action === "remove").length,
        age_histogram: hist,
        removals: updates.filter((u) => u.action === "remove").map((u) => u.title),
      },
      null,
      2
    )
  );

  if (!write) return;

  for (const row of updates) {
    const { error: upErr } = await sb
      .from("films")
      .update({
        quick_filters: row.after_filters,
        family_min_age: row.after_age,
      })
      .eq("id", row.id);
    if (upErr) throw upErr;
  }

  const { data: kept } = await sb
    .from("films")
    .select("id, title, family_min_age")
    .eq("catalog_visible", true)
    .contains("quick_filters", [FAMILY_FRIENDLY_QUICK_FILTER]);

  const films = {};
  for (const row of kept ?? []) {
    films[row.id] = {
      title: row.title,
      family_min_age: row.family_min_age,
      source: "editorial_roster",
    };
  }
  fs.writeFileSync(
    path.join(ROOT, "lib/catalog-family-min-ages.json"),
    `${JSON.stringify(
      {
        updated_at: new Date().toISOString().slice(0, 10),
        ages: "Recommended minimum child age: 5|7|9|12 (3+ kept empty by editorial policy).",
        films,
      },
      null,
      2
    )}\n`
  );
  console.error(`updated ${updates.length}; family-friendly now ${kept?.length ?? 0}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
