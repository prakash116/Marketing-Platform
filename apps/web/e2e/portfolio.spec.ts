import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page, type TestInfo } from "@playwright/test";

import { gotoHydrated } from "./utils";

/*
 * Creator portfolio, end to end against the real API:
 *   - a creator builds the portfolio in the editor and the public page follows
 *   - a logged-out viewer's Hire goes to login with a return path
 *   - a business invites the creator from a rate-card row
 *   - the mobile sticky bar shows on phones
 *
 * Profile setup (city, username, platform, rates) runs through the API directly: those
 * flows have their own suites, and this one stays focused on the portfolio. Phones use
 * the per-project pool from ci.yml (slots 05–06); see e2e/auth.spec.ts.
 */

const PROJECTS = ["desktop-light", "desktop-dark", "mobile-light", "mobile-dark"];
const CODE = "123456";
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const NONCE = `${Date.now() % 100_000}`;

const projectIndex = (info: TestInfo) => Math.max(0, PROJECTS.indexOf(info.project.name));
const phoneFor = (info: TestInfo, slot: number) =>
  `+919900100${projectIndex(info)}${String(slot).padStart(2, "0")}`;
const usernameFor = (info: TestInfo) => `pf${projectIndex(info)}.${NONCE}`;

interface Session {
  token: string;
}

async function apiLogin(
  request: APIRequestContext,
  phone: string,
  role: "CREATOR" | "BUSINESS",
): Promise<Session> {
  await request.post(`${API}/api/v1/auth/otp/send`, { data: { phone } });
  const verify = await request.post(`${API}/api/v1/auth/otp/verify`, {
    data: { phone, code: CODE },
  });
  expect(verify.ok()).toBe(true);
  const body = (await verify.json()) as {
    data: { accessToken: string; user: { roles: string[] } };
  };
  let token = body.data.accessToken;
  if (!body.data.user.roles.includes(role)) {
    const added = await request.post(`${API}/api/v1/auth/roles`, {
      headers: { authorization: `Bearer ${token}` },
      data: { role },
    });
    expect(added.ok()).toBe(true);
    token = ((await added.json()) as { data: { accessToken: string } }).data.accessToken;
  }
  return { token };
}

async function call(
  request: APIRequestContext,
  session: Session,
  method: "get" | "post" | "put" | "patch" | "delete",
  path: string,
  data?: unknown,
): Promise<unknown> {
  const response = await request[method](`${API}/api/v1${path}`, {
    headers: { authorization: `Bearer ${session.token}` },
    ...(data === undefined ? {} : { data }),
  });
  expect(response.ok(), `${method.toUpperCase()} ${path} -> ${response.status()}`).toBe(true);
  return ((await response.json()) as { data: unknown }).data;
}

/** A tiny real PNG, enough for the media pipeline to process. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function uploadAvatar(request: APIRequestContext, session: Session): Promise<string> {
  const presign = (await call(request, session, "post", "/media/presign", {
    purpose: "AVATAR",
    contentType: "image/png",
    sizeBytes: PNG.length,
  })) as { mediaId: string; uploadUrl: string; headers: Record<string, string> };
  const put = await request.put(presign.uploadUrl, { headers: presign.headers, data: PNG });
  expect(put.ok()).toBe(true);
  await call(request, session, "post", `/media/${presign.mediaId}/complete`, {});
  return presign.mediaId;
}

/** Reruns leave data behind locally; start each run from empty portfolio lists. */
async function resetPortfolioLists(request: APIRequestContext, session: Session): Promise<void> {
  for (const path of [
    "/creators/me/work-items",
    "/creators/me/experience",
    "/creators/me/training",
  ]) {
    const rows = (await call(request, session, "get", path)) as { id: string }[];
    for (const row of rows) await call(request, session, "delete", `${path}/${row.id}`);
  }
}

/** Enough profile for ACTIVE status, so the public page exists. Idempotent per run. */
async function setUpCreator(request: APIRequestContext, info: TestInfo): Promise<string> {
  const session = await apiLogin(request, phoneFor(info, 5), "CREATOR");
  const lookups = (await call(request, session, "get", "/lookups")) as {
    cities: { id: string }[];
  };
  const me = (await call(request, session, "get", "/creators/me")) as {
    username: string | null;
    platforms: unknown[];
    avatar: unknown;
  };
  const username = me.username ?? usernameFor(info);
  await call(request, session, "patch", "/creators/me", {
    displayName: "Pia Portfolio",
    bio: "Portfolio e2e creator.",
    cityId: lookups.cities[0]?.id,
    languages: ["hi", "en"],
  });
  if (!me.username) await call(request, session, "put", "/creators/me/username", { username });
  if (!me.avatar) {
    const avatarMediaId = await uploadAvatar(request, session);
    await call(request, session, "patch", "/creators/me", { avatarMediaId });
  }
  if (me.platforms.length === 0) {
    await call(request, session, "post", "/creators/me/platforms", {
      platform: "INSTAGRAM",
      handle: `pf_${projectIndex(info)}_${NONCE}`,
      url: "https://instagram.com/aurevia",
      followers: 12_400,
      isPrimary: true,
    });
  }
  await resetPortfolioLists(request, session);
  await call(request, session, "put", "/creators/me/rates", {
    rates: [
      { deliverable: "INSTA_REEL", pricePaise: 4_000_000, note: "60 s, 1 revision" },
      { deliverable: "YT_SHORT", pricePaise: 1_500_000 },
    ],
  });
  return username;
}

