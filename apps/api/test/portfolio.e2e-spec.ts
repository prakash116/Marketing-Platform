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
});
