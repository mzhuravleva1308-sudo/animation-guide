import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveFilmClickTargetFromAncestors } from "./resolve-film-click-target.mjs";

describe("resolveFilmClickTargetFromAncestors", () => {
  it("prefers data-guide-click over test ids", () => {
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-testid": "film-poster" },
        { "data-guide-click": "trailer", "data-testid": "film-trailer-link" },
        { "data-testid": "film-card" },
      ]),
      "trailer"
    );
  });

  it("maps catalog and short controls", () => {
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-testid": "film-watch-availability-button" },
        { "data-testid": "film-card" },
      ]),
      "watch"
    );
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-testid": "guide-short-trailer-link" },
        { "data-testid": "guide-short-film" },
      ]),
      "trailer"
    );
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-testid": "guide-short-watch-link" },
        { "data-testid": "guide-short-film" },
      ]),
      "watch"
    );
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-testid": "watchlist-button" },
        { "data-testid": "film-card" },
      ]),
      "watchlist"
    );
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        {},
        { "data-testid": "guide-short-film" },
      ]),
      "card_body"
    );
  });

  it("returns unknown when nothing matches", () => {
    assert.equal(resolveFilmClickTargetFromAncestors([]), "unknown");
  });

  it("maps guide still strip clicks", () => {
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-guide-click": "still", "data-testid": "film-card-still" },
        { "data-testid": "film-card-stills" },
        { "data-testid": "film-card" },
      ]),
      "still"
    );
    assert.equal(
      resolveFilmClickTargetFromAncestors([
        { "data-testid": "film-card-still" },
        { "data-testid": "film-card" },
      ]),
      "still"
    );
  });
});
