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
 *
 * Only scripts are blocked: Next serves the stylesheets from the same
 * `/_next/static/chunks/` folder, and an unstyled page never settles (images
 * at natural size keep shifting the layout), so clicks time out.
 */
export async function withoutHydration(page: Page) {
  await page.route(/\/_next\/static\/chunks\/.*\.js(\?|$)/, (route) => route.abort());
}

/**
 * Reveal fades elements in as they scroll into view; axe sampling a colour
 * mid-fade reports a false contrast failure. Force every reveal to its final
 * state before measuring.
 */
export async function settleReveals(page: Page) {
  await page.addStyleTag({
    content:
      "[data-reveal]{transition:none!important;opacity:1!important;transform:none!important}",
  });
  await page.waitForTimeout(100);
}
