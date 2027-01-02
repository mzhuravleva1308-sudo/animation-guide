import { cache } from "react";
import { unstable_cache } from "next/cache";
import { publicContentCacheOptions } from "@/lib/public-content-cache";
import { attachPublicFestivalBadges } from "@/lib/attach-public-festival-badges";
import { attachCatalogFilmStills } from "@/lib/catalog-film-stills";
import { normalizeWatchAvailability } from "@/lib/film-watch-availability.mjs";
import {
  PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITHOUT_WATCH,
  PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITH_WATCH,
  PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH,
  PUBLIC_CATALOG_FILM_FIELDS_WITHOUT_WATCH,
  selectWithFilmSceneStills,
  isMissingFamilyMinAgeColumnError,
  isMissingProductionCountriesColumnError,
  isMissingWatchAvailabilityColumnError,
  resolvePublicCatalogFilmSelect,
} from "@/lib/films-select-fields.mjs";
import { buildTechniqueOrFilter } from "@/lib/animation-technique-filters.mjs";
import {
  buildCatalogCountryOrFilter,
  buildCatalogFamilyMinAgesFilter,
  buildCatalogProductionCountriesFilter,
  buildCatalogQuickFiltersFilter,
  buildCatalogTechniquesFilter,
  buildCatalogYearsFilter,
  filmHasWhereToWatch,
  filmMatchesCatalogFilterYears,
  filmMatchesCatalogFilterCountries,
  filmMatchesCatalogFilterFamilyMinAges,
  filmMatchesCatalogFilterQuickFilters,
  filmMatchesCatalogFilterTechniques,
  isCatalogFilterGuide,
  resolveCatalogFilterGuide,
  sortCatalogFilterFilms,
} from "@/lib/guides/catalog-filter-guide.mjs";
import {
  listGuideFilmTitles,
  listGuidePreviewTitles,
  resolveGuideAnchorFilm,
  resolveGuideFilms,
} from "@/lib/guides/resolve-guide-films.mjs";
import {
  getAuthUserSummary,
  type AuthUserSummary,
} from "@/lib/auth/session";
import { loadCatalogUpdatedLabel } from "@/lib/load-catalog-last-updated";
import { MEDIA_TYPE } from "@/lib/media-type";
import { normalizeFilms } from "@/lib/normalize-film";
import {
  applyPublicCatalogMediaTypeFilter,
  applyPublicCatalogVisibilityFilter,
} from "@/lib/public-catalog-films.mjs";
import { supabase } from "@/lib/supabase";
import { getAdminSupabase } from "@/lib/supabase/admin";
import type { FestivalBadge } from "@/types/festival-badge";
import type { Film } from "@/types/film";

type GuidePageContent = {
  slug: string;
  h1: string;
  documentTitle?: string;
  metaDescription?: string;
  intro: string[];
  personalNote: string;
  cta: { href: string; label: string };
  relatedGuides?: { href: string; label: string }[];
  anchorTitle?: string;
  catalogFilter?: {
    countries?: string[];
    familyMinAges?: Array<3 | 5 | 7 | 9 | 12 | number>;
    quickFilters?: string[];
    techniques?: string[];
    awardWinners?: boolean;
    years?: number[];
    includeWithoutWatch?: boolean;
    sort?: "year-desc" | "year-asc" | "title";
    groupHeading?: string;
  };
  groups: {
    heading: string;
    description?: string;
    films: (
      | { title: string; note?: string; stills?: string[]; kind?: "catalog" }
      | {
          kind: "short";
          title: string;
          year: number;
          runtimeLabel: string;
          watchUrl: string;
          trailerUrl?: string;
          country?: string;
          director?: string;
          posterUrl?: string;
          posterAspect?: "portrait" | "landscape";
          note?: string;
          awards?: string;
          stills?: string[];
        }
      | { kind: "prose"; text: string }
      | {
          kind: "guidePreview";
          href: string;
          label: string;
          blurb?: string;
          titles: string[];
        }
      | {
          kind: "guideCard";
          href: string;
          label: string;
          blurb?: string;
          imageSrc?: string;
          imageAlt?: string;
          ctaLabel?: string;
          placeholder?: boolean;
        }
    )[];
  }[];
};

function guideTitlesToLoad(guide: GuidePageContent): string[] {
  const titles = [
    ...listGuideFilmTitles(guide),
    ...listGuidePreviewTitles(guide),
    ...(guide.anchorTitle ? [guide.anchorTitle] : []),
  ];
  return [...new Set(titles.map((title) => String(title ?? "").trim()).filter(Boolean))];
}

