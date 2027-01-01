import assert from "node:assert/strict";
import test from "node:test";
import {
  filterFilmsByQuickFilter,
  FOR_ADULTS_QUICK_FILTER,
  isAnimationForAdults,
} from "./quick-film-filters.mjs";

test("For adults only matches explicitly marked animation", () => {
  const tagged = { id: "adult", quick_filters: ["sci-fi", FOR_ADULTS_QUICK_FILTER] };
  const family = { id: "family", quick_filters: ["family-friendly"], family_min_age: 12 };
  const films = [
    tagged,
    family,
    { id: "not-for-kids", quick_filters: ["distance"], kid_safety: "no" },
    { id: "unclassified", quick_filters: null },
    { id: "live-action", media_type: "live_action", quick_filters: [FOR_ADULTS_QUICK_FILTER] },
  ];

  assert.deepEqual(films.filter(isAnimationForAdults), [tagged]);
  assert.deepEqual(filterFilmsByQuickFilter(films, FOR_ADULTS_QUICK_FILTER), [tagged]);
  assert.deepEqual(filterFilmsByQuickFilter(films, "family-friendly"), [family]);
});
