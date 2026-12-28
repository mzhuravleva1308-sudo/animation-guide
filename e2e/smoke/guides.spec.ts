import { test, expect } from "@playwright/test";

const PATH = "/guides/films-like-flow";
const TITLE = "9 Movies Like Flow | Resonale";
const DESCRIPTION =
  "Loved Flow (2024) for its quiet storytelling, emotional animal characters, or sense of adventure? Find more of what you loved in these 9 animated films.";

test.describe("Films like Flow guide", () => {
  test("has dedicated metadata and noindex when the guide is incomplete", async ({ request }) => {
    const response = await request.get(PATH);

    expect(response.status()).toBe(200);
    const html = await response.text();
    const firstHead = html.slice(0, html.indexOf("</head>") + "</head>".length);
    expect(firstHead).toContain("<title>");
    expect(firstHead).toMatch(/rel="canonical"/);
    expect(firstHead).toMatch(/name="robots"/);

    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe(TITLE);
    expect(html).toContain(DESCRIPTION);
    expect(html).toContain(`https://resonale.com${PATH}`);
    expect(html).toContain(`property="og:title" content="${TITLE}"`);
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toMatch(/property="og:image"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).not.toMatch(/Beautiful Animated Films to Watch Next/i);

    const unavailable = html.includes("This guide is temporarily unavailable.");
    if (unavailable) {
      expect(html).toMatch(/noindex/i);
      expect(firstHead).toMatch(/noindex/i);
    } else {
      expect(html).not.toMatch(/noindex/i);
      expect(firstHead).toMatch(/content="index,/);
      expect(html).toMatch(/CollectionPage/);
      expect(html).toMatch(/ItemList/);
      expect(html).toContain("https://resonale.com/#maria");
      expect(html).toMatch(/"@type":"Person"/);
      // Editorial body in HTML without relying on Suspense $RC replacement.
      expect(html).toContain('data-testid="film-list"');
      expect(html).toContain('data-testid="guide-film-note"');
      expect(html).not.toContain('data-testid="guide-page-pending"');
    }
  });

  test("renders as a Resonale catalog page, not a blog article", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(PATH);

    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(page.getByRole("link", { name: "Resonale home" })).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "9 Movies Like Flow",
      })
    ).toBeVisible();
    await expect(page.getByTestId("guide-attribution")).toBeVisible();
    await expect(page.getByTestId("guide-attribution-author")).toHaveText(
      "By Maria"
    );
    await expect(page.getByTestId("guide-attribution-updated")).toContainText(
      "Updated"
    );
    await expect(
      page.getByText("What struck me most about Flow", {
        exact: false,
      })
    ).toBeVisible();
    if ((await page.getByTestId("film-card").count()) > 0) {
      const collage = page.locator(
        '[data-testid="guide-intro-poster-collage"]:visible'
      );
      const anchorPoster = page.getByTestId("guide-anchor-poster");
      await expect(collage.or(anchorPoster).first()).toBeVisible();
      await expect(
        page.locator('[data-testid="guide-intro-poster"]:visible')
      ).toHaveCount(9);
    }
    await expect(page.getByTestId("guide-personal-note")).toHaveCount(0);
    await expect(page.getByTestId("guide-cta")).toHaveCount(0);
    await expect(
      page.getByText("If you’d like to keep exploring", { exact: false })
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Explore more like Flow" })
    ).toHaveCount(0);
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    await expect(
      page.getByText("Like this list? Let's make it more personal.")
    ).toBeVisible();
    await expect(
      page.getByText("Rate a few films to discover animation picked for you.")
    ).toBeVisible();
    await expect(
      page.getByText("Finding great animation is one thing.")
    ).toBeVisible();
    const tasteCtaBox = await page
      .locator('[data-testid="article-taste-cta"][data-variant="inline"]')
      .boundingBox();
    const travellingHeadingBox = await page
      .getByRole("heading", {
        level: 2,
        name: "If you wanted to keep travelling",
      })
      .boundingBox();
    expect(tasteCtaBox?.y ?? 0).toBeLessThan(travellingHeadingBox?.y ?? 0);
    await expect(page.getByTestId("guide-section-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("guide-related-index")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Coraline",
      })
    ).toHaveAttribute("href", "/guides/films-like-coraline");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Beautiful animated films",
      })
    ).toHaveAttribute("href", "/guides/beautiful-animated-films");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Strange festival animated movies",
      })
    ).toHaveAttribute("href", "/guides/strange-festival-animated-movies");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Indie animated movies beyond the studios",
      })
    ).toHaveAttribute("href", "/guides/indie-animated-movies-beyond-studios");
    await expect(page.getByTestId("nav-films")).toHaveCount(0);
    await expect(page.getByTestId("nav-saved")).toHaveCount(0);
    await expect(page.getByTestId("auth-status")).toBeVisible();

    const cards = page.getByTestId("film-card");
    const cardCount = await cards.count();
    if (cardCount > 0) {
      await expect(cards).toHaveCount(9);
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "If you loved how quiet it felt",
        })
      ).toBeVisible();
      await expect(
        page.getByText("These films make space for silence", {
          exact: false,
        })
      ).toBeVisible();
      await expect(page.getByTestId("guide-film-heading")).toHaveCount(9);
      await expect(page.getByTestId("guide-film-note")).toHaveCount(9);
      await expect(
        page.getByText("The adventure begins long before anyone sets sail", {
          exact: false,
        })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Rate 1 out of 10" }).first()
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Add to watchlist" }).first()
      ).toBeVisible();

      await page.getByRole("button", { name: "Rate 1 out of 10" }).first().click();
      await expect(page.getByTestId("email-auth-modal")).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });

  test("lets a guest start taste onboarding from the article CTA", async ({
    page,
  }) => {
    await page.goto(PATH);

    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    const inlineCta = page.locator(
      '[data-testid="article-taste-cta"][data-variant="inline"]'
    );
    await expect(
      inlineCta.getByTestId("article-taste-cta-get-started")
    ).toBeEnabled();
    await inlineCta.getByTestId("article-taste-cta-get-started").click();
    await expect(page.getByTestId("guest-onboarding-picker")).toBeVisible();
    await expect(
      page.getByTestId("guest-onboarding-poster").first()
    ).toBeVisible();
    await expect(
      page.locator(
        '[data-testid="guest-onboarding-poster"][data-film-title="Flow"]'
      )
    ).toHaveAttribute("data-liked", "true");
    await expect(page.getByTestId("guest-onboarding-continue")).toBeEnabled();
  });
});

