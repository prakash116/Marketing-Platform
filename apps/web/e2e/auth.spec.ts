import { expect, test, type Page, type TestInfo } from "@playwright/test";

import { gotoHydrated } from "./utils";

/*
 * Runs against the real API (OTP_PROVIDER=static, OTP_DISABLE_RATE_LIMITS=true in CI).
 * Static OTP only works for numbers in OTP_TEST_PHONES, and every browser project runs
 * in parallel against one database, so each project + test gets its own number:
 * 9900100 + project index (0-3) + slot (01-04). Keep ci.yml's OTP_TEST_PHONES in sync.
 */
const PROJECTS = ["desktop-light", "desktop-dark", "mobile-light", "mobile-dark"];
const CODE = "123456";

function phoneFor(info: TestInfo, slot: number): string {
  const project = Math.max(0, PROJECTS.indexOf(info.project.name));
  return `9900100${project}${String(slot).padStart(2, "0")}`;
}

const pretty = (phone: string) => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;

async function requestCode(page: Page, phone: string, button: string) {
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByRole("button", { name: button, exact: true }).click();
  await expect(page.getByRole("heading", { name: "Enter the 6-digit code" })).toBeVisible();
}

async function signUp(page: Page, phone: string, role: "I'm a Creator" | "I'm a Business") {
  await gotoHydrated(page, "/signup");
  await requestCode(page, phone, "Continue");
  await page.getByLabel("Digit 1").fill(CODE);
  await expect(page.getByRole("heading", { name: "How will you use Aurevia?" })).toBeVisible();
  await page.getByRole("radio", { name: new RegExp(role) }).click();
}

test.describe("login", () => {
  test("Get OTP stays disabled until the number is valid", async ({ page }) => {
    await gotoHydrated(page, "/login");
    const input = page.getByLabel("Mobile number");
    const getOtp = page.getByRole("button", { name: "Get OTP" });

    await expect(getOtp).toBeDisabled();
    await input.fill("98765");
    await input.blur();
    await expect(page.getByText("Enter a valid 10-digit number")).toBeVisible();
    await expect(getOtp).toBeDisabled();

    await input.fill("98765 43210");
    await expect(input).toHaveValue("98765 43210");
    await expect(getOtp).toBeEnabled();
  });

  test("returning user: wrong code is flagged, right code goes to their dashboard", async ({
    page,
    context,
  }, info) => {
    const phone = phoneFor(info, 1);
    await signUp(page, phone, "I'm a Business");
    await expect(
      page.getByRole("heading", { name: "Your business account is ready!" }),
    ).toBeVisible();
    await context.clearCookies();

    await gotoHydrated(page, "/login");
    await requestCode(page, phone, "Get OTP");
    await expect(page.getByText(pretty(phone))).toBeVisible();

    await page.getByLabel("Digit 1").fill("482913");
    await expect(page.getByLabel("Digit 1")).toHaveAttribute("data-status", "error");

    // Auto-submits at 6 digits.
    await page.getByLabel("Digit 1").fill(CODE);
    await expect(page.getByRole("heading", { name: "You're in!" })).toBeVisible();
    await page.waitForURL("**/business**");
  });

  test("Change number goes back with the number kept", async ({ page }, info) => {
    const phone = phoneFor(info, 2);
    await gotoHydrated(page, "/login");
    await requestCode(page, phone, "Get OTP");
    await page.getByRole("button", { name: "Change number" }).click();
    await expect(page.getByLabel("Mobile number")).toHaveValue(
      `${phone.slice(0, 5)} ${phone.slice(5)}`,
    );
  });
});

test.describe("sign-up", () => {
  test("new number → creator account → onboarding", async ({ page }, info) => {
    await signUp(page, phoneFor(info, 3), "I'm a Creator");
    await expect(
      page.getByRole("heading", { name: "Your creator account is ready!" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Start setup" })).toHaveAttribute(
      "href",
      "/creator/onboarding",
    );
  });

  test("new number → business account", async ({ page }, info) => {
    await signUp(page, phoneFor(info, 4), "I'm a Business");
    await expect(
      page.getByRole("heading", { name: "Your business account is ready!" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to dashboard" })).toBeVisible();
  });
});

test.describe("layout", () => {
  test("brand panel shows on desktop only", async ({ page, isMobile }) => {
    await gotoHydrated(page, "/login");
    const panel = page.getByText("Grow your business");
    if (isMobile) await expect(panel).toBeHidden();
    else await expect(panel).toBeVisible();
  });
});
