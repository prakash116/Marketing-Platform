import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { uploadImage, waitForMedia } from "./utils/media";

/**
 * Portfolio editor endpoints under /creators/me/**: each section's CRUD + reorder, ownership
 * (another creator gets 404, a business gets 403), and the public cache being dropped.
 */
describe("Portfolio (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let otherToken: string;
  let businessToken: string;

  const api = () => request(app.getHttpServer());
  const base = "/api/v1/creators/me";

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    token = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    otherToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe("settings & score", () => {
    it("has defaults for a fresh creator", async () => {
      const res = await api().get(`${base}/portfolio`).set(bearer(token)).expect(200);
      expect(res.body.data).toMatchObject({
        showClientNames: true,
        showFollowerCounts: true,
        themeAccent: "primary",
      });
      expect(res.body.data.sections.map((s: { key: string }) => s.key)).toEqual([
        "about",
        "social",
        "work",
        "experience",
        "training",
        "rates",
        "reviews",
        "connections",
      ]);
    });

    it("saves order, hides reviews, keeps rates visible and rejects a raw colour", async () => {
      const res = await api()
        .put(`${base}/portfolio`)
        .set(bearer(token))
        .send({
          sections: [
            { key: "work", visible: true },
            { key: "reviews", visible: false },
            { key: "rates", visible: false },
          ],
          themeAccent: "accent",
          showFollowerCounts: false,
        })
        .expect(200);
      const keys = res.body.data.sections.map((s: { key: string }) => s.key);
      expect(keys.slice(0, 3)).toEqual(["work", "reviews", "rates"]);
      expect(keys).toHaveLength(8);
      expect(res.body.data.sections.find((s: { key: string }) => s.key === "rates").visible).toBe(
        true,
      );
      expect(res.body.data.sections.find((s: { key: string }) => s.key === "reviews").visible).toBe(
        false,
      );
      expect(res.body.data).toMatchObject({ themeAccent: "accent", showFollowerCounts: false });

      await api()
        .put(`${base}/portfolio`)
        .set(bearer(token))
        .send({ themeAccent: "#ff0000" })
        .expect(422);
      await api().get(`${base}/portfolio`).set(bearer(businessToken)).expect(403);
    });

    it("scores an empty portfolio at 0 with every section missing", async () => {
      const res = await api().get(`${base}/portfolio/score`).set(bearer(token)).expect(200);
      expect(res.body.data.percent).toBe(0);
      expect(res.body.data.missing[0]).toEqual({ key: "hero", weight: 20 });
    });
  });

  describe("experience", () => {
    const current = {
      title: "Campaign face",
      organisation: "Chai Point",
      type: "BRAND_COLLAB",
      startDate: "2024-03-01",
      isCurrent: true,
      location: "Delhi",
      description: "Monthly reels for the summer menu.",
    };
    let firstId: string;
    let secondId: string;

    it("starts empty and rejects an invalid entry", async () => {
      const res = await api().get(`${base}/experience`).set(bearer(token)).expect(200);
      expect(res.body.data).toEqual([]);
      await api()
        .post(`${base}/experience`)
        .set(bearer(token))
        .send({ ...current, isCurrent: false })
        .expect(422);
    });

    it("adds entries with a logo and returns them in order", async () => {
      const logoId = await uploadImage(app, token, "LOGO");
      await waitForMedia(app, token, logoId);
      const first = await api()
        .post(`${base}/experience`)
        .set(bearer(token))
        .send({ ...current, logoMediaId: logoId })
        .expect(201);
      expect(first.body.data).toHaveLength(1);
      firstId = first.body.data[0].id;
      expect(first.body.data[0]).toMatchObject({
        ...current,
        endDate: null,
        order: 0,
      });
      expect(first.body.data[0].logoUrl).toMatch(/\.webp$/);

      const second = await api()
        .post(`${base}/experience`)
        .set(bearer(token))
        .send({
          title: "Host",
          organisation: "Jaipur Food Fest",
          type: "EVENT",
          startDate: "2023-11-10",
          endDate: "2023-11-12",
        })
        .expect(201);
      expect(second.body.data.map((e: { order: number }) => e.order)).toEqual([0, 1]);
      secondId = second.body.data[1].id;
    });

    it("reorders, requiring every id exactly once", async () => {
      await api()
        .put(`${base}/experience/order`)
        .set(bearer(token))
        .send({ ids: [secondId] })
        .expect(422);
      const res = await api()
        .put(`${base}/experience/order`)
        .set(bearer(token))
        .send({ ids: [secondId, firstId] })
        .expect(200);
      expect(res.body.data.map((e: { id: string }) => e.id)).toEqual([secondId, firstId]);
    });

    it("updates in place and scopes everything to the owner", async () => {
      const res = await api()
        .put(`${base}/experience/${firstId}`)
        .set(bearer(token))
        .send({ ...current, isCurrent: false, endDate: "2025-01-31", logoMediaId: null })
        .expect(200);
      const updated = res.body.data.find((e: { id: string }) => e.id === firstId);
      expect(updated).toMatchObject({ isCurrent: false, endDate: "2025-01-31", logoUrl: null });

      await api()
        .put(`${base}/experience/${firstId}`)
        .set(bearer(otherToken))
        .send(current)
        .expect(404);
      await api().delete(`${base}/experience/${firstId}`).set(bearer(otherToken)).expect(404);
      await api().get(`${base}/experience`).set(bearer(businessToken)).expect(403);
      const mine = await api().get(`${base}/experience`).set(bearer(otherToken)).expect(200);
      expect(mine.body.data).toEqual([]);
    });

    it("deletes and keeps the order dense", async () => {
      const res = await api()
        .delete(`${base}/experience/${secondId}`)
        .set(bearer(token))
        .expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toMatchObject({ id: firstId, order: 0 });
    });
  });

  describe("training", () => {
    const course = { name: "Content strategy", institute: "IIM Indore", year: 2023 };
    let firstId: string;
    let secondId: string;

    it("starts empty and rejects a future year", async () => {
      const res = await api().get(`${base}/training`).set(bearer(token)).expect(200);
      expect(res.body.data).toEqual([]);
      await api()
        .post(`${base}/training`)
        .set(bearer(token))
        .send({ ...course, year: new Date().getFullYear() + 1 })
        .expect(422);
    });

    it("adds entries with a certificate image and a credential link", async () => {
      const certId = await uploadImage(app, token, "CERTIFICATE");
      await waitForMedia(app, token, certId);
      const first = await api()
        .post(`${base}/training`)
        .set(bearer(token))
        .send({ ...course, certificateMediaId: certId })
        .expect(201);
      firstId = first.body.data[0].id;
      expect(first.body.data[0]).toMatchObject({ ...course, credentialUrl: null, order: 0 });
      expect(first.body.data[0].certificateUrl).toMatch(/\.webp$/);
      expect(first.body.data[0].certificateThumbUrl).toMatch(/_thumb\.webp$/);

      const second = await api()
        .post(`${base}/training`)
        .set(bearer(token))
        .send({
          name: "Google Ads certification",
          institute: "Google",
          year: 2024,
          credentialUrl: "https://skillshop.credential.net/abc",
        })
        .expect(201);
      secondId = second.body.data[1].id;
      expect(second.body.data[1].credentialUrl).toBe("https://skillshop.credential.net/abc");
    });

    it("reorders, updates, scopes to the owner and deletes", async () => {
      const reordered = await api()
        .put(`${base}/training/order`)
        .set(bearer(token))
        .send({ ids: [secondId, firstId] })
        .expect(200);
      expect(reordered.body.data.map((t: { id: string }) => t.id)).toEqual([secondId, firstId]);

      const updated = await api()
        .put(`${base}/training/${firstId}`)
        .set(bearer(token))
        .send({ ...course, year: 2022, certificateMediaId: null })
        .expect(200);
      expect(updated.body.data.find((t: { id: string }) => t.id === firstId)).toMatchObject({
        year: 2022,
        certificateUrl: null,
      });

      await api()
        .put(`${base}/training/${firstId}`)
        .set(bearer(otherToken))
        .send(course)
        .expect(404);
      await api().get(`${base}/training`).set(bearer(businessToken)).expect(403);

      const res = await api().delete(`${base}/training/${secondId}`).set(bearer(token)).expect(200);
      expect(res.body.data).toEqual([expect.objectContaining({ id: firstId, order: 0 })]);
    });
  });

  describe("work items", () => {
    let imageId: string;
    let reelId: string;
    let campaignId: string;

    it("starts empty; IMAGE needs an owned SAMPLE upload, links need a platform URL", async () => {
      const res = await api().get(`${base}/work-items`).set(bearer(token)).expect(200);
      expect(res.body.data).toEqual([]);
      await api()
        .post(`${base}/work-items`)
        .set(bearer(token))
        .send({ kind: "IMAGE", mediaId: "not-mine", title: "x" })
        .expect(422);
      await api()
        .post(`${base}/work-items`)
        .set(bearer(token))
        .send({ kind: "REEL_LINK", url: "https://example.com/reel", title: "x" })
        .expect(422);
    });

    it("adds an image, a reel with metrics and a campaign; detects the platform", async () => {
      const mediaId = await uploadImage(app, token, "SAMPLE");
      await waitForMedia(app, token, mediaId);
      const image = await api()
        .post(`${base}/work-items`)
        .set(bearer(token))
        .send({ kind: "IMAGE", mediaId, title: "Diwali shoot", category: "Food", isFeatured: true })
        .expect(201);
      imageId = image.body.data[0].id;
      expect(image.body.data[0]).toMatchObject({
        kind: "IMAGE",
        title: "Diwali shoot",
        category: "Food",
        isFeatured: true,
        order: 0,
      });
      expect(image.body.data[0].media.thumbUrl).toMatch(/_thumb.webp$/);

      const reel = await api()
        .post(`${base}/work-items`)
        .set(bearer(token))
        .send({
          kind: "REEL_LINK",
          url: "https://www.instagram.com/reel/abc123/",
          title: "Summer menu reel",
          brandName: "Chai Point",
          metrics: { views: 120000, likes: 4300 },
          publishedAt: "2025-06-01",
        })
        .expect(201);
      reelId = reel.body.data[1].id;
      expect(reel.body.data[1]).toMatchObject({
        kind: "REEL_LINK",
        platform: "INSTAGRAM",
        brandName: "Chai Point",
        metrics: { views: 120000, likes: 4300 },
        publishedAt: "2025-06-01",
        thumbnail: null,
      });

      const campaign = await api()
        .post(`${base}/work-items`)
        .set(bearer(token))
        .send({ kind: "CAMPAIGN", title: "Store launch", brandName: "FitFuel" })
        .expect(201);
      campaignId = campaign.body.data[2].id;
      expect(campaign.body.data).toHaveLength(3);
    });

    it("caps featured items at 3 and rejects linking someone else's contract", async () => {
      await api()
        .patch(`${base}/work-items/${reelId}`)
        .set(bearer(token))
        .send({ isFeatured: true })
        .expect(200);
      await api()
        .patch(`${base}/work-items/${campaignId}`)
        .set(bearer(token))
        .send({ isFeatured: true })
        .expect(200);
      const fourth = await api()
        .post(`${base}/work-items`)
        .set(bearer(token))
        .send({ kind: "CAMPAIGN", title: "One too many", isFeatured: true })
        .expect(422);
      expect(fourth.body.error.code).toBe("LIMIT_REACHED");
      await api()
        .patch(`${base}/work-items/${campaignId}`)
        .set(bearer(token))
        .send({ contractId: "nope" })
        .expect(422);
    });

    it("PATCH without isFeatured never un-features; reorders; lists nothing importable yet", async () => {
      const edited = await api()
        .patch(`${base}/work-items/${imageId}`)
        .set(bearer(token))
        .send({ title: "Diwali shoot (edit)" })
        .expect(200);
      expect(edited.body.data[0]).toMatchObject({ title: "Diwali shoot (edit)", isFeatured: true });

      const reordered = await api()
        .put(`${base}/work-items/order`)
        .set(bearer(token))
        .send({ ids: [campaignId, reelId, imageId] })
        .expect(200);
      expect(reordered.body.data.map((w: { id: string }) => w.id)).toEqual([
        campaignId,
        reelId,
        imageId,
      ]);

      const importable = await api()
        .get(`${base}/work-items/importable`)
        .set(bearer(token))
        .expect(200);
      expect(importable.body.data).toEqual([]);
    });

    it("scopes to the owner and deletes keeping the order dense", async () => {
      await api()
        .patch(`${base}/work-items/${imageId}`)
        .set(bearer(otherToken))
        .send({ title: "hijack" })
        .expect(404);
      await api().get(`${base}/work-items`).set(bearer(businessToken)).expect(403);

      const res = await api().delete(`${base}/work-items/${reelId}`).set(bearer(token)).expect(200);
      expect(res.body.data.map((w: { id: string; order: number }) => [w.id, w.order])).toEqual([
        [campaignId, 0],
        [imageId, 1],
      ]);
    });

    it("the score reflects what was added so far", async () => {
      const res = await api().get(`${base}/portfolio/score`).set(bearer(token)).expect(200);
      // experience 10 + training 5; work has only 2 items, hero/about/social/rates untouched.
      expect(res.body.data.percent).toBe(15);
      expect(res.body.data.missing.map((m: { key: string }) => m.key)).toEqual([
        "hero",
        "work",
        "about",
        "social",
        "rates",
      ]);
    });
  });
});
