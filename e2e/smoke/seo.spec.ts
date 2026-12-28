import { test, expect } from "@playwright/test";

const EXPECTED_DESCRIPTION =
  "Find strange, beautiful and emotionally resonant animated films to watch next. Indie and festival animation worldwide.";

test.describe("Public SEO basics", () => {
  test("home title and description use the Resonale brand", async ({
    request,
  }) => {
    const response = await request.get("/");

    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    expect(title).toContain("Resonale");
    expect(title).toMatch(/Indie/);
    expect(title).toMatch(/Festival Animation Guide/);
    expect(html).toContain(`content="${EXPECTED_DESCRIPTION}"`);
    expect(html).toContain("og:image");
    expect(html).toContain("/og.jpg");
    expect(html).toContain("application/ld+json");
    expect(html).toContain('"@type":"WebSite"');
    expect(html).toContain('"@type":"WebPage"');
    expect(html).toContain('"@type":"Organization"');
    expect(html).toContain('"@type":"Person"');
    expect(html).toContain("primaryImageOfPage");
    expect(html).toContain("https://resonale.com/#maria");
  });

  test("filter query URLs canonicalize to the homepage", async ({
    request,
  }) => {
    const response = await request.get("/?filter=sci-fi");

    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toMatch(/rel="canonical"/);
    expect(html).toContain("https://resonale.com");
    expect(html).not.toMatch(/rel="canonical"[^>]*filter=/);
  });

  test("robots.txt allows the catalog and points at the production sitemap", async ({
    request,
  }) => {
    const response = await request.get("/robots.txt");

    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Allow: /");
    expect(body).toContain("Disallow: /admin/");
    expect(body).toContain("Disallow: /login");
    expect(body).toContain("Disallow: /auth/");
    expect(body).toContain("Disallow: /api/");
    expect(body).toContain("Disallow: /p/");
    expect(body).toContain("Sitemap: https://resonale.com/sitemap.xml");
    expect(body).not.toMatch(/Disallow:\s*\/_next/i);
  });

  test("films-like-flow puts title canonical robots in the first head", async ({
    request,
  }) => {
    const response = await request.get("/guides/films-like-flow");
    expect(response.status()).toBe(200);
    const html = await response.text();
    const headEnd = html.indexOf("</head>");
    expect(headEnd).toBeGreaterThan(0);
    const firstHead = html.slice(0, headEnd);
    expect(firstHead).toContain("9 Movies Like Flow | Resonale");
    expect(firstHead).toContain('rel="canonical"');
    expect(firstHead).toContain("films-like-flow");
    expect(firstHead).toMatch(/name="robots"/);
    expect(firstHead).not.toMatch(/noindex/i);
    expect(html).toContain('data-testid="film-list"');
    expect(html).not.toContain('data-testid="guide-page-pending"');
  });

  test("sitemap.xml lists the public homepage and editorial guides, not legal pages", async ({
    request,
  }) => {
    const response = await request.get("/sitemap.xml");

    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("https://resonale.com/");
    expect(body).toContain("<loc>https://resonale.com/guides</loc>");
    expect(body).toContain(
      "<loc>https://resonale.com/guides/how-to-find-animation-youll-love</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/films-like-flow</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/films-like-coraline</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/beautiful-animated-films</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/strange-festival-animated-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/animation-styles</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/indie-animated-movies-beyond-studios</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/tomm-moore-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/best-animated-movies-for-adults</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/best-stop-motion-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/clay-animation-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/sad-animated-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/christmas-new-year-animated-films</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/films-like-spirited-away</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/adam-elliot-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/sylvain-chomet-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/claude-barras-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/michael-dudok-de-wit-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/gints-zilbalodis-movies</loc>"
    );
    expect(body).toContain(
      "<loc>https://resonale.com/guides/funny-animated-movies</loc>"
    );
    expect(body).toContain("<lastmod>");
    expect(body).not.toContain("https://resonale.com/privacy");
    expect(body).not.toContain("https://resonale.com/contact");
    expect(body).toContain("<urlset");
    expect(body).not.toContain("?media=");
  });
});
