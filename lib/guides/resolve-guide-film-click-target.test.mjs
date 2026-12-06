export {
  resolveFilmClickTargetFromAncestors as resolveGuideFilmClickTargetFromAncestors,
} from "./resolve-film-click-target.mjs";

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveGuideFilmClickTargetFromAncestors } from "./resolve-guide-film-click-target.mjs";

describe("resolveGuideFilmClickTargetFromAncestors (compat)", () => {
  it("still maps trailer clicks", () => {
    assert.equal(
      resolveGuideFilmClickTargetFromAncestors([
        { "data-testid": "film-trailer-link" },
        { "data-testid": "film-card" },
      ]),
      "trailer"
    );
  });
});
