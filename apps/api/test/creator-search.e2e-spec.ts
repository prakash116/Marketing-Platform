import { randomUUID } from "node:crypto";

import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

/** GET /creators/search: filters, sorts, cursor, card shape, cache and performance. */
describe("Creator search (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let creatorToken: string;
  let cityA: { id: string };
  let cityB: { id: string };
  let foodCategory: { id: string };
  let anyType: { id: string };

  const api = () => request(app.getHttpServer());
  const search = (qs: string) => api().get(`/api/v1/creators/search?${qs}`).set(bearer(token));

  async function makeCreator(opts: {
    name: string;
    headline?: string;
    cityId?: string;
    categoryId?: string;
    typeId?: string;
    platform?: "INSTAGRAM" | "YOUTUBE";
    followers?: number;
    ratePaise?: number;
    languages?: string[];
    verified?: boolean;
    availability?: "OPEN" | "BUSY";
    status?: "ACTIVE" | "DRAFT";
    deleted?: boolean;
  }): Promise<string> {
    const user = await prisma.user.create({
      data: {
        phone: `+9177${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
        roles: ["CREATOR"],
        deletedAt: opts.deleted ? new Date() : null,
      },
    });
    const profile = await prisma.creatorProfile.create({
      data: {
        userId: user.id,
        username: `u${randomUUID().slice(0, 12).replaceAll("-", "")}`,
        displayName: opts.name,
        headline: opts.headline ?? null,
        cityId: opts.cityId ?? null,
        languages: opts.languages ?? [],
        status: opts.status ?? "ACTIVE",
        availability: opts.availability ?? "OPEN",
        totalFollowers: opts.followers ?? 0,
        verificationStatus: opts.verified ? "VERIFIED" : "NONE",
      },
    });
    if (opts.categoryId)
      await prisma.creatorProfileCategory.create({
        data: { creatorId: profile.id, categoryId: opts.categoryId },
      });
    if (opts.typeId)
      await prisma.creatorProfileType.create({
        data: { creatorId: profile.id, creatorTypeId: opts.typeId },
      });
    if (opts.platform)
      await prisma.creatorPlatform.create({
        data: {
          creatorId: profile.id,
          platform: opts.platform,
          handle: profile.username ?? "h",
          url: `https://example.com/${profile.username}`,
          followers: opts.followers ?? 0,
          isPrimary: true,
        },
      });
    if (opts.ratePaise)
      await prisma.creatorRate.create({
        data: { creatorId: profile.id, deliverable: "INSTA_REEL", pricePaise: opts.ratePaise },
      });
    return profile.id;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    token = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;

    const cities = await prisma.city.findMany({ take: 2, orderBy: { sortOrder: "asc" } });
    const [a, b] = cities;
    if (!a || !b) throw new Error("seed left fewer than 2 cities");
    cityA = a;
    cityB = b;
    foodCategory = await prisma.category.findFirstOrThrow({ orderBy: { sortOrder: "asc" } });
    anyType = await prisma.creatorType.findFirstOrThrow();

    await makeCreator({
      name: "Priya Food Tales",
      headline: "Food reels that make you hungry",
      cityId: cityA.id,
      categoryId: foodCategory.id,
      typeId: anyType.id,
      platform: "INSTAGRAM",
      followers: 100_000,
      ratePaise: 5_000_00,
      languages: ["hi", "en"],
      verified: true,
    });
    await makeCreator({
      name: "Rahul Tech Lab",
      headline: "Gadget breakdowns",
      cityId: cityB.id,
      platform: "YOUTUBE",
      followers: 10_000,
      ratePaise: 20_000_00,
      languages: ["en"],
      availability: "BUSY",
    });
    await makeCreator({ name: "Draft Dana", status: "DRAFT", followers: 999_999 });
    await makeCreator({ name: "Deleted Dev", deleted: true, followers: 999_999 });
  });

  afterAll(async () => {
    await app.close();
  });

  it("is business-only", async () => {
    await api().get("/api/v1/creators/search").set(bearer(creatorToken)).expect(403);
    await search("").expect(200);
  });

  it("never returns draft or deleted creators and sorts by followers by default", async () => {
    const res = await search("limit=50").expect(200);
    const names = res.body.data.map((c: { displayName: string }) => c.displayName);
    expect(names).not.toContain("Draft Dana");
    expect(names).not.toContain("Deleted Dev");
    const followers = res.body.data.map((c: { totalFollowers: number }) => c.totalFollowers);
    expect(followers).toEqual([...followers].sort((a, b) => b - a));
  });

  it("full-text q matches name/headline and ranks it first", async () => {
    const res = await search("q=hungry%20food").expect(200);
    expect(res.body.data[0].displayName).toBe("Priya Food Tales");
  });

  it("returns complete card data", async () => {
    const res = await search("q=Priya").expect(200);
    const card = res.body.data[0];
    expect(card).toMatchObject({
      displayName: "Priya Food Tales",
      headline: "Food reels that make you hungry",
      totalFollowers: 100_000,
      primaryPlatform: "INSTAGRAM",
      startingPricePaise: 5_000_00,
      isVerified: true,
      availability: "OPEN",
    });
    expect(card.city).toMatchObject({ name: expect.any(String), state: expect.any(String) });
    expect(card.niches.length).toBeGreaterThan(0);
    expect(card.rating).toBeNull();
  });

  it.each([
    ["platform=YOUTUBE", "Rahul Tech Lab"],
    ["followersMin=50000", "Priya Food Tales"],
    ["priceMaxPaise=1000000", "Priya Food Tales"],
    ["languages=hi", "Priya Food Tales"],
    ["verifiedOnly=true", "Priya Food Tales"],
    ["availability=BUSY", "Rahul Tech Lab"],
  ])("filter %s narrows to %s", async (qs, expected) => {
    const res = await search(`${qs}&limit=50`).expect(200);
    const names = res.body.data.map((c: { displayName: string }) => c.displayName);
    expect(names).toContain(expected);
    expect(names).not.toContain(
      expected === "Priya Food Tales" ? "Rahul Tech Lab" : "Priya Food Tales",
    );
  });

  it("filters by city and category", async () => {
    const byCity = await search(`cityId=${cityA.id}&limit=50`).expect(200);
    expect(
      byCity.body.data.some((c: { displayName: string }) => c.displayName === "Priya Food Tales"),
    ).toBe(true);
    const byCategory = await search(`categoryId=${foodCategory.id}&limit=50`).expect(200);
    expect(
      byCategory.body.data.some(
        (c: { displayName: string }) => c.displayName === "Priya Food Tales",
      ),
    ).toBe(true);
  });

  it("sorts by price both ways", async () => {
    const low = await search("sort=price_low&limit=50").expect(200);
    const prices = low.body.data
      .map((c: { startingPricePaise: number | null }) => c.startingPricePaise)
      .filter((p: number | null): p is number => p !== null);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const high = await search("sort=price_high&limit=1").expect(200);
    expect(high.body.data[0].startingPricePaise).toBe(prices.at(-1));
  });

  it("walks pages with the cursor", async () => {
    const first = await search("limit=1&sort=followers").expect(200);
    expect(first.body.meta).toMatchObject({ limit: 1, hasMore: true });
    // total counts every match, not just this page
    const all = await search("limit=50&sort=followers").expect(200);
    expect(first.body.meta.total).toBe(all.body.meta.total);
    expect(all.body.meta.total).toBeGreaterThanOrEqual(all.body.data.length);
    if (!all.body.meta.hasMore) expect(all.body.meta.total).toBe(all.body.data.length);
    const second = await search(
      `limit=1&sort=followers&cursor=${first.body.meta.nextCursor}`,
    ).expect(200);
    expect(second.body.data[0].id).not.toBe(first.body.data[0].id);
  });

  it("rejects an over-limit page size", async () => {
    await search("limit=51").expect(422);
  });

  it("caches a query for 2 minutes", async () => {
    const qs = "q=cachetest&limit=5";
    const before = await search(qs).expect(200);
    await makeCreator({ name: "Cachetest Newcomer", followers: 5 });
    const after = await search(qs).expect(200);
    expect(after.body.data.length).toBe(before.body.data.length);
    // A different query misses the cache and sees the new creator.
    const fresh = await search("q=cachetest&limit=6").expect(200);
    expect(
      fresh.body.data.some((c: { displayName: string }) => c.displayName === "Cachetest Newcomer"),
    ).toBe(true);
  });

  it("stays under 200 ms with 5k creators", async () => {
    const cities = [cityA.id, cityB.id];
    const users = Array.from({ length: 5000 }, (_, i) => ({
      id: `perfuser${String(i).padStart(6, "0")}`,
      phone: `+9176${String(i).padStart(8, "0")}`,
      roles: ["CREATOR" as const],
    }));
    await prisma.user.createMany({ data: users });
    await prisma.creatorProfile.createMany({
      data: users.map((u, i) => ({
        id: `perfcp${String(i).padStart(6, "0")}`,
        userId: u.id,
        username: `perf${i}`,
        displayName: `Perf Creator ${i} ${i % 3 === 0 ? "travel" : "fashion"}`,
        headline: `Creator number ${i}`,
        status: "ACTIVE" as const,
        totalFollowers: (i * 37) % 1_000_000,
        languages: i % 2 ? ["hi"] : ["en"],
        cityId: cities[i % 2],
      })),
    });
    await prisma.creatorRate.createMany({
      data: Array.from({ length: 5000 }, (_, i) => ({
        creatorId: `perfcp${String(i).padStart(6, "0")}`,
        deliverable: "INSTA_REEL" as const,
        pricePaise: ((i * 91) % 50_000) * 100 + 100,
      })),
    });

    // Warm (connection + plan), then measure a cold-cache query each time (distinct q).
    await search("q=travel&limit=50&sort=followers").expect(200);
    const started = performance.now();
    await search("q=travel&followersMin=1000&priceMaxPaise=2000000&sort=price_low&limit=50").expect(
      200,
    );
    const elapsed = performance.now() - started;
    expect(elapsed).toBeLessThan(200);
  }, 120_000);
});
