import { expect, test } from "@playwright/test";

/*
 * Route smoke test: every internal link reachable from the home page, and from the pages it
 * links to, must answer with a 2xx and never render the not-found page. This is the test the
 * launch audit asked for after a "Page not found" was found behind the Features menu: a broken
 * link in the header, footer, feature or industry pages now fails CI instead of a visitor.
 *
 * Runs once (desktop-light): the status of a URL does not depend on the viewport or theme.
 */

const START = "/";
const MAX_PAGES = 120;
/** Not crawled: external hosts, fragments, mail/tel links, API routes and binary assets. */
const SKIP = /^(mailto:|tel:|https?:\/\/|#|\/api\/|\/_next\/|\/og\/|\/images\/)/;
const ASSET = /\.(png|jpe?g|webp|svg|ico|pdf|xml|txt|webmanifest)$/i;

function normalise(href: string): string | null {
  if (!href || SKIP.test(href)) return null;
  if (!href.startsWith("/")) return null;
  const path = href.split("#")[0]?.split("?")[0] ?? "";
  if (!path || ASSET.test(path)) return null;
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

function extractLinks(html: string): string[] {
  const links = new Set<string>();
  for (const match of html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
    const path = normalise(match[1] ?? "");
    if (path) links.add(path);
  }
  return [...links];
}

test.describe("route smoke", () => {
  test("every internal link within two clicks of the home page answers 2xx", async ({
    request,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-light", "Status codes do not vary by project.");
    test.setTimeout(180_000);

    const seen = new Set<string>([START]);
    const queue: { path: string; depth: number }[] = [{ path: START, depth: 0 }];
    const failures: string[] = [];
    let crawled = 0;

    while (queue.length && crawled < MAX_PAGES) {
      const next = queue.shift();
      if (!next) break;
      const response = await request.get(next.path, { maxRedirects: 5 });
      crawled += 1;
      const html = await response.text();
      if (!response.ok()) failures.push(`${next.path} -> ${response.status()}`);
      // The not-found page is rendered with a 200 by soft navigations in some setups, so
      // look for its heading as well as the status.
      else if (/<h1[^>]*>[^<]*(?:Page not found|This page does not exist)/i.test(html)) {
        failures.push(`${next.path} -> not-found page`);
      }
      if (next.depth >= 2) continue;
      for (const link of extractLinks(html)) {
        if (seen.has(link)) continue;
        seen.add(link);
        queue.push({ path: link, depth: next.depth + 1 });
      }
    }

    expect(crawled).toBeGreaterThan(20);
    expect(failures, failures.join("\n")).toEqual([]);
  });

  test("the five feature pages and the six industry pages are reachable from the home page", async ({
    request,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-light", "Status codes do not vary by project.");
    const home = await (await request.get(START)).text();
    const links = new Set(extractLinks(home));
    for (const path of [
      "/features/whatsapp",
      "/features/social",
      "/features/ads",
      "/features/seo",
      "/features/reports",
      "/industries/restaurants",
      "/industries/salons",
      "/industries/retail",
      "/industries/clinics",
      "/industries/gyms",
      "/industries/coaching",
      "/help",
      "/terms",
      "/privacy",
      "/refunds",
    ]) {
      expect(links, `home page links to ${path}`).toContain(path);
      expect((await request.get(path)).status(), path).toBe(200);
    }
  });
});
