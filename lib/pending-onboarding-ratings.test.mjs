import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createPendingOnboardingRatings,
  parsePendingOnboardingRatings,
  shouldApplyPendingOnboardingRatings,
  storePendingOnboardingRatings,
  markPendingOnboardingRatingsApplied,
  readPendingOnboardingRatings,
} from "./pending-onboarding-ratings-core.mjs";

function createMemoryStorage() {
  /** @type {Map<string, string>} */
  const values = new Map();

  return {
    getItem(key) {
      return values.has(key) ? values.get(key) ?? null : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

describe("parsePendingOnboardingRatings", () => {
  it("keeps unique film ids and defaults the like rating", () => {
    assert.deepEqual(
      parsePendingOnboardingRatings({
        id: "onboarding-1",
        filmIds: ["a", "a", " b ", ""],
      }),
      {
        id: "onboarding-1",
        filmIds: ["a", "b"],
        rating: 7,
      }
    );
  });

  it("rejects empty payloads", () => {
    assert.equal(parsePendingOnboardingRatings({ id: "x", filmIds: [] }), null);
    assert.equal(parsePendingOnboardingRatings(null), null);
  });
});

describe("pending onboarding ratings storage", () => {
  it("applies a stored batch once", () => {
    const storage = createMemoryStorage();
    const pending = createPendingOnboardingRatings(["film-1", "film-2"]);
    assert.ok(pending);

    storePendingOnboardingRatings(storage, pending);
    assert.deepEqual(readPendingOnboardingRatings(storage), pending);
    assert.equal(shouldApplyPendingOnboardingRatings(storage, pending), true);

    markPendingOnboardingRatingsApplied(storage, pending.id);
    assert.equal(readPendingOnboardingRatings(storage), null);
    assert.equal(shouldApplyPendingOnboardingRatings(storage, pending), false);
  });
});
