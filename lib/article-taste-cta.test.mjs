import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ARTICLE_TASTE_AUTHOR_INLINE_CTA_COPY,
  ARTICLE_TASTE_INLINE_CTA_COPY,
  articleTasteCtaAfterGroupIndex,
  articleTasteCtaPlacement,
  articleTasteInlineCtaCopy,
  isAuthorGuidePage,
  shouldShowArticleTasteCta,
} from "./article-taste-cta.mjs";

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

describe("articleTasteCtaAfterGroupIndex", () => {
  it("inserts after the first group on short guides", () => {
    assert.equal(articleTasteCtaAfterGroupIndex(3), 0);
    assert.equal(articleTasteCtaAfterGroupIndex(1), 0);
  });

  it("inserts near the middle on longer guides", () => {
    assert.equal(articleTasteCtaAfterGroupIndex(4), 1);
    assert.equal(articleTasteCtaAfterGroupIndex(7), 2);
    assert.equal(articleTasteCtaAfterGroupIndex(10), 4);
  });

  it("returns null when there are no groups", () => {
    assert.equal(articleTasteCtaAfterGroupIndex(0), null);
    assert.equal(articleTasteCtaAfterGroupIndex(null), null);
  });
});

describe("articleTasteCtaPlacement", () => {
  it("inserts after a group break on multi-section guides", () => {
    assert.deepEqual(articleTasteCtaPlacement([{}, {}, {}]), {
      groupIndex: 0,
      itemIndex: null,
    });
  });

  it("inserts after the middle film on a single-list guide", () => {
    assert.deepEqual(
      articleTasteCtaPlacement([{ items: [1, 2, 3, 4, 5] }]),
      { groupIndex: 0, itemIndex: 2 }
    );
    assert.deepEqual(articleTasteCtaPlacement([{ items: [1, 2] }]), {
      groupIndex: 0,
      itemIndex: 0,
    });
  });
});

describe("isAuthorGuidePage", () => {
  it("detects portrait and career-timeline filmographies", () => {
    assert.equal(isAuthorGuidePage({ portrait: { src: "/a.jpg" } }), true);
    assert.equal(isAuthorGuidePage({ careerTimeline: { layout: "generic" } }), true);
    assert.equal(isAuthorGuidePage({ slug: "films-like-flow" }), false);
    assert.equal(isAuthorGuidePage(null), false);
  });
});

describe("articleTasteInlineCtaCopy", () => {
  it("uses director copy on author guides", () => {
    assert.equal(
      articleTasteInlineCtaCopy({ portrait: { src: "/a.jpg" } }),
      ARTICLE_TASTE_AUTHOR_INLINE_CTA_COPY
    );
    assert.equal(
      articleTasteInlineCtaCopy({ slug: "films-like-flow" }),
      ARTICLE_TASTE_INLINE_CTA_COPY
    );
  });
});
