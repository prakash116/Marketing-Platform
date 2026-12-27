import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { gotoHydrated, withoutHydration } from "./utils";

/*
 * `/features/reports`: the monthly reporting page. Proves what only a real browser
 * can — that the header's Features menu reaches it, that the in-page CTA jump
 * lands, that the FAQ opens without client JavaScript, that the sample report is
 * labelled as a sample wherever a reader looks, and that the page is clean for axe
 * in both colour schemes.
 */

const PATH = "/features/reports";

test.describe("reports feature page", () => {
  test("is indexable and ships Service + FAQ structured data", async ({ request }) => {
    const response = await request.get(PATH);
    expect(response.status()).toBe(200);

    const html = await response.text();
    expect(html).toContain('<meta name="robots" content="index, follow"');
    expect(html).toContain('"@type":"Service"');
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain("Marketing performance reporting");
    // The promise the page is built on. The heading is split by AccentTitle, so
    // assert on the copy underneath it.
    expect(html).toContain("Made-up numbers for a made-up clinic");
    expect(html).toContain("fix the report, not the account");
  });

  test("the header's Features menu reaches it", async ({ page, isMobile }) => {
    test.skip(isMobile, "The mega menu is desktop only; the mobile sheet is covered elsewhere.");
    await gotoHydrated(page, "/");
    await page.getByRole("button", { name: /^Features/ }).hover();
    await page.getByRole("link", { name: /^Reports / }).click();
    await expect(page).toHaveURL(new RegExp(`${PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("the hero CTA jumps to what is in the report", async ({ page }) => {
    await gotoHydrated(page, PATH);
    await page.getByRole("link", { name: "See what is in it" }).click();
    await expect(page).toHaveURL(/#reports-anatomy-title$/);
    await expect(page.locator("#reports-anatomy-title")).toBeInViewport();
  });

  test("the primary CTA records where the visitor came from", async ({ page }) => {
    await gotoHydrated(page, PATH);
    await page.getByRole("link", { name: "Start free" }).first().click();
    await expect(page).toHaveURL(/\/signup\?ref=reports$/);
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

  test("never passes the sample report off as a result", async ({ page }) => {
    // Every figure on this page belongs to an invented clinic. The only place
    // numbers appear is inside the sheet, and the sheet has to say so in both
    // the badge a skimmer sees and the caption a reader sees.
    await gotoHydrated(page, PATH);
    const sheet = page.getByRole("figure", {
      name: "An example of the monthly report, not a real client's",
    });
    await expect(sheet).toContainText("Sample");
    await expect(sheet).toContainText("Made-up numbers for a made-up clinic");

    // No rupee figure anywhere outside that sheet.
    const outside = await page.evaluate(() => {
      const main = document.querySelector("main");
      const figure = main?.querySelector("figure");
      const clone = main?.cloneNode(true) as HTMLElement | undefined;
      if (figure && clone) clone.querySelector("figure")?.remove();
      return clone?.innerText ?? "";
    });
    expect(outside).not.toMatch(/₹\s?\d/);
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
      blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" ")}`),
    ).toEqual([]);
  });
});