/** Watch button only needs presence; drop regions/deep-links from the RSC payload. */
function compactGuideFilmForClient(film: Film): Film {
  const watch = normalizeWatchAvailability(film.watch_availability);
  const watch_availability = watch?.offers.length
    ? {
        source: "tmdb" as const,
        checked_at: watch.checked_at,
        tmdb_id: watch.tmdb_id,
        offers: [
          {
            provider: "available",
            type: "flatrate" as const,
            regions: ["US"],
          },
        ],
      }
    : null;

  const festival_badges = Array.isArray(film.festival_badges)
    ? film.festival_badges.map(
        (badge): FestivalBadge => ({
          id: badge.id,
          label: badge.label,
          fullName: "",
          description: "",
          color: "",
          backgroundColor: "",
        })
      )
    : film.festival_badges;

  return attachCatalogFilmStills({
    ...film,
    watch_availability,
    festival_badges,
  });
}

async function finalizeGuideFilmRows(
  result: { data: unknown; error: { message?: string } | null }
): Promise<{ films: Film[]; loadError: string | null }> {
  if (result.error) {
    if (
      process.env.ALLOW_LOCAL_STACK_ENV === "1" &&
      /invalid api key/i.test(String(result.error.message ?? ""))
    ) {
      // Local pre-release builds can run without hosted Supabase credentials.
      return { films: [], loadError: null };
    }
    return { films: [], loadError: result.error.message ?? "Film load failed" };
  }

  const normalized = normalizeFilms((result.data as Film[] | null) ?? []);
  const withBadges = await attachPublicFestivalBadges(supabase, normalized);
  return {
    films: withBadges.map(compactGuideFilmForClient),
    loadError: null,
  };
}

function guideFilmSelectForError(message: string | null | undefined): string {
  return resolvePublicCatalogFilmSelect(message, { withWatch: true });
}

async function loadGuideFilmsByTitles(titles: string[]): Promise<{
  films: Film[];
  loadError: string | null;
}> {
  if (titles.length === 0) {
    return { films: [], loadError: null };
  }

  const load = (select: string) => selectWithFilmSceneStills(select, (fields) =>
    applyPublicCatalogMediaTypeFilter(
      applyPublicCatalogVisibilityFilter(
        getAdminSupabase().from("films").select(fields).in("title", titles)
      ),
      MEDIA_TYPE.animation
    )
  );
  let result = await load(PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH);

  if (
    result.error &&
    (isMissingWatchAvailabilityColumnError(result.error.message) ||
      isMissingProductionCountriesColumnError(result.error.message) ||
      isMissingFamilyMinAgeColumnError(result.error.message))
  ) {
    result = await load(guideFilmSelectForError(result.error.message));
  }

  return finalizeGuideFilmRows(result);
}

