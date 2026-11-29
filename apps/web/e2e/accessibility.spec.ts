import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Accessibility gate for the pages a visitor actually lands on.
 *
 * Only `serious` and `critical` violations fail: those are the ones that stop
 * someone using the page (no accessible name, unreachable control, contrast far
 * below AA). `minor` and `moderate` are reported in the attachment so they can
 * be worked through without blocking every PR.
 */
const PAGES = [
  { name: "home", path: "/" },
  { name: "login", path: "/login" },
  { name: "signup", path: "/signup" },
  { name: "design-system", path: "/design-system" },
] as const;

for (const { name, path } of PAGES) {
  test(`${name} has no serious or critical accessibility violations`, async ({
    page,
  }, testInfo) => {
    await page.goto(path);
    // Wait for the client to settle: axe should see the hydrated DOM, not the
    // server HTML, or it misses anything rendered on the client.
    await page.waitForLoadState("networkidle");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    await testInfo.attach(`axe-${name}.json`, {
      body: JSON.stringify(results.violations, null, 2),
      contentType: "application/json",
    });

    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );

    // The message lists rule ids and the offending selectors, so a failure is
    // actionable from the CI log alone.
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
}
