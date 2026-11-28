import { PrismaClient } from "@prisma/client";
import { CATEGORIES, CITIES, CREATOR_TYPES, SETTINGS, seed } from "../prisma/seed";

describe("Seed (e2e)", () => {
  const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("is idempotent: running twice yields the same row counts", async () => {
    const first = await seed(prisma);
    const second = await seed(prisma);
    expect(second).toEqual(first);
    expect(first).toEqual({
      settings: Object.keys(SETTINGS).length,
      creatorTypes: CREATOR_TYPES.length,
      categories: CATEGORIES.length,
      cities: CITIES.length,
    });
  });

  it("does not overwrite settings changed at runtime", async () => {
    await prisma.setting.update({ where: { key: "gst_percent" }, data: { value: 12 } });
    await seed(prisma);
    const gst = await prisma.setting.findUniqueOrThrow({ where: { key: "gst_percent" } });
    expect(gst.value).toBe(12);
  });

  it("seeds lookup rows with slugs", async () => {
    const city = await prisma.city.findUniqueOrThrow({ where: { slug: "gurugram" } });
    expect(city).toMatchObject({ name: "Gurugram", state: "Haryana" });
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: "food-and-restaurants" },
    });
    expect(category.name).toBe("Food & Restaurants");
  });
});
