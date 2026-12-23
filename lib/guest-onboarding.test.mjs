import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MEDIA_TYPE } from "./media-type.mjs";
import {
  GUEST_ONBOARDING_FILM_COUNT,
  GUEST_ONBOARDING_LIKE_RATING,
  GUEST_ONBOARDING_MORE_LIKE_COUNT,
  GUEST_ONBOARDING_POPULAR_TITLES,
  pickGuestOnboardingFilms,
  pickGuestOnboardingMoreLikeAnchorId,
  pickGuestOnboardingMoreLikeFilms,
  pickGuestOnboardingPresavedMoreLikeFilms,
} from "./guest-onboarding.mjs";

describe("guest onboarding likes", () => {
  it("stores likes as the taste-unlock rating", () => {
    assert.equal(GUEST_ONBOARDING_LIKE_RATING, 7);
  });
});

describe("pickGuestOnboardingFilms", () => {
  it("keeps animation posters and ranks listed popular titles first", () => {
    const films = [
      {
        id: "editorial",
        title: "Editorial Favorite",
        poster_url: "/editorial.jpg",
        media_type: MEDIA_TYPE.animation,
        cold_start_score: 99,
      },
      {
        id: "live",
        title: GUEST_ONBOARDING_POPULAR_TITLES[0],
        poster_url: "/live.jpg",
        media_type: MEDIA_TYPE.liveAction,
        cold_start_score: 1,
      },
      {
        id: "no-poster",
        title: GUEST_ONBOARDING_POPULAR_TITLES[1],
        media_type: MEDIA_TYPE.animation,
        cold_start_score: 50,
      },
      {
        id: "popular",
        title: GUEST_ONBOARDING_POPULAR_TITLES[0],
        image_url: "/popular.jpg",
        media_type: MEDIA_TYPE.animation,
        cold_start_score: 1,
      },
    ];

    assert.deepEqual(
      pickGuestOnboardingFilms(films).map((film) => film.id),
      ["popular", "editorial"]
    );
  });

  it("falls back to cold-start score when titles are outside the popular list", () => {
    const films = [
      {
        id: "low",
        title: "Low",
        poster_url: "/low.jpg",
        media_type: MEDIA_TYPE.animation,
        cold_start_score: 1,
      },
      {
        id: "high",
        title: "High",
        image_url: "/high.jpg",
        media_type: MEDIA_TYPE.animation,
        cold_start_score: 9,
      },
    ];

    assert.deepEqual(
      pickGuestOnboardingFilms(films).map((film) => film.id),
      ["high", "low"]
    );
  });

  it("caps the picker to the onboarding grid size", () => {
    const films = Array.from({ length: GUEST_ONBOARDING_FILM_COUNT + 5 }, (_, index) => ({
      id: `film-${index}`,
      title: `Film ${index}`,
      poster_url: `/film-${index}.jpg`,
      media_type: MEDIA_TYPE.animation,
      cold_start_score: index,
    }));

    assert.equal(
      pickGuestOnboardingFilms(films).length,
      GUEST_ONBOARDING_FILM_COUNT
    );
    assert.equal(pickGuestOnboardingFilms(films)[0].id, `film-${GUEST_ONBOARDING_FILM_COUNT + 4}`);
  });
});

describe("guest onboarding more like this", () => {
  it("uses any liked film as the More like this anchor", () => {
    assert.equal(
      pickGuestOnboardingMoreLikeAnchorId(new Set(["first", "second"])),
      "second"
    );
  });

  it("keeps the first three similar posters the guest has not already liked", () => {
    const films = [
      { id: "liked", title: "Liked", poster_url: "/liked.jpg" },
      { id: "one", title: "One", poster_url: "/one.jpg" },
      { id: "no-poster", title: "No poster" },
      { id: "two", title: "Two", image_url: "/two.jpg" },
      { id: "three", title: "Three", poster_url: "/three.jpg" },
      { id: "four", title: "Four", poster_url: "/four.jpg" },
    ];

    assert.deepEqual(
      pickGuestOnboardingMoreLikeFilms(films, ["liked"]).map((film) => film.id),
      ["one", "two", "three"]
    );
    assert.equal(GUEST_ONBOARDING_MORE_LIKE_COUNT, 3);
  });

  it("reads three preview posters from the pre-saved neighbor list", () => {
    const films = [
      { id: "anchor", title: "Anchor", poster_url: "/anchor.jpg" },
      { id: "liked", title: "Liked", poster_url: "/liked.jpg" },
      { id: "one", title: "One", poster_url: "/one.jpg" },
      { id: "two", title: "Two", image_url: "/two.jpg" },
      { id: "three", title: "Three", poster_url: "/three.jpg" },
      { id: "four", title: "Four", poster_url: "/four.jpg" },
    ];

    assert.deepEqual(
      pickGuestOnboardingPresavedMoreLikeFilms(
        films,
        "anchor",
        ["liked"],
        { anchor: ["liked", "one", "two", "three", "four"] }
      ).map((film) => film.id),
      ["one", "two", "three"]
    );
  });
});
