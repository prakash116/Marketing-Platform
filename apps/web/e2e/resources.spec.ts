import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { gotoHydrated } from "./utils";

import type { Page } from "@playwright/test";

/**
 * Reveal fades elements in as they scroll into view; axe sampling a colour
 * mid-fade reports a false contrast failure. Force every reveal to its final
 * state before measuring.
 */
async function settleReveals(page: Page) {
  await page.addStyleTag({
    content:
      "[data-reveal]{transition:none!important;opacity:1!important;transform:none!important}",
  });
  await page.waitForTimeout(100);
}

/*
 * The pages behind the Resources menu and the header's other formerly dead
 * links: /features, /demo, /blog, /help, /case-studies and /templates. Proves
 * what only a browser can: the menu reaches them, the demo form really posts
 * to the API and gets a receipt, the help search narrows, the templates copy
 * button writes to the clipboard, the dynamic slugs 404, and axe is clean.
 */

const PAGES = [
  { path: "/features", type: '"@type":"CollectionPage"', text: "Six things, one team" },
  { path: "/demo", type: '"@type":"ContactPage"', text: "Tell us where to call" },
  { path: "/blog", type: '"@type":"Blog"', text: "Guides you can act on" },
  {
    path: "/blog/whatsapp-broadcast-people-do-not-block",
    type: '"@type":"BlogPosting"',
    text: "Start with permission",
  },
  { path: "/help", type: '"@type":"FAQPage"', text: "Still stuck?" },
  { path: "/case-studies", type: '"@type":"CollectionPage"', text: "How a campaign actually runs" },
  {
    path: "/case-studies/sharma-sweets",
    type: '"Illustrative example"',
    text: "A worked example, not a client",
  },
  {
    path: "/templates",
    type: '"@type":"CollectionPage"',
    text: "Plain messages that small businesses actually send",
  },
] as const;

test.describe("resources pages", () => {
  test("every page is indexable with structured data and its own copy", async ({ request }) => {
    for (const page of PAGES) {
      const response = await request.get(page.path);
      expect(response.status(), page.path).toBe(200);
      const html = await response.text();
      expect(html, page.path).toContain('<meta name="robots" content="index, follow"');
      expect(html, page.path).toContain(page.type);
      expect(html, page.path).toContain(page.text);
    }
  });

  test("unknown blog and example slugs are real 404s", async ({ request }) => {
    for (const path of ["/blog/not-a-post", "/case-studies/real-client"]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(404);
    }
  });

  test("the header's Resources menu reaches the help centre", async ({ page, isMobile }) => {
    test.skip(isMobile, "The mega menu is desktop only; the mobile sheet is covered elsewhere.");
    await gotoHydrated(page, "/");
    await page.getByRole("button", { name: /^Resources/ }).hover();
    await page.getByRole("link", { name: /^Help centre / }).click();
    await expect(page).toHaveURL(/\/help$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("the help search narrows the questions and opens the matches", async ({ page }) => {
    await gotoHydrated(page, "/help");
    const all = await page.locator("details").count();
    await page.getByRole("searchbox", { name: "Search the help centre" }).fill("gst invoice");
    await expect.poll(() => page.locator("details").count()).toBeLessThan(all);
    await expect(page.locator("details").first()).toHaveAttribute("open", "");
  });

  test("a template copies to the clipboard", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "Clipboard permissions are only grantable in Chromium.");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await gotoHydrated(page, "/templates");
    await page.getByRole("button", { name: /^Copy: Weekend special/ }).click();
    await expect(page.getByRole("button", { name: /^Copied: Weekend special/ })).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("{first name}");
  });

  test("the demo form posts to the API and shows a receipt", async ({ page }) => {
    await gotoHydrated(page, "/demo");
    await page.getByLabel("Your name").fill("Playwright Tester");
    await page.getByLabel("Mobile number").fill("98765 43210");
    await page.getByLabel("Business name").fill("E2E Chai House");
    // The radios are sr-only behind their chip labels, so click the chips.
    await page.getByText("Restaurant / café", { exact: true }).click();
    await page.getByText(/^Evening ·/).click();
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/public/demo-requests") && r.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Request the call" }).click(),
    ]);
    expect(response.status()).toBe(201);
    await expect(page.getByRole("status")).toContainText("We will call you");
    await expect(page.getByText(/^Reference: /)).toBeVisible();
  });

  test("the features index jump board lands on the row", async ({ page }) => {
    await gotoHydrated(page, "/features");
    await page
      .getByRole("navigation", { name: "Jump to a feature" })
      .getByRole("link", { name: /Reports/ })
      .click();
    await expect(page).toHaveURL(/#feature-reports$/);
    await expect(page.locator("#feature-reports")).toBeInViewport();
  });

  for (const path of [
    "/features",
    "/demo",
    "/blog",
    "/help",
    "/case-studies/sharma-sweets",
    "/templates",
  ]) {
    test(`${path} has no axe violations`, async ({ page }) => {
      await gotoHydrated(page, path);
      await settleReveals(page);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
