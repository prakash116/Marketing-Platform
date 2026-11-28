import { checkUsername, sanitizeUsername, usernameCandidates } from "./username";

describe("username rules", () => {
  it("normalises to lowercase and validates", () => {
    expect(checkUsername("  Riya.Sharma ")).toEqual({ ok: true, username: "riya.sharma" });
    expect(checkUsername("ri..ya")).toMatchObject({ ok: false, reason: "INVALID" });
    expect(checkUsername("x")).toMatchObject({ ok: false, reason: "INVALID" });
  });

  it("blocks reserved words", () => {
    for (const word of ["admin", "api", "www", "help", "login", "signup", "aurevia"]) {
      expect(checkUsername(word)).toMatchObject({ ok: false, reason: "RESERVED" });
    }
  });

  it("sanitises free text into a valid base", () => {
    expect(sanitizeUsername("Riya Sharma!!")).toBe("riya.sharma");
    expect(sanitizeUsername("__Café__Délice__")).toBe("cafe.delice");
    expect(checkUsername(sanitizeUsername("@@")).ok).toBe(true);
  });

  it("suggests valid, unique, non-reserved candidates", () => {
    const list = usernameCandidates("admin");
    expect(list).not.toContain("admin");
    expect(new Set(list).size).toBe(list.length);
    for (const c of list) expect(checkUsername(c).ok).toBe(true);
    expect(usernameCandidates("riya.sharma")[0]).toBe("riya.sharma");
  });
});
