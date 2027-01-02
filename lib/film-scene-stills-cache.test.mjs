import assert from "node:assert/strict";
import test from "node:test";
import {
  catalogStillsFromCached,
  filmNeedsSceneStillCache,
  mergeSceneStillCache,
  normalizeSceneStillCached,
  sceneStillCacheCoversSources,
} from "./film-scene-stills-cache.mjs";

const SUPABASE_URL = "https://project.supabase.co";
const storageThumb =
  `${SUPABASE_URL}/storage/v1/object/public/film-scene-stills/film-1/1-thumb.jpg`;
const storageFull =
  `${SUPABASE_URL}/storage/v1/object/public/film-scene-stills/film-1/1-full.jpg`;
const tmdb = "https://image.tmdb.org/t/p/w1280/scene.jpg";

test("normalizeSceneStillCached keeps valid thumb/full pairs", () => {
  assert.deepEqual(
    normalizeSceneStillCached([
      { source: tmdb, thumb: storageThumb, full: storageFull },
      { source: "bad" },
    ]),
    [{ source: tmdb, thumb: storageThumb, full: storageFull }]
  );
});

test("cached catalog stills win over remote fallbacks", () => {
  assert.deepEqual(
    catalogStillsFromCached([
      { source: tmdb, thumb: storageThumb, full: storageFull },
    ]),
    [{ src: storageThumb, fullSrc: storageFull }]
  );
});

test("filmNeedsSceneStillCache retries when a source slot is missing", () => {
  const film = {
    id: "film-1",
    media_type: "animation",
    scene_still_urls: [tmdb, "https://image.tmdb.org/t/p/w1280/two.jpg"],
    scene_still_cached: [{ source: tmdb, thumb: storageThumb, full: storageFull }],
  };
  assert.equal(filmNeedsSceneStillCache(film, SUPABASE_URL), true);
});

test("filmNeedsSceneStillCache prunes stale source keys", () => {
  const film = {
    id: "film-1",
    media_type: "animation",
    scene_still_urls: [tmdb],
    scene_still_cached: [
      { source: tmdb, thumb: storageThumb, full: storageFull },
      {
        source: "https://image.tmdb.org/t/p/w1280/removed.jpg",
        thumb: `${SUPABASE_URL}/storage/v1/object/public/film-scene-stills/film-1/2-thumb.jpg`,
        full: `${SUPABASE_URL}/storage/v1/object/public/film-scene-stills/film-1/2-full.jpg`,
      },
    ],
  };
  assert.equal(filmNeedsSceneStillCache(film, SUPABASE_URL), true);
});

test("filmNeedsSceneStillCache skips covered animation rows", () => {
  const film = {
    id: "film-1",
    media_type: "animation",
    scene_still_urls: [tmdb],
    scene_still_cached: [{ source: tmdb, thumb: storageThumb, full: storageFull }],
  };
  assert.equal(filmNeedsSceneStillCache(film, SUPABASE_URL), false);
  assert.equal(filmNeedsSceneStillCache(film, SUPABASE_URL, { force: true }), true);
});

test("mergeSceneStillCache preserves source order", () => {
  const first = "https://image.tmdb.org/t/p/w1280/one.jpg";
  const second = "https://image.tmdb.org/t/p/w1280/two.jpg";
  const merged = mergeSceneStillCache(
    [{ source: first, thumb: "a-thumb", full: "a-full" }],
    [{ source: second, thumb: "b-thumb", full: "b-full" }],
    [first, second]
  );
  assert.deepEqual(merged, [
    { source: first, thumb: "a-thumb", full: "a-full" },
    { source: second, thumb: "b-thumb", full: "b-full" },
  ]);
  assert.equal(sceneStillCacheCoversSources(merged, [first, second]), true);
});