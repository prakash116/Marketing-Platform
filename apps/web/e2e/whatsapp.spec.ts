import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { gotoHydrated, withoutHydration } from "./utils";

/*
 * `/features/whatsapp`: the WhatsApp automation service page. Proves what only a real
 * browser can — that the header's Features menu actually reaches it, that the in-page
 * CTA jump lands on the right section, that the FAQ opens without client JavaScript,
 * and that the page is clean for axe in both colour schemes.
 */

const PATH = "/features/whatsapp";

test.describe("whatsapp feature page", () => {
  test("is indexable and ships Service + FAQ structured data", async ({ request }) => {
    const response = await request.get(PATH);
    expect(response.status()).toBe(200);

    const html = await response.text();
    expect(html).toContain('<meta name="robots" content="index, follow"');
    expect(html).toContain('"@type":"Service"');
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain("WhatsApp Business automation");
    // The ownership promise is the page's reason to exist: it must be in the server HTML.
    // The heading itself is split by AccentTitle (the accented phrase sits in its own span),
    // so assert on the card copy underneath it, which is one contiguous string.
    expect(html).toContain("Registered in your name");
    expect(html).toContain("not under ours");
  });

  test("the header's Features menu reaches it", async ({ page, isMobile }) => {
    test.skip(isMobile, "The mega menu is desktop only; the mobile sheet is covered elsewhere.");
    await gotoHydrated(page, "/");
    await page.getByRole("button", { name: /^Features/ }).hover();
    await page.getByRole("link", { name: /^WhatsApp / }).click();
    await expect(page).toHaveURL(new RegExp(`${PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("the hero CTA jumps to the capabilities section", async ({ page }) => {
    await gotoHydrated(page, PATH);
    await page.getByRole("link", { name: "See what we automate" }).click();
    await expect(page).toHaveURL(/#whatsapp-automate-title$/);
    const heading = page.locator("#whatsapp-automate-title");
    await expect(heading).toBeInViewport();
  });

  test("the primary CTA records where the visitor came from", async ({ page }) => {
    await gotoHydrated(page, PATH);
    await page.getByRole("link", { name: "Start free" }).first().click();
    await expect(page).toHaveURL(/\/signup\?ref=whatsapp$/);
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
