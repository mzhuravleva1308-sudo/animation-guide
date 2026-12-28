import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessAnimationThreeAxis,
  ANIMATION_THREE_AXIS_ALLOWLIST_EMAILS,
} from "./animation-three-axis-access.mjs";

test("animation three-axis ranking is on for every viewer", () => {
  assert.equal(canAccessAnimationThreeAxis("mzhuravleva1308@gmail.com"), true);
  assert.equal(canAccessAnimationThreeAxis("someone@else.com"), true);
  assert.equal(canAccessAnimationThreeAxis(null), true);
  assert.equal(ANIMATION_THREE_AXIS_ALLOWLIST_EMAILS.length, 0);
});
