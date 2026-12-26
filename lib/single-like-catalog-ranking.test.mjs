import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findSingleHighLikeFilmId,
  shouldUseSingleLikeCatalogOrder,
} from "./single-like-catalog-ranking.mjs";

const FLOW = "flow-id";
const WOLFWALKERS = "wolfwalkers-id";

describe("findSingleHighLikeFilmId", () => {
  it("returns the film when there is exactly one high animation like", () => {
    assert.equal(
      findSingleHighLikeFilmId(
        [
          { film_id: FLOW, rating: 8, media_type: "animation" },
          { film_id: WOLFWALKERS, rating: 5, media_type: "animation" },
        ],
        { mediaType: "animation" }
      ),
      FLOW
    );
  });

  it("returns null for two likes, a low rating, or another media", () => {
    assert.equal(
      findSingleHighLikeFilmId(
        [
          { film_id: FLOW, rating: 8, media_type: "animation" },
          { film_id: WOLFWALKERS, rating: 9, media_type: "animation" },
        ],
        { mediaType: "animation" }
      ),
      null
    );
    assert.equal(
      findSingleHighLikeFilmId(
        [{ film_id: FLOW, rating: 6, media_type: "animation" }],
        { mediaType: "animation" }
      ),
      null
    );
    assert.equal(
      findSingleHighLikeFilmId(
        [{ film_id: FLOW, rating: 8, media_type: "live_action" }],
        { mediaType: "animation" }
      ),
      null
    );
  });
});

describe("shouldUseSingleLikeCatalogOrder", () => {
  it("uses the Movies like order only while animation scores are missing", () => {
    assert.equal(
      shouldUseSingleLikeCatalogOrder({
        mediaType: "animation",
        scoreMode: "native",
        singleLikeFilmId: FLOW,
        scoreRows: [],
      }),
      true
    );
    assert.equal(
      shouldUseSingleLikeCatalogOrder({
        mediaType: "animation",
        scoreMode: "native",
        singleLikeFilmId: FLOW,
        scoreRows: [{ film_id: WOLFWALKERS }],
      }),
      false
    );
    assert.equal(
      shouldUseSingleLikeCatalogOrder({
        mediaType: "live_action",
        singleLikeFilmId: FLOW,
        scoreRows: [],
      }),
      false
    );
  });
});