const CORALINE_PATH = "/guides/films-like-coraline";
const CORALINE_TITLE = "9 Movies Like Coraline | Resonale";
const CORALINE_DESCRIPTION =
  "Nine films like Coraline to watch next — cozy creepy atmosphere, secret worlds, and whimsical dread that take children seriously.";

test.describe("Films like Coraline guide", () => {
  test("has dedicated metadata and noindex when the guide is incomplete", async ({
    request,
  }) => {
    const response = await request.get(CORALINE_PATH);

    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe(CORALINE_TITLE);
    expect(html).toContain(CORALINE_DESCRIPTION);
    expect(html).toContain(`https://resonale.com${CORALINE_PATH}`);
    expect(html).toContain(`property="og:title" content="${CORALINE_TITLE}"`);
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toMatch(/property="og:image"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).not.toMatch(/Beautiful Animated Films to Watch Next/i);

    const unavailable = html.includes("This guide is temporarily unavailable.");
    if (unavailable) {
      expect(html).toMatch(/noindex/i);
    } else {
      expect(html).not.toMatch(/noindex/i);
      expect(html).toMatch(/CollectionPage/);
      expect(html).toMatch(/ItemList/);
    }
  });

  test("renders as a Resonale catalog page, not a blog article", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(CORALINE_PATH);

    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(page.getByRole("link", { name: "Resonale home" })).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "9 Movies Like Coraline",
      })
    ).toBeVisible();
    await expect(
      page.getByText("There’s something irresistible about the world of Coraline", {
        exact: false,
      })
    ).toBeVisible();
    if ((await page.getByTestId("film-card").count()) > 0) {
      const collage = page.locator(
        '[data-testid="guide-intro-poster-collage"]:visible'
      );
      const anchorPoster = page.getByTestId("guide-anchor-poster");
      await expect(collage.or(anchorPoster).first()).toBeVisible();
      await expect(
        page.locator('[data-testid="guide-intro-poster"]:visible')
      ).toHaveCount(9);
    }
    await expect(page.getByTestId("guide-personal-note")).toHaveCount(0);
    await expect(page.getByTestId("guide-cta")).toHaveCount(0);
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    await expect(
      page.getByText("Like this list? Let's make it more personal.")
    ).toBeVisible();
    await expect(page.getByTestId("guide-section-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("guide-related-index")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Flow",
      })
    ).toHaveAttribute("href", "/guides/films-like-flow");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Strange festival animated movies",
      })
    ).toHaveAttribute("href", "/guides/strange-festival-animated-movies");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Beautiful animated films",
      })
    ).toHaveAttribute("href", "/guides/beautiful-animated-films");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Indie animated movies beyond the studios",
      })
    ).toHaveAttribute("href", "/guides/indie-animated-movies-beyond-studios");
    await expect(page.getByTestId("nav-films")).toHaveCount(0);
    await expect(page.getByTestId("nav-saved")).toHaveCount(0);
    await expect(page.getByTestId("auth-status")).toBeVisible();

    const cards = page.getByTestId("film-card");
    const cardCount = await cards.count();
    if (cardCount > 0) {
      await expect(cards).toHaveCount(9);
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "If you loved the cozy, creepy atmosphere",
        })
      ).toBeVisible();
      await expect(
        page.getByText("places that seem to have secrets of their own", {
          exact: false,
        })
      ).toBeVisible();
      await expect(page.getByTestId("guide-film-heading")).toHaveCount(9);
      await expect(page.getByTestId("guide-film-note")).toHaveCount(9);
      await expect(
        page.getByText("ordinary house feel full of secrets", {
          exact: false,
        })
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Rate 1 out of 10" }).first()
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Add to watchlist" }).first()
      ).toBeVisible();

      await page.getByRole("button", { name: "Rate 1 out of 10" }).first().click();
      await expect(page.getByTestId("email-auth-modal")).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });
});

