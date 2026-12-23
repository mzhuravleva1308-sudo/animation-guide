import { test, expect } from "@playwright/test";

test.describe("Home page", () => {
  test("renders the public catalog for guests", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    await page.goto("/");

    await expect(page.getByRole("link", { name: /Resonale/i })).toBeVisible();
    await expect(page.getByTestId("guest-onboarding-banner")).toBeVisible();
    await expect(page.getByTestId("film-search-input")).toHaveCount(0);
    await expect(page.getByTestId("film-list")).toBeVisible();
    await expect(page.getByTestId("account-menu-trigger")).toHaveAttribute(
      "aria-label",
      "Account menu"
    );
    expect(consoleErrors).toEqual([]);

    const favicon = await page.evaluate(async () => {
      const icon = document.querySelector(
        'link[rel="icon"], link[rel="shortcut icon"]'
      ) as HTMLLinkElement | null;
      const href = icon?.href ?? "/favicon.ico";
      const response = await fetch(href);
      return { ok: response.ok, type: response.headers.get("content-type") };
    });
    expect(favicon.ok).toBe(true);
    expect(favicon.type).toMatch(/image\//);
  });

  test("lets a guest like popular posters and then asks to create an account", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByTestId("guest-onboarding-banner")).toBeVisible();
    await page.getByTestId("guest-onboarding-get-started").click();
    await expect(page.getByTestId("guest-onboarding-picker")).toBeVisible();
    await expect(page.getByTestId("guest-onboarding-search-input")).toBeVisible();
    await expect(page.getByTestId("film-search-input")).toHaveCount(0);
    await expect(page.getByTestId("guest-onboarding-poster").first()).toBeVisible();
    await expect(page.getByTestId("guest-onboarding-poster").first()).toHaveAttribute(
      "data-film-title",
      "Spirited Away"
    );

    await page.getByTestId("guest-onboarding-search-input").fill("Persepolis");
    const persepolisPoster = page.locator(
      '[data-testid="guest-onboarding-poster"][data-film-title="Persepolis"]'
    );
    await expect(persepolisPoster).toBeVisible();
    await persepolisPoster.click();
    await expect(page.getByTestId("guest-onboarding-continue")).toBeEnabled();
    await page.getByTestId("guest-onboarding-continue").click();

    await expect(page.getByTestId("guest-onboarding-recommendations")).toBeVisible();
    await expect(page.getByTestId("guest-onboarding-recommendation")).toHaveCount(3);
    await expect(page.getByTestId("guest-onboarding-trailer").first()).toBeVisible();
    await expect(page.getByTestId("email-auth-modal")).toHaveCount(0);
    await page.getByTestId("guest-onboarding-more").click();

    await expect(page.getByTestId("email-auth-modal")).toBeVisible();
    await expect(page.getByTestId("email-auth-modal")).toHaveAttribute(
      "data-auth-reason",
      "onboarding"
    );
    await expect(page.getByTestId("email-auth-modal-title")).toHaveText(
      "Save your taste and recommendations"
    );
  });
});
