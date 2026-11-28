import { AppException } from "../exceptions/app.exception";
import { assertOwned, assertOwnedCount, ownedWhere } from "./ownership";

describe("ownedWhere", () => {
  it("puts the owner in the query so another user's row can never match", () => {
    expect(ownedWhere("ckplatform1", { ownerField: "creatorId", ownerId: "ckcreator1" })).toEqual({
      id: "ckplatform1",
      creatorId: "ckcreator1",
    });
  });

  it("supports any owner column", () => {
    expect(ownedWhere("ckm1", { ownerField: "userId", ownerId: "ckuser1" })).toEqual({
      id: "ckm1",
      userId: "ckuser1",
    });
  });
});

describe("assertOwned", () => {
  it("returns the row when the scoped query found one", () => {
    const row = { id: "ckp1", creatorId: "ckc1" };
    expect(assertOwned(row, "Platform")).toBe(row);
  });

  it.each([null, undefined])("throws 404 for %s", (row) => {
    expect(() => assertOwned(row, "Platform")).toThrow(AppException);
    try {
      assertOwned(row, "Platform");
    } catch (err) {
      const exception = err as AppException;
      expect(exception.getStatus()).toBe(404);
      // 404, not 403: a 403 would confirm the id exists.
      expect(exception.getStatus()).not.toBe(403);
      expect(exception.message).toBe("Platform not found");
    }
  });

  it("treats a falsy-but-present row as found", () => {
    expect(assertOwned(0, "Count")).toBe(0);
    expect(assertOwned(false, "Flag")).toBe(false);
    expect(assertOwned("", "Name")).toBe("");
  });
});

describe("assertOwnedCount", () => {
  it("passes when a scoped write touched at least one row", () => {
    expect(() => assertOwnedCount({ count: 1 }, "Sample")).not.toThrow();
    expect(() => assertOwnedCount({ count: 3 }, "Sample")).not.toThrow();
  });

  it("throws 404 when a scoped write matched nothing", () => {
    expect(() => assertOwnedCount({ count: 0 }, "Sample")).toThrow("Sample not found");
  });
});
