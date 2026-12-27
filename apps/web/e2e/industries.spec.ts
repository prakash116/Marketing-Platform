import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { gotoHydrated, settleReveals, withoutHydration } from "./utils";

/*
 * `/industries` and the six pages under it. Proves what only a browser can: the
 * header's Industries menu reaches a page, the hero jump lands on the week, every
 * page is indexable with Service + FAQ data, and the pages are clean for axe.
 */

const SLUGS = ["restaurants", "salons", "retail", "clinics", "gyms", "coaching"];

test.describe("industry pages", () => {
  test("the index and all six pages are indexable and carry structured data", async ({
    request,
  }) => {
    const index = await request.get("/industries");
    expect(index.status()).toBe(200);
    expect(await index.text()).toContain('"@type":"CollectionPage"');

    for (const slug of SLUGS) {
      const response = await request.get(`/industries/${slug}`);
      expect(response.status(), slug).toBe(200);
      const html = await response.text();
      expect(html, slug).toContain('<meta name="robots" content="index, follow"');
      expect(html, slug).toContain('"@type":"Service"');
      expect(html, slug).toContain('"@type":"FAQPage"');
      // Every drawn example owns up to being one.
      expect(html, slug).toContain("made-up names and numbers");
    }
  });

  test("an unknown industry is a real 404, and so are the other dynamic routes", async ({
    request,
  }) => {
    // A loading boundary above these routes would flush a 200 before notFound() runs.
    for (const path of ["/industries/bakeries", "/jobs/does-not-exist", "/c/nobody-here"]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(404);
    }
  });

  test("the header's Industries menu reaches a page", async ({ page, isMobile }) => {
    test.skip(isMobile, "The mega menu is desktop only; the mobile sheet is covered elsewhere.");
    await gotoHydrated(page, "/");
    await page.getByRole("button", { name: /^Industries/ }).hover();
    await page.getByRole("link", { name: /^Restaurants Fill tables/ }).click();
    await expect(page).toHaveURL(/\/industries\/restaurants$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("the hero CTA jumps to the week", async ({ page }) => {
    await gotoHydrated(page, "/industries/salons");
    await page.getByRole("link", { name: "See a salon's week" }).click();
    await expect(page).toHaveURL(/#industry-week-title$/);
    await expect(page.locator("#industry-week-title")).toBeInViewport();
  });

  test("the FAQ opens with scripting disabled", async ({ browser, isMobile }) => {
    test.skip(isMobile, "Covered on desktop; the markup is identical.");
    const context = await browser.newContext();
    const page = await context.newPage();
    await withoutHydration(page);
    await page.goto("/industries/clinics");
    const first = page.locator("details").first();
    await first.locator("summary").click();
    await expect(first).toHaveAttribute("open", "");
    await context.close();
  });

  test("no page overflows the viewport sideways", async ({ page }) => {
    // The appointment book and the timetable scroll inside their own box, never the page.
    for (const slug of SLUGS) {
      await page.goto(`/industries/${slug}`);
      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth, slug).toBeLessThanOrEqual(clientWidth);
    }
  });

  for (const path of ["/industries", "/industries/restaurants", "/industries/retail"]) {
    test(`${path} has no axe violations`, async ({ page }) => {
      await gotoHydrated(page, path);
      await settleReveals(page);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
