import assert from "node:assert/strict";
import test from "node:test";
import { filterFilmsByQuickFilter } from "./quick-film-filters.mjs";

test("similar-directors keeps only films in the similar-director set", () => {
  const films = [{ id: "liked-director-film" }, { id: "similar-film" }, { id: "other" }];
  const matched = filterFilmsByQuickFilter(
    films,
    "similar-directors",
    new Set(),
    new Set(["similar-film"])
  );
  assert.deepEqual(
    matched.map((film) => film.id),
    ["similar-film"]
  );
});