async function loadGuideFilmsByCatalogFilter(guide: GuidePageContent): Promise<{
  films: Film[];
  loadError: string | null;
}> {
  const countries = guide.catalogFilter?.countries ?? [];
  const familyMinAges = buildCatalogFamilyMinAgesFilter(
    guide.catalogFilter?.familyMinAges ?? []
  );
  const productionCountries = buildCatalogProductionCountriesFilter(countries);
  const legacyOrFilter = buildCatalogCountryOrFilter(countries);
  const quickFilters = buildCatalogQuickFiltersFilter(
    guide.catalogFilter?.quickFilters
  );
  const techniques = buildCatalogTechniquesFilter(
    guide.catalogFilter?.techniques
  );
  const techniqueOrFilter = buildTechniqueOrFilter(techniques);
  const awardWinners = guide.catalogFilter?.awardWinners === true;
  const catalogYears = buildCatalogYearsFilter(guide.catalogFilter?.years);

  if (awardWinners) {
    const awardIds = await loadAwardWinningFilmIds();
    if (awardIds.length === 0) {
      return { films: [], loadError: null };
    }

    const loadByIds = (select: string) =>
      selectWithFilmSceneStills(select, (fields) =>
        applyPublicCatalogMediaTypeFilter(
          applyPublicCatalogVisibilityFilter(
            getAdminSupabase()
              .from("films")
              .select(fields)
              .in("id", awardIds)
              .limit(1000)
          ),
          MEDIA_TYPE.animation
        )
      );

    let result = await loadByIds(PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH);
    if (
      result.error &&
      (isMissingWatchAvailabilityColumnError(result.error.message) ||
        isMissingFamilyMinAgeColumnError(result.error.message) ||
        isMissingProductionCountriesColumnError(result.error.message))
    ) {
      result = await loadByIds(guideFilmSelectForError(result.error.message));
    }

    const loaded = await finalizeGuideFilmRows(result);
    if (loaded.loadError) {
      return loaded;
    }

    const includeWithoutWatch =
      guide.catalogFilter?.includeWithoutWatch === true;
    const matched = sortCatalogFilterFilms(
      loaded.films.filter((film) => {
        if (!film.id || !awardIds.includes(film.id)) {
          return false;
        }
        if (!filmMatchesCatalogFilterYears(film, catalogYears)) {
          return false;
        }
        if (!includeWithoutWatch && !filmHasWhereToWatch(film)) {
          return false;
        }
        return true;
      }),
      guide.catalogFilter?.sort
    );

    return {
      films: matched,
      loadError: null,
    };
  }

  if (techniqueOrFilter) {
    const loadTechniques = (select: string) => selectWithFilmSceneStills(select, (fields) =>
      applyPublicCatalogMediaTypeFilter(
        applyPublicCatalogVisibilityFilter(
          getAdminSupabase()
            .from("films")
            .select(fields)
            .or(techniqueOrFilter)
            .limit(1000)
        ),
        MEDIA_TYPE.animation
      )
    );

    let result = await loadTechniques(PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH);
    if (
      result.error &&
      (isMissingWatchAvailabilityColumnError(result.error.message) ||
        isMissingFamilyMinAgeColumnError(result.error.message) ||
        isMissingProductionCountriesColumnError(result.error.message))
    ) {
      result = await loadTechniques(guideFilmSelectForError(result.error.message));
    }

    const loaded = await finalizeGuideFilmRows(result);
    if (loaded.loadError) {
      return loaded;
    }

    return {
      films: loaded.films.filter((film) =>
        filmMatchesCatalogFilterTechniques(film, techniques)
      ),
      loadError: null,
    };
  }

  if (quickFilters.length > 0) {
    const loadTagged = (select: string) => selectWithFilmSceneStills(select, (fields) =>
      applyPublicCatalogMediaTypeFilter(
        applyPublicCatalogVisibilityFilter(
          getAdminSupabase()
            .from("films")
            .select(fields)
            .overlaps("quick_filters", quickFilters)
            .limit(1000)
        ),
        MEDIA_TYPE.animation
      )
    );

    let result = await loadTagged(PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH);
    if (
      result.error &&
      (isMissingWatchAvailabilityColumnError(result.error.message) ||
        isMissingFamilyMinAgeColumnError(result.error.message) ||
        isMissingProductionCountriesColumnError(result.error.message))
    ) {
      result = await loadTagged(guideFilmSelectForError(result.error.message));
    }

    const loaded = await finalizeGuideFilmRows(result);
    if (loaded.loadError) {
      return loaded;
    }

    return {
      films: loaded.films.filter((film) =>
        filmMatchesCatalogFilterQuickFilters(film, quickFilters)
      ),
      loadError: null,
    };
  }

  if (familyMinAges.length > 0) {
    const loadAges = (select: string) => selectWithFilmSceneStills(select, (fields) =>
      applyPublicCatalogMediaTypeFilter(
      applyPublicCatalogVisibilityFilter(
        getAdminSupabase()
          .from("films")
          .select(fields)
          .in("family_min_age", familyMinAges)
          .limit(1000)
      ),
      MEDIA_TYPE.animation
      )
    );
    let result = await loadAges(PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH);

    if (
      result.error &&
      (isMissingWatchAvailabilityColumnError(result.error.message) ||
        isMissingFamilyMinAgeColumnError(result.error.message) ||
        isMissingProductionCountriesColumnError(result.error.message))
    ) {
      if (isMissingFamilyMinAgeColumnError(result.error.message)) {
        return { films: [], loadError: null };
      }
      result = await loadAges(guideFilmSelectForError(result.error.message));
    }

    const loaded = await finalizeGuideFilmRows(result);
    if (loaded.loadError) {
      return loaded;
    }

    return {
      films: loaded.films.filter((film) =>
        filmMatchesCatalogFilterFamilyMinAges(film, familyMinAges)
      ),
      loadError: null,
    };
  }

  if (productionCountries.length === 0 && !legacyOrFilter) {
    return { films: [], loadError: null };
  }

  const loadCountries = (select: string, usePrimary: boolean) =>
    selectWithFilmSceneStills(select, (fields) => {
      const query = getAdminSupabase().from("films").select(fields).limit(1000);
      return applyPublicCatalogMediaTypeFilter(
        applyPublicCatalogVisibilityFilter(usePrimary
          ? query.in("primary_country", productionCountries)
          : query.or(legacyOrFilter as string)),
        MEDIA_TYPE.animation
      );
    });
  let result = await loadCountries(PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH, productionCountries.length > 0);

  if (
    result.error &&
    (isMissingWatchAvailabilityColumnError(result.error.message) ||
      isMissingProductionCountriesColumnError(result.error.message) ||
      isMissingFamilyMinAgeColumnError(result.error.message))
  ) {
    const missingProduction = isMissingProductionCountriesColumnError(
      result.error.message
    );
    if (missingProduction && !legacyOrFilter) {
      if (
        process.env.ALLOW_LOCAL_STACK_ENV === "1" &&
        /invalid api key/i.test(String(result.error.message ?? ""))
      ) {
        return { films: [], loadError: null };
      }
      return { films: [], loadError: result.error.message };
    }
    result = await loadCountries(
      guideFilmSelectForError(result.error.message),
      !missingProduction && productionCountries.length > 0
    );
  }

  const loaded = await finalizeGuideFilmRows(result);
  if (loaded.loadError) {
    return loaded;
  }

  return {
    films: loaded.films.filter((film) =>
      filmMatchesCatalogFilterCountries(film, countries)
    ),
    loadError: null,
  };
}

