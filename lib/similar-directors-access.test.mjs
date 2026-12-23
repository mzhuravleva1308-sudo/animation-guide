import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessSimilarDirectors,
  SIMILAR_DIRECTORS_ALLOWLIST_EMAILS,
} from "./similar-directors-access.mjs";

test("similar directors filter allowlists the internal email only", () => {
  assert.equal(canAccessSimilarDirectors("mzhuravleva1308@gmail.com"), true);
  assert.equal(canAccessSimilarDirectors("MZhuravleva1308@gmail.com"), true);
  assert.equal(canAccessSimilarDirectors("someone@else.com"), false);
  assert.equal(canAccessSimilarDirectors(null), false);
  assert.ok(
    SIMILAR_DIRECTORS_ALLOWLIST_EMAILS.includes("mzhuravleva1308@gmail.com")
  );
});
