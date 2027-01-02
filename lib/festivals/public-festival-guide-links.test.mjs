import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PUBLIC_GUIDE_LINKS } from "../guides/public-guide-links.mjs";
import {
  PUBLIC_FESTIVAL_GUIDE_LINKS,
  findPublicFestivalGuideLinkBySlug,
} from "./public-festival-guide-links.mjs";

describe("PUBLIC_FESTIVAL_GUIDE_LINKS", () => {
  it("lists the three festival roundup guides newest-first", () => {
    assert.equal(PUBLIC_FESTIVAL_GUIDE_LINKS.length, 3);
    assert.deepEqual(
      PUBLIC_FESTIVAL_GUIDE_LINKS.map((guide) => guide.slug),
      [
        "best-animated-movies-2025",
        "best-animated-movies-2026",
        "best-animated-feature-winners",
      ]
    );
    for (let i = 1; i < PUBLIC_FESTIVAL_GUIDE_LINKS.length; i += 1) {
      assert.ok(
        PUBLIC_FESTIVAL_GUIDE_LINKS[i - 1].publishedAt >=
          PUBLIC_FESTIVAL_GUIDE_LINKS[i].publishedAt
      );
    }
  });

  it("is not duplicated on the guides index list", () => {
    const guideSlugs = new Set(PUBLIC_GUIDE_LINKS.map((guide) => guide.slug));
    for (const festivalGuide of PUBLIC_FESTIVAL_GUIDE_LINKS) {
      assert.equal(guideSlugs.has(festivalGuide.slug), false);
    }
  });

  it("resolves guides by slug", () => {
    const link = findPublicFestivalGuideLinkBySlug("best-animated-movies-2026");
    assert.equal(link?.href, "/guides/best-animated-movies-2026");
    assert.equal(findPublicFestivalGuideLinkBySlug(""), null);
  });
});