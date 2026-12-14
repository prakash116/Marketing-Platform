import { slugifyBusinessName } from "./business";
import { maskContactDetails } from "./chat";
import { jobSlug } from "./jobs";
import { trimChar } from "./slug";

describe("trimChar", () => {
  it("trims only the given character from both ends", () => {
    expect(trimChar("--a-b--", "-")).toBe("a-b");
    expect(trimChar("----", "-")).toBe("");
    expect(trimChar("", "-")).toBe("");
    expect(trimChar("ab", "-")).toBe("ab");
  });

  it("stays linear on a long run of hyphens", () => {
    const start = Date.now();
    expect(trimChar("-".repeat(200_000), "-")).toBe("");
    expect(Date.now() - start).toBeLessThan(200);
  });
});

describe("slugs", () => {
  it("slugifyBusinessName collapses and trims punctuation", () => {
    expect(slugifyBusinessName("  --Spice  Route!! Kitchen--  ")).toBe("spice-route-kitchen");
    expect(slugifyBusinessName("Café Déjà Vu")).toBe("cafe-deja-vu");
  });

  it("jobSlug never ends in a hyphen after truncation", () => {
    const slug = jobSlug("cjob1", `${"a".repeat(59)} b`);
    expect(slug).toBe(`cjob1-${"a".repeat(59)}`);
    expect(jobSlug("cjob1", "!!!")).toBe("cjob1");
  });
});

describe("maskContactDetails after the linear-time regexes", () => {
  it("still masks emails and UPI ids", () => {
    expect(maskContactDetails("mail me at riya.s+work@example.com").masked).not.toContain(
      "example.com",
    );
    expect(maskContactDetails("pay to riya-s@okaxis please").masked).not.toContain("okaxis");
  });

  it("is quick on a long run of local-part characters with no @", () => {
    const start = Date.now();
    maskContactDetails("+".repeat(2000));
    expect(Date.now() - start).toBeLessThan(200);
  });
});
