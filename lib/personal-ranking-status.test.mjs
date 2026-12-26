import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePersonalRankingStatus } from "./personal-ranking-status.mjs";

const FILM_A = "3d9f1ee9-8f28-428a-a4de-3410c429ab3b";

describe("resolvePersonalRankingStatus", () => {
  it("hides for guests, unloaded ratings, and empty libraries", () => {
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: false,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: "2026-12-26T00:00:00.000Z",
      }),
      null
    );
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: false,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: "2026-12-26T00:00:00.000Z",
      }),
      null
    );
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: null },
        scoresLastComputedAt: "2026-12-26T00:00:00.000Z",
      }),
      null
    );
  });

  it("shows updating while scores are missing or a rebuild is pending", () => {
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: null,
      }),
      "updating"
    );
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: "2026-12-26T00:01:00.000Z",
        scoreRebuildPending: true,
      }),
      "updating"
    );
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: "2026-12-26T00:01:00.000Z",
        scoreRefreshPending: true,
      }),
      "updating"
    );
  });

  it("shows updated when scores exist and no rebuild is pending", () => {
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: "2026-12-26T00:01:00.000Z",
      }),
      "updated"
    );
  });
});
