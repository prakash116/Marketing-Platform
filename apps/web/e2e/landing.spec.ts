import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { gotoHydrated } from "./utils";

/*
 * The landing page (`/`): behaviour that only a real browser can prove, plus reference
 * screenshots at the two design widths in both colour schemes (opt-in with SCREENSHOTS=1,
 * written to e2e/__screenshots__/landing/).
 */

const dir = "e2e/__screenshots__/landing";

/** Scroll through the page so every `[data-reveal]` has played, then back to the top. */
async function revealAll(page: Page) {
  // Sections stream in; let the document settle before measuring its height.
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.5);
    let y = 0;
    while (y < document.documentElement.scrollHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 150));
      y += step;
    }
    // Let the observer report the last positions before jumping back.
    await new Promise((resolve) => setTimeout(resolve, 400));
    window.scrollTo(0, 0);
  });
  // Everything the observer can see must have played. Cards further along a horizontal
  // snap row (anything starting past the midpoint of its scroller) stay unrevealed until
  // the row is swiped, so they are exempt.
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("[data-reveal]:not([data-in])")).every((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0) return true;
      const visible = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
      if (visible / rect.width < 0.15) return true;
      let scroller = el.parentElement;
      while (scroller && scroller.scrollWidth <= scroller.clientWidth) {
        scroller = scroller.parentElement;
      }
      if (!scroller || scroller === document.documentElement) return false;
      const box = scroller.getBoundingClientRect();
      return rect.left >= box.left + box.width / 2;
    }),
  );
  await page.waitForTimeout(500);
}

test.describe("landing", () => {
  test("serves an indexable page with structured data and the OG image", async ({ request }) => {
    const html = await (await request.get("/")).text();
    expect(html).toContain('<meta name="robots" content="index, follow"');
    expect(html).toContain("/og/home.png");
    expect(html).toContain('"@type":"WebSite"');
    expect(html).toContain("/creators?q={search_term_string}");
    expect(html).toContain('"@type":"FAQPage"');

    const og = await request.get("/og/home.png");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toContain("image/png");
  });

  test("does not scroll on load and the hero is visible before hydration", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("hero search and chips lead to the creator directory", async ({ page }) => {
    await gotoHydrated(page, "/");
    const search = page.getByRole("search");
    await search.getByRole("searchbox").fill("food");
    await search.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/creators\?.*q=food/);

    await gotoHydrated(page, "/");
    await page
      .getByRole("navigation", { name: "Popular searches" })
      .getByRole("link", { name: "Verified" })
      .click();
    await expect(page).toHaveURL(/\/creators\?verifiedOnly=true/);
  });

  test("workflow step bar works with the keyboard", async ({ page }) => {
    await gotoHydrated(page, "/");
    const tabs = page.getByRole("tablist", { name: "Workflow steps" });
    await tabs.scrollIntoViewIfNeeded();
    const first = tabs.getByRole("tab").first();
    await first.focus();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowRight");
    await expect(tabs.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab").nth(1)).toBeFocused();
    await expect(page.getByRole("tabpanel")).toContainText("Post a job or send a direct offer");
    await page.keyboard.press("End");
    await expect(page.getByRole("tabpanel")).toContainText("Get the content, then leave a review");
  });

  test("the sticky Start free bar appears on phones after the hero", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await gotoHydrated(page, "/");
    const bar = page.getByRole("region", { name: "Quick actions", includeHidden: true });
    await expect(bar).toHaveAttribute("aria-hidden", "true");
    // Scroll so the workflow heading sits at the top: the sentinel after the hero is then above
    // the viewport. (scrollIntoViewIfNeeded only scrolls the minimum, which on a tall phone
    // viewport can leave the sentinel visible.)
    await page
      .getByRole("heading", { name: "From first search to paid work in five steps" })
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await expect(bar).not.toHaveAttribute("aria-hidden", "true");
    await expect(bar.getByRole("link", { name: "Start free" })).toBeInViewport();
  });

  test("has no serious or critical accessibility violations after every reveal", async ({
    page,
  }) => {
    await gotoHydrated(page, "/");
    await revealAll(page);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(
      blocking,
      blocking
        .map(
          (violation) =>
            `${violation.id} (${violation.impact}): ${violation.help}\n    ${violation.nodes
              .map((node) => node.target.join(" "))
              .join("\n    ")}`,
        )
        .join("\n"),
    ).toEqual([]);
  });

  test("reference screenshots", async ({ page, isMobile, colorScheme }) => {
    test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to capture");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoHydrated(page, "/");
    await revealAll(page);
    const name = `${isMobile ? "mobile" : "desktop"}-${colorScheme ?? "light"}`;
    await page.screenshot({ path: `${dir}/landing-${name}.png`, fullPage: true });
    await page.screenshot({
      path: `${dir}/hero-${name}.png`,
      clip: { x: 0, y: 0, width: isMobile ? 390 : 1440, height: isMobile ? 844 : 900 },
    });
  });
});