async function setUpBusinessWithJob(request: APIRequestContext, info: TestInfo): Promise<void> {
  const session = await apiLogin(request, phoneFor(info, 6), "BUSINESS");
  // call() already unwraps the envelope, so this is the plain array of jobs.
  const existing = (await call(request, session, "get", "/business/jobs?limit=50")) as unknown[];
  if (existing.length > 0) return;
  const inAWeek = new Date(Date.now() + 7 * 86_400_000).toISOString();
  const inAMonth = new Date(Date.now() + 30 * 86_400_000).toISOString();
  await call(request, session, "post", "/business/jobs", {
    title: "Portfolio e2e reel",
    description: "One reel for the portfolio e2e flow.",
    deliverables: ["INSTA_REEL"],
    budgetMinPaise: 1_000_000,
    budgetMaxPaise: 5_000_000,
    applyBy: inAWeek,
    deliverBy: inAMonth,
  });
}

async function loginViaUi(page: Page, phone: string): Promise<void> {
  await gotoHydrated(page, "/login");
  await page.getByLabel("Mobile number").fill(phone.replace("+91", ""));
  await page.getByRole("button", { name: "Get OTP" }).click();
  await page.getByLabel("Digit 1").click();
  await page.keyboard.type(CODE);
  await page.waitForURL(/\/(creator|business)/, { timeout: 30_000 });
}

test.describe.configure({ mode: "serial" });

let username = "";

test.beforeAll(async ({ request }, info) => {
  username = await setUpCreator(request, info);
});

test("the editor changes the public page: headline, work, experience, training, visibility", async ({
  page,
  request,
}, info) => {
  // One long journey through every panel; phones need more than the default budget.
  test.setTimeout(120_000);
  await loginViaUi(page, phoneFor(info, 5));
  await gotoHydrated(page, "/creator/portfolio");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Sections" })).toBeVisible();

  // Hero & About: headline.
  await page.getByRole("button", { name: "About", exact: true }).click();
  await page.getByLabel("Headline").fill(`Portfolio e2e · ${NONCE}`);
  await page.getByRole("button", { name: "Save section" }).click();
  await expect(page.getByText(/Saved ·/)).toBeVisible();

  // Work: one campaign item.
  await page.getByRole("button", { name: "Work", exact: true }).click();
  await page.getByRole("button", { name: "Add campaign" }).click();
  await page.getByLabel("Title").fill("Launch week");
  await page.getByLabel("Brand / client (optional)").fill("Acme Chai");
  await page.getByRole("button", { name: "Add to portfolio" }).click();
  await expect(page.getByText("Launch week")).toBeVisible();

  // Experience.
  await page.getByRole("button", { name: "Experience", exact: true }).click();
  await page.getByRole("button", { name: "Add experience" }).click();
  await page.getByLabel("Role / what you did").fill("Campaign face");
  await page.getByLabel("Brand / organisation").fill("Acme Chai");
  await page.getByLabel("Start").fill("2025-01-01");
  await page.getByLabel("I still do this (Present)").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Campaign face · Acme Chai")).toBeVisible();

  // Training, then hide it again, so visibility is exercised with real data.
  await page.getByRole("button", { name: "Training", exact: true }).click();
  await page.getByRole("button", { name: "Add training" }).click();
  await page.getByLabel("Course / certificate").fill("Reels bootcamp");
  await page.getByLabel("Institute").fill("Meta Creators");
  await page.getByLabel("Year").fill("2024");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Meta Creators · 2024")).toBeVisible();
  await page.getByRole("switch", { name: "Show Training on the public page" }).click();
  await expect(page.getByText(/Saved ·/)).toBeVisible();

  // Public page reflects all of it.
  await page.goto(`/c/${username}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Pia Portfolio");
  await expect(page.getByText(`Portfolio e2e · ${NONCE}`)).toBeVisible();
  await expect(page.locator("#section-work")).toBeVisible();
  await expect(page.getByText("Launch week")).toBeVisible();
  await expect(page.locator("#section-experience")).toContainText("Campaign face");
  await expect(page.locator("#section-training")).toHaveCount(0);
  await expect(page.locator("#section-rates")).toContainText("₹40,000");

  // Restore training for later runs — through the API, so no third page reload races the
  // refresh-cookie rotation.
  const session = await apiLogin(request, phoneFor(info, 5), "CREATOR");
  await call(request, session, "put", "/creators/me/portfolio", {
    sections: [{ key: "training", visible: true }],
  });
});

test("a logged-out viewer's Hire goes to login with a return path", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await gotoHydrated(page, `/c/${username}`);
  await page.getByRole("link", { name: "Hire me" }).first().click();
  await page.waitForURL(`**/login?next=%2Fc%2F${username}`);

  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === "critical");
  expect(serious.map((v) => v.id)).toEqual([]);
  await context.close();
});

test("a business invites the creator from a rate-card row", async ({ browser, request }, info) => {
  // Login + two hydrated loads; parallel projects make the default budget too tight.
  test.setTimeout(90_000);
  await setUpBusinessWithJob(request, info);
  const context = await browser.newContext();
  const page = await context.newPage();
  await loginViaUi(page, phoneFor(info, 6));
  await gotoHydrated(page, `/c/${username}`);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Hire for Instagram Reel" }).click();
  await expect(page.getByText("Hire Pia Portfolio")).toBeVisible();
  // The dialog opens on "Invite to a job"; pick the job inside the "Which job?" group.
  await page.getByRole("group", { name: "Which job?" }).getByRole("radio").first().check();
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText("Invite sent")).toBeVisible();
  await context.close();
});

test("phones get the sticky action bar", async ({ browser }, info) => {
  test.skip(!info.project.name.startsWith("mobile"), "phone layout only");
  const context = await browser.newContext();
  const page = await context.newPage();
  await gotoHydrated(page, `/c/${username}`);
  const bar = page.locator("div.fixed.inset-x-0.bottom-0");
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link", { name: "Hire me" })).toBeVisible();
  await context.close();
});