const BEAUTIFUL_PATH = "/guides/beautiful-animated-films";
const BEAUTIFUL_TITLE = "Beautiful Animated Films Worth Discovering | Resonale";
const BEAUTIFUL_DESCRIPTION =
  "Beautiful animated films worth discovering: award-winning festival animation, tactile handmade worlds, and quiet atmospheric movies that feel alive.";

test.describe("Beautiful animated films guide", () => {
  test("has dedicated metadata, canonical URL, and JSON-LD when complete", async ({
    request,
  }) => {
    const response = await request.get(BEAUTIFUL_PATH);

    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe(BEAUTIFUL_TITLE);
    expect(html).toContain(BEAUTIFUL_DESCRIPTION);
    expect(html).toContain(`https://resonale.com${BEAUTIFUL_PATH}`);
    expect(html).toContain(`property="og:title" content="${BEAUTIFUL_TITLE}"`);
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toMatch(/property="og:image"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).not.toMatch(/Visually Stunning Movies Worth Discovering/);

    const unavailable = html.includes("This guide is temporarily unavailable.");
    if (unavailable) {
      expect(html).toMatch(/noindex/i);
    } else {
      expect(html).not.toMatch(/noindex/i);
      expect(html).toMatch(/CollectionPage/);
      expect(html).toMatch(/ItemList/);
      expect(html).toContain("Tito and the Birds");
    }
  });

  test("renders grouped beautiful animated films as a catalog page", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(BEAUTIFUL_PATH);

    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Beautiful Animated Films Worth Discovering",
      })
    ).toBeVisible();
    await expect(
      page.getByText("Beautiful animated films have a way of slowing me down", {
        exact: false,
      })
    ).toBeVisible();
    await expect(
      page.getByText("visually stunning animated movies", { exact: false })
    ).toBeVisible();
    await expect(page.getByTestId("guide-anchor-poster")).toHaveCount(0);
    await expect(page.getByTestId("guide-personal-note")).toHaveCount(0);
    await expect(page.getByTestId("guide-cta")).toHaveCount(0);
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    await expect(page.getByTestId("guide-section-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("guide-related-index")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Flow",
      })
    ).toHaveAttribute("href", "/guides/films-like-flow");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Coraline",
      })
    ).toHaveAttribute("href", "/guides/films-like-coraline");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Strange festival animated movies",
      })
    ).toHaveAttribute("href", "/guides/strange-festival-animated-movies");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Animation styles",
      })
    ).toHaveAttribute("href", "/guides/animation-styles");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Indie animated movies beyond the studios",
      })
    ).toHaveAttribute("href", "/guides/indie-animated-movies-beyond-studios");

    const cards = page.getByTestId("film-card");
    const cardCount = await cards.count();
    if (cardCount > 0) {
      await expect(cards).toHaveCount(9);
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Award-winning beauty",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Warm, tactile beauty",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Quiet, atmospheric beauty",
        })
      ).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });
});

