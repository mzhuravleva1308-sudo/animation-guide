import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { getCatalogFilmStills, attachCatalogFilmStills } from "./catalog-film-stills.mjs";
import manifest from "./catalog-film-stills.json" with { type: "json" };
import { collectTmdbFilmSceneStills } from "./tmdb-film-scene-stills.mjs";
import { fillImportScreeningFields } from "./enrich-film-import-screening.mjs";
import { buildFilmImportReviewPatch } from "./film-import-review-fields.mjs";
import { selectWithFilmSceneStills } from "./films-select-fields.mjs";

const pressStill = "https://press.example.org/frame.jpg";
const tmdbStill = "https://image.tmdb.org/t/p/w1280/scene.jpg";
const poster = "https://image.tmdb.org/t/p/w500/poster.jpg";

test("reviewer can select a family age or explicitly mark For adults without clearing other filters", () => {
  const candidate = { quick_filters: ["sarcasm", "connection"], poster_url: poster };
  const fields = { for_adults: false, family_min_age: 9, scene_still_urls: [pressStill, tmdbStill] };
  assert.deepEqual(buildFilmImportReviewPatch(fields, candidate), {
    quick_filters: ["sarcasm", "connection", "family-friendly"],
    family_min_age: 9,
    scene_still_urls: [pressStill, tmdbStill],
  });
  assert.deepEqual(buildFilmImportReviewPatch({
    ...fields, for_adults: true, family_min_age: null,
  }, { ...candidate, quick_filters: ["connection", "family-friendly"] }).quick_filters,
  ["connection", "for-adults"]);
  assert.throws(() => buildFilmImportReviewPatch({ ...fields, for_adults: true }, candidate), /minimum age/);
  assert.throws(() => buildFilmImportReviewPatch({
    ...fields, scene_still_urls: [poster.replace("w500", "original")],
  }, candidate), /poster/);
  assert.throws(() => buildFilmImportReviewPatch({
    ...fields, scene_still_urls: [tmdbStill, tmdbStill.replace("w1280", "w300")],
  }, candidate), /distinct/);
});

test("TMDB picks distinct scenes, ignoring localized key art and poster-like crops", async () => {
  const colors = {
    "/poster.jpg": "white",
    "/poster-crop.jpg": "white",
    "/one.jpg": "red",
    "/duplicate.jpg": "red",
    "/two.jpg": "blue",
  };
  const seenImages = [];
  const fetchImpl = async (input) => {
    const url = new URL(input);
    if (url.hostname === "api.themoviedb.org") {
      return Response.json({
        backdrops: ["/poster-crop.jpg", "/title-overlay.jpg", "/one.jpg", "/duplicate.jpg", "/two.jpg"]
          .map((file_path) => ({
            file_path, aspect_ratio: 1.77, width: 1280,
            iso_639_1: file_path === "/title-overlay.jpg" ? "en" : null,
          })),
      });
    }
    const path = url.pathname.replace(/^\/t\/p\/w\d+/, "");
    seenImages.push(path);
    assert.ok(colors[path]);
    return new Response(await sharp({
      create: { width: 96, height: 54, channels: 3, background: colors[path] },
    }).jpeg().toBuffer());
  };
  assert.deepEqual(await collectTmdbFilmSceneStills({ id: 8, poster_path: "/poster.jpg" }, {
    apiKey: "test", fetchImpl,
  }), [
    "https://image.tmdb.org/t/p/w1280/one.jpg",
    "https://image.tmdb.org/t/p/w1280/two.jpg",
  ]);
  assert.ok(!seenImages.includes("/title-overlay.jpg"));
});

test("TMDB keeps different scenes that share the poster's dark palette", async () => {
  const colors = { "/poster.jpg": "#101010", "/night.jpg": "#3c3c3c", "/dusk.jpg": "#646464" };
  const fetchImpl = async (input) => {
    const url = new URL(input);
    if (url.hostname === "api.themoviedb.org") {
      return Response.json({ backdrops: ["/night.jpg", "/dusk.jpg"].map((file_path) => ({
        file_path, aspect_ratio: 1.77, width: 1280, iso_639_1: null,
      })) });
    }
    return new Response(await sharp({ create: {
      width: 96, height: 54, channels: 3, background: colors[url.pathname.replace(/^\/t\/p\/w\d+/, "")],
    } }).png().toBuffer());
  };
  const stills = await collectTmdbFilmSceneStills({ id: 8, poster_path: "/poster.jpg" }, { apiKey: "test", fetchImpl });
  assert.equal(stills.length, 2);
});

