import { PRIVATE_FIELDS, PrivateFieldLeakError, toPublic } from "./public-fields";

describe("toPublic", () => {
  it("strips every private field from a flat object", () => {
    const creator = {
      id: "ckx1",
      username: "amit",
      displayName: "Amit",
      phone: "+919876543210",
      email: "amit@example.com",
      panEncrypted: "deadbeef",
      upiId: "amit@upi",
      dateOfBirth: "1998-04-02",
    };

    expect(toPublic(creator)).toEqual({
      id: "ckx1",
      username: "amit",
      displayName: "Amit",
    });
  });

  it("strips them at any depth, including through arrays", () => {
    const payload = {
      success: true,
      data: {
        username: "amit",
        samples: [
          { id: "s1", url: "https://cdn/x.webp", upiId: "leak@upi" },
          { id: "s2", url: "https://cdn/y.webp", owner: { name: "Amit", phone: "+9199" } },
        ],
      },
    };

    const result = toPublic(payload);
    const serialised = JSON.stringify(result);
    for (const field of PRIVATE_FIELDS) {
      expect(serialised).not.toContain(field);
    }
    expect(serialised).not.toContain("leak@upi");
    expect(serialised).not.toContain("+9199");
    // Public data survives.
    expect(serialised).toContain("https://cdn/x.webp");
    expect(serialised).toContain("amit");
  });

  it("throws in strict mode so a new leak fails the test suite", () => {
    expect(() => toPublic({ username: "a", phone: "+9199" }, { onPrivate: "throw" })).toThrow(
      PrivateFieldLeakError,
    );
    try {
      toPublic({ data: { profile: { upiId: "x" } } }, { onPrivate: "throw" });
    } catch (err) {
      expect(err).toBeInstanceOf(PrivateFieldLeakError);
      expect((err as PrivateFieldLeakError).field).toBe("upiId");
      expect((err as PrivateFieldLeakError).path).toBe("$.data.profile");
    }
  });

  it("leaves non-plain values alone instead of turning them into {}", () => {
    const date = new Date("2026-01-01T00:00:00.000Z");
    const result = toPublic({ createdAt: date, count: 3, ratio: 1.5, flag: false, nothing: null });
    expect(result.createdAt).toBe(date);
    expect(result).toEqual({ createdAt: date, count: 3, ratio: 1.5, flag: false, nothing: null });
  });

  it("does not mutate its input", () => {
    const input = { username: "a", phone: "+9199" };
    toPublic(input);
    expect(input.phone).toBe("+9199");
  });

  it("handles an empty object and an empty array", () => {
    expect(toPublic({})).toEqual({});
    expect(toPublic([])).toEqual([]);
  });
});
