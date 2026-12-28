import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isPersonalizedPublicPath,
  publicPathFromViewerPath,
  requestHasSupabaseAuthCookie,
  viewerPathForPublicPath,
} from "./viewer-route.mjs";

describe("signed-in viewer routes", () => {
  it("rewrites catalog, guides, and festival pages with account chrome", () => {
    assert.equal(isPersonalizedPublicPath("/"), true);
    assert.equal(isPersonalizedPublicPath("/guides"), true);
    assert.equal(isPersonalizedPublicPath("/guides/films-like-flow"), true);
    assert.equal(isPersonalizedPublicPath("/festivals"), true);
    assert.equal(isPersonalizedPublicPath("/festivals/2026/annecy"), true);
  });

  it("leaves public pages without account chrome on the guest cache", () => {
    assert.equal(isPersonalizedPublicPath("/privacy"), false);
    assert.equal(isPersonalizedPublicPath("/contact"), false);
    assert.equal(isPersonalizedPublicPath("/lab/hero"), false);
    assert.equal(isPersonalizedPublicPath("/festivals/2026"), false);
    assert.equal(isPersonalizedPublicPath("/login"), false);
    assert.equal(isPersonalizedPublicPath("/signed-in"), false);
  });

  it("maps public paths to the private viewer rewrite", () => {
    assert.equal(viewerPathForPublicPath("/"), "/signed-in");
    assert.equal(
      viewerPathForPublicPath("/guides/films-like-flow"),
      "/signed-in/guides/films-like-flow"
    );
    assert.equal(publicPathFromViewerPath("/signed-in"), "/");
    assert.equal(
      publicPathFromViewerPath("/signed-in/guides/films-like-flow"),
      "/guides/films-like-flow"
    );
  });

  it("detects a live auth cookie and ignores empty or verifier cookies", () => {
    assert.equal(
      requestHasSupabaseAuthCookie([
        { name: "sb-abc-auth-token", value: "session" },
      ]),
      true
    );
    assert.equal(
      requestHasSupabaseAuthCookie([
        { name: "sb-abc-auth-token.0", value: "chunk" },
      ]),
      true
    );
    assert.equal(
      requestHasSupabaseAuthCookie([
        { name: "sb-abc-auth-token", value: "" },
      ]),
      false
    );
    assert.equal(
      requestHasSupabaseAuthCookie([
        { name: "sb-abc-auth-token-code-verifier", value: "pkce" },
      ]),
      false
    );
  });
});
