import { buildPageMeta, paginateCursor, toPrismaCursor, toPrismaPage } from "./pagination";

describe("page pagination", () => {
  it("computes skip/take and meta", () => {
    expect(toPrismaPage({ page: 3, limit: 20 })).toEqual({ skip: 40, take: 20 });
    expect(buildPageMeta(45, { page: 3, limit: 20 })).toEqual({
      page: 3,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
    expect(buildPageMeta(0, { page: 1, limit: 20 }).totalPages).toBe(1);
  });
});

describe("cursor pagination", () => {
  it("over-fetches by one and skips the cursor row", () => {
    expect(toPrismaCursor({ limit: 2 })).toEqual({ take: 3 });
    expect(toPrismaCursor({ cursor: "c1", limit: 2 })).toEqual({
      take: 3,
      skip: 1,
      cursor: { id: "c1" },
    });
  });

  it("reports hasMore and nextCursor", () => {
    const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const page = paginateCursor(rows, { limit: 2 });
    expect(page.items.map((r) => r.id)).toEqual(["a", "b"]);
    expect(page.meta).toEqual({ limit: 2, hasMore: true, nextCursor: "b" });

    const last = paginateCursor([{ id: "c" }], { limit: 2 });
    expect(last.meta).toEqual({ limit: 2, hasMore: false, nextCursor: null });
  });
});
