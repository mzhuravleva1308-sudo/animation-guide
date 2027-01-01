import { createClient } from "@supabase/supabase-js";
import { fillImportScreeningFields } from "../lib/enrich-film-import-screening.mjs";
import { applyAppEnv } from "./load-app-env.mjs";
import { parseFilmScopeArgs, resolveScopedFilmIds } from "./film-scope.mjs";

async function main() {
  const scope = parseFilmScopeArgs(process.argv.slice(2));
  if (!scope.scoped) throw new Error("Specify --film-id or --title for screening enrichment");
  applyAppEnv();
  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TMDB_API_KEY } = process.env;
  if (!TMDB_API_KEY?.trim()) return;
  if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase URL and service role key are required");
  }
  const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const filmIds = await resolveScopedFilmIds(supabase, scope);
  const { data: films, error } = await supabase.from("films")
    .select("id,title,original_title,year,director,country,tmdb_id,media_type,image_url,poster_url,external_image_url,quick_filters,family_min_age,scene_still_urls")
    .in("id", filmIds)
    .eq("media_type", "animation")
    .is("scene_still_urls", null);
  if (error) throw error;

  for (const film of films ?? []) {
    const enriched = await fillImportScreeningFields({
      ...film,
      family_min_age: film.family_min_age ?? undefined,
    });
    const patch = {};
    if (enriched.scene_still_urls?.length) patch.scene_still_urls = enriched.scene_still_urls;
    if (film.family_min_age == null && enriched.family_min_age != null) {
      patch.family_min_age = enriched.family_min_age;
    }
    if (film.quick_filters !== enriched.quick_filters) patch.quick_filters = enriched.quick_filters;
    if (!Object.keys(patch).length) continue;
    let update = supabase.from("films").update(patch).eq("id", film.id).is("scene_still_urls", null);
    if (patch.quick_filters) {
      update = update.is("family_min_age", null);
      update = film.quick_filters == null
        ? update.is("quick_filters", null)
        : update.eq("quick_filters", `{${film.quick_filters.map((token) => JSON.stringify(token)).join(",")}}`);
    }
    const { error: updateError } = await update;
    if (updateError) throw updateError;
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
