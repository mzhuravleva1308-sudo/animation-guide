import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canBrowseFullPublicCatalog,
  slicePublicCatalogFilmsForViewer,
} from "./guest-catalog-access.mjs";

describe("canBrowseFullPublicCatalog", () => {
  it("allows only signed-in viewers", () => {
    assert.equal(canBrowseFullPublicCatalog(null), false);
    assert.equal(canBrowseFullPublicCatalog(undefined), false);
    assert.equal(canBrowseFullPublicCatalog({ email: "a@b.c" }), true);
  });
});

describe("slicePublicCatalogFilmsForViewer", () => {
  const films = Array.from({ length: 30 }, (_, index) => ({ id: `f${index}` }));

  it("keeps the full list for signed-in viewers", () => {
    const result = slicePublicCatalogFilmsForViewer(films, {
      authenticated: true,
      pageSize: 24,
    });
    assert.equal(result.films.length, 30);
    assert.equal(result.catalogTotalCount, 30);
    assert.equal(result.catalogRestricted, false);
  });

  it("returns only the first page for guests", () => {
    const result = slicePublicCatalogFilmsForViewer(films, {
      authenticated: false,
      pageSize: 24,
    });
    assert.equal(result.films.length, 24);
    assert.deepEqual(
      result.films.map((film) => film.id),
      films.slice(0, 24).map((film) => film.id)
    );
    assert.equal(result.catalogTotalCount, 30);
    assert.equal(result.catalogRestricted, true);
  });

  it("does not mark a short guest catalog as restricted", () => {
    const result = slicePublicCatalogFilmsForViewer(films.slice(0, 10), {
      pageSize: 24,
    });
    assert.equal(result.films.length, 10);
    assert.equal(result.catalogRestricted, false);
  });
});
