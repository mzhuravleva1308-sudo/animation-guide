import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PERSONAL_RANKING_UPDATED_VISIBLE_MS,
  buildPersonalRankingGeneration,
  personalRankingUpdatedStorageKey,
  readPersonalRankingUpdatedRecord,
  remainingPersonalRankingUpdatedMs,
  resolvePersonalRankingStatus,
  writePersonalRankingUpdatedRecord,
} from "./personal-ranking-status.mjs";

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
        ratingUpdatedAtMs: { [FILM_A]: Date.parse("2026-12-26T00:02:00.000Z") },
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

  it("shows updated when scores already cover the current ratings", () => {
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        ratingUpdatedAtMs: { [FILM_A]: Date.parse("2026-12-26T00:00:30.000Z") },
        scoresLastComputedAt: "2026-12-26T00:01:00.000Z",
        scoreRebuildPending: true,
      }),
      "updated"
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

  it("treats a ready single-like Movies like order as updated", () => {
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: null,
        scoreRebuildPending: true,
        singleLikeRankingReady: true,
      }),
      "updated"
    );
    assert.equal(
      resolvePersonalRankingStatus({
        signedIn: true,
        ratingsReady: true,
        filmRatings: { [FILM_A]: 8 },
        scoresLastComputedAt: null,
        scoreRefreshPending: true,
        singleLikeRankingReady: true,
      }),
      "updating"
    );
  });
});

describe("personal ranking updated banner persistence", () => {
  it("changes generation when a rating changes", () => {
    const first = buildPersonalRankingGeneration(
      { [FILM_A]: 8 },
      { [FILM_A]: 100 }
    );
    const second = buildPersonalRankingGeneration(
      { [FILM_A]: 9 },
      { [FILM_A]: 200 }
    );
    assert.notEqual(first, second);
    assert.equal(
      personalRankingUpdatedStorageKey("profile-1", first)?.includes(first),
      true
    );
  });

  it("hides immediately after 30 seconds from first sight", () => {
    const seenAt = 1_000;
    assert.equal(
      remainingPersonalRankingUpdatedMs(
        { seenAt, dismissed: false },
        seenAt + PERSONAL_RANKING_UPDATED_VISIBLE_MS
      ),
      0
    );
    assert.equal(
      remainingPersonalRankingUpdatedMs({ seenAt, dismissed: true }, seenAt),
      0
    );
    assert.equal(
      remainingPersonalRankingUpdatedMs(
        { seenAt, dismissed: false },
        seenAt + 10_000
      ),
      20_000
    );
  });

  it("does not treat a missing seenAt as already expired", () => {
    const store = new Map();
    const storage = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value);
      },
    };
    writePersonalRankingUpdatedRecord(storage, "banner", {
      seenAt: null,
      dismissed: false,
    });
    const record = readPersonalRankingUpdatedRecord(storage, "banner");
    assert.equal(record.seenAt, null);
    assert.equal(
      remainingPersonalRankingUpdatedMs(record, 50_000),
      PERSONAL_RANKING_UPDATED_VISIBLE_MS
    );
  });
});
