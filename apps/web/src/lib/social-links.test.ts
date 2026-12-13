import { describe, expect, it } from "vitest";

import { socialHref, socialLabel, websiteLabel } from "./social-links";

describe("social links", () => {
  it("builds profile URLs from handles", () => {
    expect(socialHref("instagram", "@spiceroute")).toBe("https://instagram.com/spiceroute");
    expect(socialHref("youtube", "spiceroute")).toBe("https://youtube.com/@spiceroute");
    expect(socialHref("linkedin", "spice-route")).toBe("https://linkedin.com/company/spice-route");
    expect(socialHref("x", " spice_route ")).toBe("https://x.com/spice_route");
  });

  it("keeps full links and adds a missing scheme", () => {
    expect(socialHref("facebook", "https://facebook.com/spice")).toBe("https://facebook.com/spice");
    expect(socialHref("instagram", "instagram.com/spice")).toBe("https://instagram.com/spice");
  });

  it("rejects anything that is not a web link or a plain handle", () => {
    expect(socialHref("instagram", "javascript:alert(1)")).toBeNull();
    expect(socialHref("instagram", "spice route kitchen")).toBeNull();
    expect(socialHref("x", "")).toBeNull();
    expect(socialHref("x", null)).toBeNull();
  });

  it("labels handles and links compactly", () => {
    expect(socialLabel("spiceroute")).toBe("@spiceroute");
    expect(socialLabel("@spiceroute")).toBe("@spiceroute");
    expect(socialLabel("https://www.facebook.com/spice/")).toBe("facebook.com/spice");
    expect(websiteLabel("https://www.spice.in/")).toBe("spice.in");
    expect(websiteLabel("https://spice.in/menu/")).toBe("spice.in/menu");
  });
});
