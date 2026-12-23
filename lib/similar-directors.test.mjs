import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canonicalDirectorKey,
  selectSimilarDirectorFilmIds,
  splitDirectorCredit,
} from "./similar-directors.mjs";

const films = [
  {
    id: "burton-1",
    title: "Frankenweenie",
    director: "Tim Burton",
    moods: ["bittersweet", "eerie", "hopeful"],
    aesthetic_tags: ["gothic whimsy", "handcrafted eeriness"],
  },
  {
    id: "selick-1",
    title: "Coraline",
    director: "Henry Selick",
    moods: ["eerie", "hopeful", "strange"],
    aesthetic_tags: ["gothic whimsy", "handcrafted charm"],
  },
  {
    id: "oshii-1",
    title: "Ghost in the Shell",
    director: "Mamoru Oshii",
    moods: ["tense", "cold", "philosophical"],
    aesthetic_tags: ["cyberpunk metal", "industrial glare"],
  },
  {
    id: "moore-1",
    title: "Wolfwalkers",
    director: "Tomm Moore, Ross Stewart",
    moods: ["hopeful", "tender", "wild"],
    aesthetic_tags: ["hand-drawn warmth", "folkloric line"],
  },
];

describe("splitDirectorCredit", () => {
  it("splits co-directors", () => {
    assert.deepEqual(splitDirectorCredit("Tomm Moore, Ross Stewart"), [
      "Tomm Moore",
      "Ross Stewart",
    ]);
  });
});

describe("canonicalDirectorKey", () => {
  it("maps catalog spelling variants onto one director", () => {
    assert.equal(canonicalDirectorKey("Dorota Kobiela"), "dk welchman");
    assert.equal(canonicalDirectorKey("Raul Garcia"), "raúl garcía");
  });
});

describe("selectSimilarDirectorFilmIds", () => {
  it("returns films by directors close in meaning, mood, and visual atmosphere", () => {
    const ids = selectSimilarDirectorFilmIds({
      films,
      ratings: [{ film_id: "burton-1", rating: 8 }],
    });
    assert.deepEqual(ids, ["selick-1"]);
  });

  it("ignores ratings below 7", () => {
    const ids = selectSimilarDirectorFilmIds({
      films,
      ratings: [{ film_id: "burton-1", rating: 6 }],
    });
    assert.deepEqual(ids, []);
  });

  it("does not treat the liked director as a similar director", () => {
    const ids = selectSimilarDirectorFilmIds({
      films,
      ratings: [{ film_id: "burton-1", rating: 8 }],
    });
    assert.equal(ids.includes("burton-1"), false);
  });
});
