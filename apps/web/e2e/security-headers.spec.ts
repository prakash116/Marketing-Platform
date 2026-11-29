import { expect, test } from "@playwright/test";

/**
 * The CSP and the other security headers are easy to break without noticing:
 * a nonce that stops being applied still renders fine in development (where
 * 'unsafe-eval' is allowed) and only fails in production. These assertions run
 * against the production server Playwright starts.
 */
test.describe("security headers", () => {
  test("the response carries a nonce-based CSP and the hardening headers", async ({ request }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();

    const csp = headers["content-security-policy"];
    expect(
      csp,
      "no Content-Security-Policy header: is src/proxy.ts matching this path?",
    ).toBeTruthy();

    // A per-request nonce, not a static policy.
    expect(csp).toMatch(/script-src [^;]*'nonce-[A-Za-z0-9+/=]+'/);
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    // 'unsafe-inline' in script-src would defeat the whole policy.
    expect(csp).not.toMatch(/script-src [^;]*'unsafe-inline'/);

    expect(headers["strict-transport-security"]).toContain("max-age=31536000");
    expect(headers["strict-transport-security"]).toContain("includeSubDomains");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["permissions-policy"]).toContain("microphone=()");
    expect(headers["permissions-policy"]).toContain("geolocation=()");
    // Next.js would otherwise advertise itself.
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("the nonce is fresh on every request", async ({ request }) => {
    const nonceOf = async () => {
      const csp = (await request.get("/")).headers()["content-security-policy"] ?? "";
      return /'nonce-([A-Za-z0-9+/=]+)'/.exec(csp)?.[1];
    };
    const [first, second] = [await nonceOf(), await nonceOf()];
    expect(first).toBeTruthy();
    expect(first).not.toBe(second);
  });

  test("every script tag carries the nonce from the header", async ({ request }) => {
    const response = await request.get("/");
    const nonce = /'nonce-([A-Za-z0-9+/=]+)'/.exec(
      response.headers()["content-security-policy"] ?? "",
    )?.[1];
    expect(nonce).toBeTruthy();

    const html = await response.text();
    const scripts = html.match(/<script[^>]*>/g) ?? [];
    expect(scripts.length).toBeGreaterThan(0);

    // With 'strict-dynamic' the browser ignores 'self', so a script without the
    // nonce is a script that will not run.
    const unnonced = scripts.filter((tag) => !tag.includes(`nonce="${nonce}"`));
    expect(
      unnonced,
      `these script tags would be blocked by the CSP:\n${unnonced.join("\n")}`,
    ).toEqual([]);
  });

  test("a cross-site POST to /api/auth/refresh is rejected", async ({ request }) => {
    const response = await request.post("/api/auth/refresh", {
      headers: { "sec-fetch-site": "cross-site", origin: "https://evil.test" },
      data: {},
      failOnStatusCode: false,
    });
    expect(response.status()).toBe(403);
    // The reason is logged server-side, never returned.
    expect(await response.text()).not.toContain("Sec-Fetch-Site");
  });
});