test("direct import preserves supplied press stills and only fills a supported missing age", async () => {
  const film = { title: "Test", tmdb_id: 8, quick_filters: ["connection"], scene_still_urls: [pressStill] };
  const tmdbDetails = (certification) => async () => Response.json({
    id: 8, genres: [{ name: "Family" }],
    release_dates: { results: [{ iso_3166_1: "US", release_dates: [{ type: 3, certification }] }] },
  });
  const result = await fillImportScreeningFields(film, {
    apiKey: "test", fetchImpl: tmdbDetails("PG"),
    collectStills: async (_, { existing }) => [...existing, tmdbStill],
  });
  assert.deepEqual(result.scene_still_urls, [pressStill, tmdbStill]);
  assert.deepEqual(result.quick_filters, ["connection", "family-friendly"]);
  assert.equal(result.family_min_age, 5);
  const ratedR = await fillImportScreeningFields(film, {
    apiKey: "test", fetchImpl: tmdbDetails("R"), collectStills: async () => [],
  });
  assert.deepEqual(ratedR, film);
  const explicitAdult = await fillImportScreeningFields(film, {
    apiKey: "test",
    fetchImpl: async () => Response.json({
      id: 8, genres: [{ name: "Animation" }],
      keywords: { keywords: [{ name: "adult animation" }] },
    }),
    collectStills: async () => [],
  });
  assert.deepEqual(explicitAdult.quick_filters, ["connection", "for-adults"]);
  assert.equal(explicitAdult.family_min_age, undefined);
  const explicitlyUnclassified = await fillImportScreeningFields({ ...film, family_min_age: null }, {
    apiKey: "test", fetchImpl: tmdbDetails("PG"), collectStills: async () => [],
  });
  assert.equal(explicitlyUnclassified.family_min_age, null);
});

test("catalog resolves stills per slot: cached, legacy, remote", () => {
  const id = Object.keys(manifest.films)[0];
  const cachedThumb = "https://project.supabase.co/storage/v1/object/public/film-scene-stills/x/1-thumb.jpg";
  const cachedFull = "https://project.supabase.co/storage/v1/object/public/film-scene-stills/x/1-full.jpg";
  const staleThumb = "https://project.supabase.co/storage/v1/object/public/film-scene-stills/x/9-thumb.jpg";
  const staleFull = "https://project.supabase.co/storage/v1/object/public/film-scene-stills/x/9-full.jpg";
  const staleSource = "https://image.tmdb.org/t/p/w1280/old-scene.jpg";

  assert.deepEqual(attachCatalogFilmStills({ id }).catalog_stills, getCatalogFilmStills(id));
  assert.deepEqual(attachCatalogFilmStills({ id, scene_still_urls: [] }).catalog_stills, []);
  assert.deepEqual(
    attachCatalogFilmStills({
      id,
      scene_still_urls: [pressStill, tmdbStill],
      scene_still_cached: [{ source: pressStill, thumb: cachedThumb, full: cachedFull }],
    }).catalog_stills,
    [
      { src: cachedThumb, fullSrc: cachedFull },
      { src: tmdbStill.replace("w1280", "w300"), fullSrc: tmdbStill },
    ]
  );
  assert.deepEqual(
    attachCatalogFilmStills({
      id,
      scene_still_urls: [pressStill, tmdbStill],
      scene_still_cached: [{ source: staleSource, thumb: staleThumb, full: staleFull }],
    }).catalog_stills,
    [
      { src: pressStill, fullSrc: pressStill },
      { src: tmdbStill.replace("w1280", "w300"), fullSrc: tmdbStill },
    ]
  );
  assert.deepEqual(attachCatalogFilmStills({ id, scene_still_urls: [pressStill, tmdbStill] }).catalog_stills, [
    { src: pressStill, fullSrc: pressStill },
    { src: tmdbStill.replace("w1280", "w300"), fullSrc: tmdbStill },
  ]);
});

test("select wrapper only falls back when scene stills column is missing", async () => {
  const queried = [];
  const result = await selectWithFilmSceneStills("id", async (fields) => {
    queried.push(fields);
    return fields === "id"
      ? { data: [{ id: "film" }], error: null }
      : { error: { message: "column films.scene_still_urls does not exist" } };
  });
  assert.deepEqual(queried, ["id, scene_still_urls, scene_still_cached", "id, scene_still_urls", "id"]);
  assert.deepEqual(result.data, [{ id: "film" }]);
  const permissionError = { error: { message: "permission denied" } };
  assert.equal(await selectWithFilmSceneStills("id", async () => permissionError), permissionError);
});
