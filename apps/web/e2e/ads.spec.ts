import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { gotoHydrated, withoutHydration } from "./utils";

/*
 * `/features/ads`: the Meta and Google ads service page. Proves what only a real
 * browser can — that the header's Features menu reaches it, that the in-page CTA
 * jump lands on the right section, that the FAQ opens without client JavaScript,
 * and that the page is clean for axe in both colour schemes.
 */

const PATH = "/features/ads";

test.describe("ads feature page", () => {
  test("is indexable and ships Service + FAQ structured data", async ({ request }) => {
    const response = await request.get(PATH);
    expect(response.status()).toBe(200);

    const html = await response.text();
    expect(html).toContain('<meta name="robots" content="index, follow"');
    expect(html).toContain('"@type":"Service"');
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain("Online advertising management");
    // Whose account and whose money is the page's reason to exist, so it must be
    // in the server HTML. The heading itself is split by AccentTitle, so assert
    // on the card copy underneath it.
    expect(html).toContain("Your card pays Meta and Google");
    expect(html).toContain("never take a cut of it");
  });

  test("the header's Features menu reaches it", async ({ page, isMobile }) => {
    test.skip(isMobile, "The mega menu is desktop only; the mobile sheet is covered elsewhere.");
    await gotoHydrated(page, "/");
    await page.getByRole("button", { name: /^Features/ }).hover();
    await page.getByRole("link", { name: /^Ads \(Meta \+ Google\) / }).click();
    await expect(page).toHaveURL(new RegExp(`${PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("the hero CTA jumps to the setup section", async ({ page }) => {
    await gotoHydrated(page, PATH);
    await page.getByRole("link", { name: "See what we set up" }).click();
    await expect(page).toHaveURL(/#ads-setup-title$/);
    await expect(page.locator("#ads-setup-title")).toBeInViewport();
  });

  test("the primary CTA records where the visitor came from", async ({ page }) => {
    await gotoHydrated(page, PATH);
    await page.getByRole("link", { name: "Start free" }).first().click();
    await expect(page).toHaveURL(/\/signup\?ref=ads$/);
  });

  test("the FAQ opens with scripting disabled", async ({ browser }) => {
    // <details> is native, so the answers must open before any component code loads.
    const context = await browser.newContext();
    const page = await context.newPage();
    await withoutHydration(page);
    await page.goto(PATH);
    const first = page.locator("details").first();
    await expect(first).not.toHaveAttribute("open", "");
    await first.locator("summary").click();
    await expect(first).toHaveAttribute("open", "");
    await context.close();
  });

  test("promises no result figures anywhere on the page", async ({ page }) => {
    // An ads page that quotes a cost per lead or a percentage lift is making a
    // promise nobody can keep. Guard the rendered text, not just the preview card.
    await gotoHydrated(page, PATH);
    const main = await page.locator("main").innerText();
    expect(main).not.toMatch(/₹\s?\d|Rs\.?\s?\d|\d+\s?%/);
  });

  test("has no serious or critical accessibility violations", async ({ page }) => {
    await gotoHydrated(page, PATH);
    // Open every answer so the expanded state is audited too.
    await page.evaluate(() => {
      for (const item of document.querySelectorAll("details")) item.open = true;
    });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const blocking = results.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    );
    expect(
      blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
  });
});
