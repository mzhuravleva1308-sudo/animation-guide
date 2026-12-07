import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  resolveLikeAnchorFilm,
  scoreAgainstAnimationAnchor,
  sortFilmsByLikeAnchor,
} from "./catalog-like-anchor-ranking.mjs";

describe("resolveLikeAnchorFilm", () => {
  const films = [
    { id: "flow-id", title: "Flow" },
    { id: "robot-id", title: "Robot Dreams" },
  ];

  it("matches by id first", () => {
    assert.deepEqual(resolveLikeAnchorFilm(films, "flow-id"), {
      id: "flow-id",
      title: "Flow",
    });
  });

  it("matches exact title, then case-insensitive title", () => {
    assert.deepEqual(resolveLikeAnchorFilm(films, "Flow"), {
      id: "flow-id",
      title: "Flow",
    });
    assert.deepEqual(resolveLikeAnchorFilm(films, "  robot dreams  "), {
      id: "robot-id",
      title: "Robot Dreams",
    });
  });

  it("returns null for blanks and unknown titles", () => {
    assert.equal(resolveLikeAnchorFilm(films, ""), null);
    assert.equal(resolveLikeAnchorFilm(films, "   "), null);
    assert.equal(resolveLikeAnchorFilm(films, "Missing"), null);
    assert.equal(resolveLikeAnchorFilm([], "Flow"), null);
  });
});

describe("scoreAgainstAnimationAnchor", () => {
  it("averages three axis cosines and treats missing axes as 0", () => {
    const unit = [1, 0, 0];
    const opposite = [0, 1, 0];
    const score = scoreAgainstAnimationAnchor(
      {
        moodByFilmId: new Map([
          ["anchor", unit],
          ["near", unit],
          ["far", opposite],
        ]),
        aestheticByFilmId: new Map([
          ["anchor", unit],
          ["near", unit],
        ]),
        storytellingByFilmId: new Map([
          ["anchor", unit],
          ["near", unit],
          ["far", unit],
        ]),
      },
      "anchor"
    );

    assert.equal(score({ id: "near" }), 1);
    // mood 0 + aesthetic 0 (missing) + storytelling 1 → 1/3
    assert.equal(Number(score({ id: "far" }).toFixed(6)), Number((1 / 3).toFixed(6)));
  });
});

describe("sortFilmsByLikeAnchor", () => {
  it("pins the anchor first and sorts the rest by score desc", () => {
    const films = [
      { id: "c", title: "Charlie" },
      { id: "a", title: "Anchor" },
      { id: "b", title: "Bravo" },
    ];
    const scores = { a: 1, b: 0.9, c: 0.2 };
    const sorted = sortFilmsByLikeAnchor({
      films,
      anchorId: "a",
      score: (film) => scores[film.id],
    });

    assert.deepEqual(
      sorted.map((film) => film.id),
      ["a", "b", "c"]
    );
  });

  it("breaks score ties by title then id", () => {
    const films = [
      { id: "z", title: "Same" },
      { id: "a", title: "Same" },
      { id: "m", title: "Middle" },
    ];
    const sorted = sortFilmsByLikeAnchor({
      films,
      anchorId: "m",
      score: () => 0.5,
    });

    assert.deepEqual(
      sorted.map((film) => film.id),
      ["m", "a", "z"]
    );
  });
});
