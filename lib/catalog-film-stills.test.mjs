import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const manifest = JSON.parse(
  readFileSync(new URL("./catalog-film-stills.json", import.meta.url), "utf8")
);

describe("catalog film stills manifest", () => {
  it("stores still paths without film titles", () => {
    const entries = Object.entries(manifest.films ?? {});
    assert.ok(entries.length > 0, "stills manifest should list films");

    for (const [filmId, entry] of entries) {
      assert.equal(
        Object.prototype.hasOwnProperty.call(entry, "title"),
        false,
        `${filmId} should not include a title`
      );
      assert.ok(Array.isArray(entry.stills), `${filmId} should list stills`);
      assert.ok(entry.stills.length > 0, `${filmId} should have still paths`);
      assert.match(String(entry.stills[0]), /^\/catalog\/stills\//);
    }
  });
});
