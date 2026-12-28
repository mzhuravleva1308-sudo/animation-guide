import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pickAnimationCatalogScoreMode } from "./animation-score-mode.mjs";

describe("pickAnimationCatalogScoreMode", () => {
  it("uses 3-axis scores when they cover at least the legacy native set", () => {
    assert.equal(
      pickAnimationCatalogScoreMode({ threeAxisCount: 372, nativeCount: 372 }),
      "native_3axis"
    );
    assert.equal(
      pickAnimationCatalogScoreMode({ threeAxisCount: 372, nativeCount: 0 }),
      "native_3axis"
    );
  });

  it("falls back to native while 3-axis rows are still a stale subset", () => {
    assert.equal(
      pickAnimationCatalogScoreMode({ threeAxisCount: 126, nativeCount: 350 }),
      "native"
    );
  });
});
