import assert from "node:assert/strict";
import test from "node:test";
import {
  FAMILY_FRIENDLY_QUICK_FILTER,
  assessFamilyFriendlyFromKidSafety,
  assessFamilyFriendlyFromTmdb,
  EDITORIAL_FAMILY_EXCLUDES,
  editorialFamilyAgeByTitle,
  familyGuideAgeByTitle,
  familyGuideTitleSet,
  familyMinAgeFromUsCertification,
  normalizeFamilyMinAge,
  parseFamilyMinAgeLabel,
  withFamilyFriendlyQuickFilter,
} from "./family-friendly-quick-filter.mjs";

test("familyGuideAgeByTitle maps editorial ages", () => {
  const byTitle = familyGuideAgeByTitle();
  assert.equal(byTitle.get("Ernest & Celestine"), 3);
  assert.equal(byTitle.get("Zarafa"), 5);
  assert.equal(byTitle.get("Song of the Sea"), 7);
  assert.ok(familyGuideTitleSet().has("Mirai"));
  assert.equal(editorialFamilyAgeByTitle().get("Ghost Cat Anzu"), 7);
  assert.ok(EDITORIAL_FAMILY_EXCLUDES.has("Fantastic Planet"));
  assert.equal(editorialFamilyAgeByTitle().has("Ronal Barbaren"), false);
});

test("parseFamilyMinAgeLabel and normalizeFamilyMinAge", () => {
  assert.equal(parseFamilyMinAgeLabel("Ages 3+"), 3);
  assert.equal(parseFamilyMinAgeLabel("Ages 7+"), 7);
  assert.equal(parseFamilyMinAgeLabel("10+"), 12);
  assert.equal(normalizeFamilyMinAge(5), 5);
  assert.equal(normalizeFamilyMinAge(4), null);
});

test("familyMinAgeFromUsCertification maps G/PG/PG-13", () => {
  assert.equal(familyMinAgeFromUsCertification("G"), 3);
  assert.equal(familyMinAgeFromUsCertification("PG"), 5);
  assert.equal(familyMinAgeFromUsCertification("PG-13"), 12);
  assert.equal(familyMinAgeFromUsCertification("R"), null);
});

test("assessFamilyFriendlyFromKidSafety keeps clear family-friendly rows with age", () => {
  const yes = assessFamilyFriendlyFromKidSafety("family-friendly");
  assert.equal(yes.decision, "yes");
  assert.equal(yes.family_min_age, 5);

  const spooky = assessFamilyFriendlyFromKidSafety(
    "family-friendly with spooky themes"
  );
  assert.equal(spooky.decision, "yes");
  assert.equal(spooky.family_min_age, 7);

  assert.equal(
    assessFamilyFriendlyFromKidSafety(
      "family-accessible with frightening moments"
    ).decision,
    "yes"
  );
});

test("assessFamilyFriendlyFromKidSafety omits adult / hard-no rows", () => {
  assert.equal(
    assessFamilyFriendlyFromKidSafety("adult themes").decision,
    "no"
  );
  assert.equal(
    assessFamilyFriendlyFromKidSafety(
      "family-accessible, adult reflection"
    ).decision,
    "no"
  );
  assert.equal(
    assessFamilyFriendlyFromKidSafety(
      "adult themes, Holocaust context"
    ).decision,
    "no"
  );
});

test("assessFamilyFriendlyFromTmdb uses Family genre and US cert", () => {
  const pg = assessFamilyFriendlyFromTmdb({
    genres: ["Animation", "Family"],
    usCertification: "PG",
  });
  assert.equal(pg.decision, "yes");
  assert.equal(pg.family_min_age, 5);

  assert.equal(
    assessFamilyFriendlyFromTmdb({
      genres: ["Animation", "Drama"],
      usCertification: "R",
    }).decision,
    "no"
  );
});

test("withFamilyFriendlyQuickFilter merges without duplicating", () => {
  assert.deepEqual(
    withFamilyFriendlyQuickFilter(["sci-fi", "connection"], true),
    ["sci-fi", "connection", FAMILY_FRIENDLY_QUICK_FILTER]
  );
  assert.deepEqual(
    withFamilyFriendlyQuickFilter(["family-friendly", "sarcasm"], true),
    ["sarcasm", FAMILY_FRIENDLY_QUICK_FILTER]
  );
  assert.deepEqual(
    withFamilyFriendlyQuickFilter(["family-friendly", "distance"], false),
    ["distance"]
  );
});
