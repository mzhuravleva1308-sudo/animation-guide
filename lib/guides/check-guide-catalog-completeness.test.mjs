import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FRENCH_ANIMATED_FILMS_GUIDE } from "./french-animated-films.mjs";
import { FILMS_LIKE_FLOW_GUIDE } from "./films-like-flow.mjs";
import {
  listGuideRequiredCatalogTitles,
  resolveGuideFilms,
} from "./resolve-guide-films.mjs";

describe("listGuideRequiredCatalogTitles", () => {
  it("lists Flow catalog titles", () => {
    const titles = listGuideRequiredCatalogTitles(FILMS_LIKE_FLOW_GUIDE);
    assert.equal(titles.includes("Padak"), true);
    assert.equal(titles.includes("A Boat in the Garden"), true);
    assert.equal(titles.length, 9);
  });

  it("returns empty for catalog-filter guides", () => {
    assert.deepEqual(
      listGuideRequiredCatalogTitles(FRENCH_ANIMATED_FILMS_GUIDE),
      []
    );
  });
});

describe("completeness parity via resolveGuideFilms stubs", () => {
  it("marks incomplete when a listed title is absent", () => {
    const present = listGuideRequiredCatalogTitles(FILMS_LIKE_FLOW_GUIDE).filter(
      (title) => title !== "Padak"
    );
    const { missingTitles, groups } = resolveGuideFilms(
      FILMS_LIKE_FLOW_GUIDE,
      present.map((title) => ({ id: title, title }))
    );
    assert.deepEqual(missingTitles, ["Padak"]);
    assert.deepEqual(groups, []);
  });

  it("is complete when every required title is present", () => {
    const present = listGuideRequiredCatalogTitles(FILMS_LIKE_FLOW_GUIDE);
    const { missingTitles, groups } = resolveGuideFilms(
      FILMS_LIKE_FLOW_GUIDE,
      present.map((title) => ({ id: title, title }))
    );
    assert.deepEqual(missingTitles, []);
    assert.equal(groups.length > 0, true);
  });

  it("treats malformed shorts as missing without catalog rows", () => {
    const guide = {
      slug: "test-short-gap",
      h1: "Test",
      intro: ["x"],
      personalNote: "y",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Shorts",
          films: [
            {
              kind: "short",
              title: "Broken Short",
              year: 2020,
            },
          ],
        },
      ],
    };
    const { missingTitles } = resolveGuideFilms(guide, []);
    assert.equal(missingTitles.includes("Broken Short"), true);
  });
});
