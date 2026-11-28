import { describe, expect, it } from "vitest";

import { EXTERNAL_LINK_REL, externalLinkAttrs, safeExternalHref } from "./external-link";

describe("safeExternalHref", () => {
  it("allows http and https", () => {
    expect(safeExternalHref("https://example.com/a")).toBe("https://example.com/a");
    expect(safeExternalHref("http://example.com/")).toBe("http://example.com/");
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
  ])("rejects %s", (href) => {
    expect(safeExternalHref(href)).toBe(null);
  });

  it("allows a site-relative path but not a protocol-relative one", () => {
    expect(safeExternalHref("/pricing")).toBe("/pricing");
    expect(safeExternalHref("//evil.test")).toBe(null);
    expect(safeExternalHref("notaurl")).toBe(null);
  });
});

describe("externalLinkAttrs", () => {
  it("adds noopener, noreferrer and nofollow", () => {
    expect(externalLinkAttrs("https://example.com")).toEqual({
      href: "https://example.com/",
      rel: EXTERNAL_LINK_REL,
      target: "_blank",
    });
    expect(EXTERNAL_LINK_REL).toBe("noopener noreferrer nofollow");
  });

  it("returns null for an unsafe href so the caller cannot render it", () => {
    expect(externalLinkAttrs("javascript:alert(1)")).toBe(null);
  });
});
