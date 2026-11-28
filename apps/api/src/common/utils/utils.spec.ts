import { newId, randomId } from "./ids";
import { slugify, uniqueSlug } from "./slug";
import { TimeoutError, withTimeout } from "./with-timeout";

describe("slugify", () => {
  it.each([
    ["Food & Restaurants", "food-and-restaurants"],
    ["Traveller/Tourist", "traveller-tourist"],
    ["  Actor/Actress  ", "actor-actress"],
    ["Café Délice", "cafe-delice"],
    ["UGC Creator", "ugc-creator"],
  ])("%s → %s", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("adds a random suffix for unique slugs", () => {
    expect(uniqueSlug("My Brief")).toMatch(/^my-brief-[a-z0-9]{6}$/);
  });
});

describe("ids", () => {
  it("creates random, letter-first ids", () => {
    expect(randomId(10)).toMatch(/^[a-z0-9]{10}$/);
    const a = newId();
    expect(a).toMatch(/^c[a-z0-9]{20,}$/);
    expect(newId()).not.toBe(a);
  });
});

describe("withTimeout", () => {
  it("resolves fast promises and rejects slow ones", async () => {
    await expect(withTimeout(Promise.resolve(1), 50)).resolves.toBe(1);
    await expect(withTimeout(new Promise(() => undefined), 10)).rejects.toBeInstanceOf(
      TimeoutError,
    );
  });
});