const STRANGE_PATH = "/guides/strange-festival-animated-movies";
const STRANGE_TITLE =
  "Strange Festival Animated Movies You Probably Haven’t Seen | Resonale";
const STRANGE_DESCRIPTION =
  "Strange festival animated movies worth discovering: unusual independent and festival films where the world, the story, or familiar things refuse to behave.";

test.describe("Strange festival animated movies guide", () => {
  test("has dedicated metadata, canonical URL, and JSON-LD when complete", async ({
    request,
  }) => {
    const response = await request.get(STRANGE_PATH);

    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe(STRANGE_TITLE);
    expect(html).toContain(STRANGE_DESCRIPTION);
    expect(html).toContain(`https://resonale.com${STRANGE_PATH}`);
    expect(html).toContain(`property="og:title" content="${STRANGE_TITLE}"`);
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toMatch(/property="og:image"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');

    const unavailable = html.includes("This guide is temporarily unavailable.");
    if (unavailable) {
      expect(html).toMatch(/noindex/i);
    } else {
      expect(html).not.toMatch(/noindex/i);
      expect(html).toMatch(/CollectionPage/);
      expect(html).toMatch(/ItemList/);
      expect(html).toContain("Nobody");
      expect(html).toContain("Have a Nice Day");
    }
  });

  test("renders grouped strange festival animated movies as a catalog page", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(STRANGE_PATH);

    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Strange Festival Animated Movies",
      })
    ).toBeVisible();
    await expect(
      page.getByText("Sometimes we want something stranger", {
        exact: false,
      })
    ).toBeVisible();
    await expect(page.getByTestId("guide-anchor-poster")).toHaveCount(0);
    await expect(page.getByTestId("guide-personal-note")).toHaveCount(0);
    await expect(page.getByTestId("guide-cta")).toHaveCount(0);
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    await expect(page.getByTestId("guide-section-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("guide-related-index")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Beautiful animated films",
      })
    ).toHaveAttribute("href", "/guides/beautiful-animated-films");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Flow",
      })
    ).toHaveAttribute("href", "/guides/films-like-flow");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Coraline",
      })
    ).toHaveAttribute("href", "/guides/films-like-coraline");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Indie animated movies beyond the studios",
      })
    ).toHaveAttribute("href", "/guides/indie-animated-movies-beyond-studios");

    const cards = page.getByTestId("film-card");
    const cardCount = await cards.count();
    if (cardCount > 0) {
      await expect(cards).toHaveCount(9);
      await expect(page.getByTestId("guide-film-note")).toHaveCount(0);
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "When the world makes no normal sense",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "When the story runs on dream logic",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "When everything feels slightly wrong",
        })
      ).toBeVisible();
      await expect(
        page.getByText("worlds that are fundamentally unlike ours", {
          exact: false,
        })
      ).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });
});

