import assert from "node:assert/strict";
import test from "node:test";
import {
  parseMubiFilmSlug,
  resolveMubiTrailerMediaFromUrl,
} from "./mubi-trailer-media.mjs";

test("parseMubiFilmSlug reads locale and bare film trailer paths", () => {
  assert.equal(
    parseMubiFilmSlug("https://mubi.com/en/films/ville-neuve/trailer"),
    "ville-neuve"
  );
  assert.equal(
    parseMubiFilmSlug("https://mubi.com/es/films/the-senior-class/trailer"),
    "the-senior-class"
  );
  assert.equal(
    parseMubiFilmSlug("https://www.mubi.com/films/ville-neuve"),
    "ville-neuve"
  );
  assert.equal(parseMubiFilmSlug("https://mubi.com/search?q=flow"), null);
  assert.equal(parseMubiFilmSlug("https://youtube.com/watch?v=abc"), null);
});

test("resolveMubiTrailerMediaFromUrl maps API trailer_url + poster", async () => {
  const resolved = await resolveMubiTrailerMediaFromUrl(
    "https://mubi.com/en/films/ville-neuve/trailer",
    {
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            id: 211694,
            slug: "ville-neuve",
            trailer_url:
              "https://trailers.mubicdn.net/211694/optimised/trailer.mp4",
            stills: {
              retina: "https://assets.mubicdn.net/images/film/211694/image.jpg",
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        ),
    }
  );

  assert.deepEqual(resolved, {
    slug: "ville-neuve",
    pageUrl: "https://mubi.com/films/ville-neuve/trailer",
    mediaUrl: "https://trailers.mubicdn.net/211694/optimised/trailer.mp4",
    posterUrl: "https://assets.mubicdn.net/images/film/211694/image.jpg",
  });
});

test("resolveMubiTrailerMediaFromUrl returns null without trailer_url", async () => {
  const resolved = await resolveMubiTrailerMediaFromUrl(
    "https://mubi.com/films/missing-trailer",
    {
      fetchImpl: async () =>
        new Response(JSON.stringify({ slug: "missing-trailer" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    }
  );
  assert.equal(resolved, null);
});