async function loadAwardWinningFilmIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from("film_festival_recognitions")
    .select("film_id")
    .eq("import_source", "manual_verified_major_awards_v1")
    .eq("recognition_type", "award")
    .in("award_result", ["grand_prize", "winner", "jury_prize", "mention"]);

  if (error) {
    console.error("[guide] award winners load error", error);
    return [];
  }

  return Array.from(
    new Set(
      ((data as { film_id?: string | null }[] | null) ?? [])
        .map((row) => row.film_id)
        .filter((filmId): filmId is string => Boolean(filmId))
    )
  );
}

const EMPTY_GUIDE_VIEWER_STATE = {
  initialFilmRatings: {} as Record<string, number>,
  initialSavedFilmIds: [] as string[],
  initialRatingUpdatedAtMs: {} as Record<string, number>,
  initialSavedAtMs: {} as Record<string, number>,
};

async function loadGuideViewerState(profileId: string | null): Promise<{
  initialFilmRatings: Record<string, number>;
  initialSavedFilmIds: string[];
  initialRatingUpdatedAtMs: Record<string, number>;
  initialSavedAtMs: Record<string, number>;
}> {
  if (!profileId) {
    return EMPTY_GUIDE_VIEWER_STATE;
  }

  try {
    const admin = getAdminSupabase();
    const [ratingsResult, savedResult] = await Promise.all([
      admin
        .from("film_ratings")
        .select("film_id, rating, updated_at")
        .eq("profile_id", profileId),
      admin
        .from("profile_film_lists")
        .select("film_id, created_at")
        .eq("profile_id", profileId)
        .eq("list_type", "to_watch"),
    ]);

    if (ratingsResult.error) {
      console.error("[guide] ratings load error", ratingsResult.error);
    }
    if (savedResult.error) {
      console.error("[guide] saved list load error", savedResult.error);
    }

    const initialFilmRatings: Record<string, number> = {};
    const initialRatingUpdatedAtMs: Record<string, number> = {};
    for (const row of (ratingsResult.data as
      | { film_id: string; rating: number; updated_at?: string | null }[]
      | null) ?? []) {
      if (!row.film_id || typeof row.rating !== "number") continue;
      initialFilmRatings[row.film_id] = row.rating;
      if (row.updated_at) {
        const ms = Date.parse(row.updated_at);
        if (Number.isFinite(ms)) {
          initialRatingUpdatedAtMs[row.film_id] = ms;
        }
      }
    }

    const initialSavedFilmIds: string[] = [];
    const initialSavedAtMs: Record<string, number> = {};
    for (const row of (savedResult.data as
      | { film_id: string; created_at?: string | null }[]
      | null) ?? []) {
      if (!row.film_id) continue;
      initialSavedFilmIds.push(row.film_id);
      if (row.created_at) {
        const ms = Date.parse(row.created_at);
        if (Number.isFinite(ms)) {
          initialSavedAtMs[row.film_id] = ms;
        }
      }
    }

    return {
      initialFilmRatings,
      initialSavedFilmIds,
      initialRatingUpdatedAtMs,
      initialSavedAtMs,
    };
  } catch (error) {
    console.error("[guide] viewer state unavailable", error);
    return EMPTY_GUIDE_VIEWER_STATE;
  }
}