const STYLES_PATH = "/guides/animation-styles";
const STYLES_TITLE = "Animation Styles: A Visual Guide to Different Types | Resonale";
const STYLES_DESCRIPTION =
  "Explore different animation styles, from hand-drawn 2D and stop motion to rotoscoping, experimental animation, painterly and watercolor styles, with film examples.";

test.describe("Animation styles guide", () => {
  test("has dedicated metadata, canonical URL, and JSON-LD when complete", async ({
    request,
  }) => {
    const response = await request.get(STYLES_PATH);

    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe(STYLES_TITLE);
    expect(html).toContain(STYLES_DESCRIPTION);
    expect(html).toContain(`https://resonale.com${STYLES_PATH}`);
    expect(html).toContain(`property="og:title" content="${STYLES_TITLE}"`);
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toMatch(/property="og:image"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');

    const unavailable = html.includes("This guide is temporarily unavailable.");
    if (unavailable) {
      expect(html).toMatch(/noindex/i);
    } else {
      expect(html).not.toMatch(/noindex/i);
      expect(html).toMatch(/CollectionPage/);
      expect(html).toMatch(/ItemList/);
      expect(html).toContain("Josep");
      expect(html).toContain("The Illusionist");
    }
  });

  test("renders grouped animation styles as a catalog page", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(STYLES_PATH);

    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Animation Styles: A Visual Guide to Different Types of Animation",
      })
    ).toBeVisible();
    await expect(
      page.getByText("Animation styles are often easier to feel than to name", {
        exact: false,
      })
    ).toBeVisible();
    await expect(page.getByTestId("guide-anchor-poster")).toHaveCount(0);
    await expect(page.getByTestId("guide-personal-note")).toHaveCount(0);
    await expect(page.getByTestId("guide-cta")).toHaveCount(0);
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    await expect(page.getByTestId("guide-section-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("guide-related-index")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Beautiful animated films",
      })
    ).toHaveAttribute("href", "/guides/beautiful-animated-films");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Flow",
      })
    ).toHaveAttribute("href", "/guides/films-like-flow");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Coraline",
      })
    ).toHaveAttribute("href", "/guides/films-like-coraline");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Strange festival animated movies",
      })
    ).toHaveAttribute("href", "/guides/strange-festival-animated-movies");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Indie animated movies beyond the studios",
      })
    ).toHaveAttribute("href", "/guides/indie-animated-movies-beyond-studios");

    const cards = page.getByTestId("film-card");
    const cardCount = await cards.count();
    if (cardCount > 0) {
      await expect(cards).toHaveCount(19);
      await expect(page.getByTestId("guide-film-note")).toHaveCount(0);
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Hand-drawn and traditional 2D animation",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "3D animation",
        })
      ).toBeVisible();
      await expect(
        page.getByText("2D animation movies", { exact: false })
      ).toBeVisible();
      await expect(
        page.getByText("artistic animation", { exact: false })
      ).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });
});

const INDIE_PATH = "/guides/indie-animated-movies-beyond-studios";
const INDIE_TITLE =
  "Indie Animated Movies Beyond the Big Studios | Resonale";
const INDIE_DESCRIPTION =
  "Indie animated movies beyond the big studios: nine independent and festival films with real wonder, handmade worlds, and stories studio formulas would not tell.";

