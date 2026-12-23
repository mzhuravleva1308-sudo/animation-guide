import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shouldShowArticleTasteCta } from "./article-taste-cta.mjs";

describe("shouldShowArticleTasteCta", () => {
  it("shows for guests", () => {
    assert.equal(shouldShowArticleTasteCta({}), true);
    assert.equal(
      shouldShowArticleTasteCta({ auth: null, filmRatings: { a: 9 } }),
      true
    );
  });

  it("hides for signed-in viewers until ratings are ready", () => {
    assert.equal(
      shouldShowArticleTasteCta({
        auth: { email: "a@b.c" },
        filmRatings: {},
        ratingsReady: false,
      }),
      false
    );
  });

  it("shows for signed-in viewers with no 7+ rating", () => {
    assert.equal(
      shouldShowArticleTasteCta({
        auth: { email: "a@b.c" },
        filmRatings: {},
      }),
      true
    );
    assert.equal(
      shouldShowArticleTasteCta({
        auth: { email: "a@b.c" },
        filmRatings: { a: 6, b: null },
      }),
      true
    );
  });

  it("hides for signed-in viewers with a 7+ rating", () => {
    assert.equal(
      shouldShowArticleTasteCta({
        auth: { email: "a@b.c" },
        filmRatings: { a: 6, b: 7 },
      }),
      false
    );
  });
});