async function loadGuidePageUncached(guide: GuidePageContent) {
  const filterGuide = isCatalogFilterGuide(guide);
  const titles = filterGuide ? [] : guideTitlesToLoad(guide);

  const [filmsResult, catalogUpdatedLabel, awardWinningFilmIds] =
    await Promise.all([
      filterGuide
        ? loadGuideFilmsByCatalogFilter(guide)
        : loadGuideFilmsByTitles(titles),
      loadCatalogUpdatedLabel(),
      filterGuide ? loadAwardWinningFilmIds() : Promise.resolve([] as string[]),
    ]);

  const films = filmsResult.films;
  const resolved = filterGuide
    ? resolveCatalogFilterGuide(guide, films)
    : resolveGuideFilms(guide, films);
  const anchorFilm = resolveGuideAnchorFilm(guide, films) as Film | null;

  return {
    auth: null as AuthUserSummary | null,
    loadError: filmsResult.loadError,
    ...EMPTY_GUIDE_VIEWER_STATE,
    catalogUpdatedLabel,
    awardWinningFilmIds,
    anchorFilm,
    groups: resolved.groups as {
      heading: string;
      description?: string;
      items: (
        | {
            kind: "catalog";
            film: Film;
            note: string | null;
            awards: string | null;
          }
        | {
            kind: "short";
            title: string;
            year: number;
            runtimeLabel: string;
            watchUrl: string;
            trailerUrl: string | null;
            country: string | null;
            director: string | null;
            posterUrl: string | null;
            posterAspect: "portrait" | "landscape";
            note: string | null;
            awards: string | null;
          }
        | { kind: "prose"; text: string }
        | {
            kind: "guidePreview";
            href: string;
            label: string;
            blurb: string | null;
            posters: { title: string; posterUrl: string | null }[];
          }
        | {
            kind: "guideCard";
            href: string;
            label: string;
            blurb: string | null;
            imageSrc: string;
            imageAlt: string;
            ctaLabel: string;
            placeholder?: boolean;
          }
      )[];
    }[],
    missingTitles: resolved.missingTitles as string[],
  };
}

/**
 * Guide + festival award pages: public film payload only.
 * Signed-in viewer state is loaded separately so guest HTML stays cacheable.
 */
export const loadGuidePage = cache(
  async (guide: GuidePageContent, options?: { viewer?: boolean }) => {
    const slug = String(guide.slug ?? "").trim() || "unknown";
    const load = unstable_cache(
      loadGuidePageUncached,
      ["public-guide-page", slug, "guest-html-v16"],
      publicContentCacheOptions()
    );
    const page = await load(guide);
    if (!options?.viewer) {
      return page;
    }

    const auth = await getAuthUserSummary();
    const viewer = await loadGuideViewerState(auth?.profile?.id ?? null);
    return {
      ...page,
      auth,
      initialFilmRatings: viewer.initialFilmRatings,
      initialSavedFilmIds: viewer.initialSavedFilmIds,
      initialRatingUpdatedAtMs: viewer.initialRatingUpdatedAtMs,
      initialSavedAtMs: viewer.initialSavedAtMs,
    };
  }
);

type GuideCoverFilm = Pick<Film, "id" | "title" | "poster_url" | "image_url">;

export const loadGuideCoverFilms = cache(async (titles: string[]) => {
  const uniqueTitles = [
    ...new Set(
      titles.map((title) => String(title ?? "").trim()).filter(Boolean)
    ),
  ].sort();

  if (uniqueTitles.length === 0) {
    return { films: [] as GuideCoverFilm[], loadError: null };
  }

  const load = unstable_cache(
    async () => {
      const { data, error } = await applyPublicCatalogMediaTypeFilter(
        applyPublicCatalogVisibilityFilter(
          getAdminSupabase()
            .from("films")
            .select("id, title, poster_url, image_url")
            .in("title", uniqueTitles)
        ),
        MEDIA_TYPE.animation
      );

      return {
        films: ((data ?? []) as GuideCoverFilm[]).filter((film) =>
          uniqueTitles.includes(film.title)
        ),
        loadError: error?.message ?? null,
      };
    },
    ["public-guide-cover-films", uniqueTitles.join("|"), "v1"],
    publicContentCacheOptions()
  );

  return load();
});