test.describe("Indie animated movies beyond studios guide", () => {
  test("has dedicated metadata, canonical URL, and JSON-LD when complete", async ({
    request,
  }) => {
    const response = await request.get(INDIE_PATH);

    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe(INDIE_TITLE);
    expect(html).toContain(INDIE_DESCRIPTION);
    expect(html).toContain(`https://resonale.com${INDIE_PATH}`);
    expect(html).toContain(`property="og:title" content="${INDIE_TITLE}"`);
    expect(html).toContain('property="og:locale" content="en_US"');
    expect(html).toMatch(/property="og:image"/);
    expect(html).toContain('name="twitter:card" content="summary_large_image"');

    const unavailable = html.includes("This guide is temporarily unavailable.");
    if (unavailable) {
      expect(html).toMatch(/noindex/i);
    } else {
      expect(html).not.toMatch(/noindex/i);
      expect(html).toMatch(/CollectionPage/);
      expect(html).toMatch(/ItemList/);
      expect(html).toContain("The Painting");
      expect(html).toContain("Sultana's Dream");
    }
  });

  test("renders grouped indie animated movies beyond studios as a catalog page", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto(INDIE_PATH);

    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Indie Animated Movies Beyond the Big Studios",
      })
    ).toBeVisible();
    await expect(
      page.getByText("When I say I love cartoons", {
        exact: false,
      })
    ).toBeVisible();
    await expect(
      page.getByText("indie animated movies beyond the studios", { exact: false })
    ).toBeVisible();
    await expect(page.getByTestId("guide-anchor-poster")).toHaveCount(0);
    await expect(page.getByTestId("guide-personal-note")).toHaveCount(0);
    await expect(page.getByTestId("guide-cta")).toHaveCount(0);
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="inline"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="article-taste-cta"][data-variant="banner"]')
    ).toBeVisible();
    await expect(page.getByTestId("guide-section-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("guide-related-index")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Flow",
      })
    ).toHaveAttribute("href", "/guides/films-like-flow");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "9 Movies Like Coraline",
      })
    ).toHaveAttribute("href", "/guides/films-like-coraline");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Beautiful animated films",
      })
    ).toHaveAttribute("href", "/guides/beautiful-animated-films");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Strange festival animated movies",
      })
    ).toHaveAttribute("href", "/guides/strange-festival-animated-movies");
    await expect(
      page.getByTestId("guide-related").getByRole("link", {
        name: "Animation styles",
      })
    ).toHaveAttribute("href", "/guides/animation-styles");

    const cards = page.getByTestId("film-card");
    const cardCount = await cards.count();
    if (cardCount > 0) {
      await expect(cards).toHaveCount(9);
      await expect(page.getByTestId("guide-film-note")).toHaveCount(0);
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "If you wanted a sense of wonder",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "When the film is built by hand",
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Stories the big studios would not tell",
        })
      ).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });
});

