import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  guestOnboardingFilmIdsKey,
  guestOnboardingFilmIdsMatch,
  parseGuestOnboardingScoreJobId,
  parseGuestOnboardingScoreRequest,
} from "./guest-onboarding-scores-core.mjs";

const FILM_A = "3d9f1ee9-8f28-428a-a4de-3410c429ab3b";
const FILM_B = "001a94c1-4960-4203-831b-c2ba825a3ce5";

describe("parseGuestOnboardingScoreJobId", () => {
  it("accepts pending onboarding ids", () => {
    assert.equal(
      parseGuestOnboardingScoreJobId("onboarding-1710000000000-ab12cd34"),
      "onboarding-1710000000000-ab12cd34"
    );
  });

  it("rejects unrelated ids", () => {
    assert.equal(parseGuestOnboardingScoreJobId("profile-1"), null);
    assert.equal(parseGuestOnboardingScoreJobId(""), null);
  });
});

describe("parseGuestOnboardingScoreRequest", () => {
  it("normalizes film ids and defaults the like rating", () => {
    assert.deepEqual(
      parseGuestOnboardingScoreRequest({
        id: "onboarding-1710000000000-ab12cd34",
        filmIds: [FILM_B, FILM_A, FILM_A, "not-a-film"],
      }),
      {
        id: "onboarding-1710000000000-ab12cd34",
        filmIds: [FILM_B, FILM_A],
        rating: 7,
        filmIdsKey: guestOnboardingFilmIdsKey([FILM_A, FILM_B]),
      }
    );
  });

  it("rejects empty or oversized like sets", () => {
    assert.equal(
      parseGuestOnboardingScoreRequest({
        id: "onboarding-1710000000000-ab12cd34",
        filmIds: [],
      }),
      null
    );
  });
});

describe("guestOnboardingFilmIdsMatch", () => {
  it("ignores order and case", () => {
    assert.equal(
      guestOnboardingFilmIdsMatch(
        [FILM_A, FILM_B],
        [FILM_B.toUpperCase(), FILM_A]
      ),
      true
    );
  });
});
