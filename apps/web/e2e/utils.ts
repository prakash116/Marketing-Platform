import type { Page } from "@playwright/test";

/**
 * Navigate and wait until React has hydrated the header. Before that the server
 * HTML is visible but has no event handlers, so early hovers/clicks are lost.
 * React tags hydrated DOM nodes with `__reactFiber$<id>` keys.
 */
export async function gotoHydrated(page: Page, url: string) {
  const response = await page.goto(url);
  await page.waitForFunction(() => {
    const header = document.querySelector("header");
    return !!header && Object.keys(header).some((key) => key.startsWith("__reactFiber$"));
  });
  return response;
}

/**
 * Serve the page without its client bundle, so nothing hydrates. React's tiny
 * inline streaming script still runs (it swaps the loading skeleton for the
 * streamed content; with scripting fully off a route that has a loading file
 * would show the skeleton forever), but no component code ever loads. Use it to
 * prove that native markup such as <details> works before hydration.
 */
export async function withoutHydration(page: Page) {
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
}