test.describe("Guides index", () => {
  test("has dedicated metadata and lists editorial guides", async ({
    request,
    page,
  }) => {
    const response = await request.get("/guides");
    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").replaceAll(
      "&amp;",
      "&"
    );
    expect(title).toBe("Guides to Animated Films | Resonale");
    expect(html).toContain("https://resonale.com/guides");
    expect(html).not.toMatch(/noindex/i);

    await page.goto("/guides");
    await expect(page.getByTestId("guides-index")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Guides to Animated Films" })
    ).toBeVisible();
    await expect(page.getByTestId("nav-animation")).toBeVisible();
    await expect(page.getByTestId("auth-status")).toBeVisible();
    await expect(
      page.getByTestId("guides-index-how-to-find-animation-youll-love")
    ).toHaveAttribute("href", "/guides/how-to-find-animation-youll-love");
    await expect(
      page.getByTestId("guides-index-cover-how-to-find-animation-youll-love")
    ).toBeVisible();
    await expect(page.getByTestId("guides-index-films-like-flow")).toHaveAttribute(
      "href",
      "/guides/films-like-flow"
    );
    await expect(
      page.getByTestId("guides-index-films-like-coraline")
    ).toHaveAttribute("href", "/guides/films-like-coraline");
    await expect(
      page.getByTestId("guides-index-beautiful-animated-films")
    ).toHaveAttribute("href", "/guides/beautiful-animated-films");
    await expect(
      page.getByTestId("guides-index-strange-festival-animated-movies")
    ).toHaveAttribute("href", "/guides/strange-festival-animated-movies");
    await expect(
      page.getByTestId("guides-index-animation-styles")
    ).toHaveAttribute("href", "/guides/animation-styles");
    await expect(
      page.getByTestId("guides-index-cover-films-like-flow")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-cover-films-like-coraline")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-cover-beautiful-animated-films")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-cover-strange-festival-animated-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-cover-animation-styles")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-indie-animated-movies-beyond-studios")
    ).toHaveAttribute("href", "/guides/indie-animated-movies-beyond-studios");
    await expect(
      page.getByTestId("guides-index-cover-indie-animated-movies-beyond-studios")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-adam-elliot-movies")
    ).toHaveAttribute("href", "/guides/adam-elliot-movies");
    await expect(
      page.getByTestId("guides-index-cover-adam-elliot-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-funny-animated-movies")
    ).toHaveAttribute("href", "/guides/funny-animated-movies");
    await expect(
      page.getByTestId("guides-index-cover-funny-animated-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-claude-barras-movies")
    ).toHaveAttribute("href", "/guides/claude-barras-movies");
    await expect(
      page.getByTestId("guides-index-cover-claude-barras-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-michael-dudok-de-wit-movies")
    ).toHaveAttribute("href", "/guides/michael-dudok-de-wit-movies");
    await expect(
      page.getByTestId("guides-index-cover-michael-dudok-de-wit-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-gints-zilbalodis-movies")
    ).toHaveAttribute("href", "/guides/gints-zilbalodis-movies");
    await expect(
      page.getByTestId("guides-index-cover-gints-zilbalodis-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-sylvain-chomet-movies")
    ).toHaveAttribute("href", "/guides/sylvain-chomet-movies");
    await expect(
      page.getByTestId("guides-index-cover-sylvain-chomet-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-tomm-moore-movies")
    ).toHaveAttribute("href", "/guides/tomm-moore-movies");
    await expect(
      page.getByTestId("guides-index-cover-tomm-moore-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-best-animated-movies-for-adults")
    ).toHaveAttribute("href", "/guides/best-animated-movies-for-adults");
    await expect(
      page.getByTestId("guides-index-cover-best-animated-movies-for-adults")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-best-stop-motion-movies")
    ).toHaveAttribute("href", "/guides/best-stop-motion-movies");
    await expect(
      page.getByTestId("guides-index-cover-best-stop-motion-movies")
    ).toBeVisible();
    await expect(
      page.getByTestId("guides-index-clay-animation-movies")
    ).toHaveAttribute("href", "/guides/clay-animation-movies");
    await expect(
      page.getByTestId("guides-index-cover-clay-animation-movies")
    ).toBeVisible();
  });

  test("article titles open the guide pages", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/guides");
    await page.getByTestId("guides-index-films-like-flow").click();

    await expect(page).toHaveURL("/guides/films-like-flow");
    await expect(page.getByTestId("guide-page")).toBeVisible();
    expect(pageErrors.join("\n")).not.toMatch(/Maximum update depth exceeded/i);
  });
});

test.describe("Guide links in the public footer", () => {
  test("links to the guides index from the catalog homepage", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByTestId("footer-guides-link")).toHaveAttribute(
      "href",
      "/guides"
    );
    await expect(page.getByTestId("footer-guides-link")).toHaveText("Guides");
    await expect(page.getByTestId("footer-guide-films-like-flow")).toHaveCount(0);
    await expect(
      page.getByTestId("footer-guide-beautiful-animated-films")
    ).toHaveCount(0);
    await expect(
      page.getByTestId("footer-guide-strange-festival-animated-movies")
    ).toHaveCount(0);
  });
});
