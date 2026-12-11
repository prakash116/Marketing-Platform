import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

/** /businesses/me/shortlists: CRUD, item add/remove/note, limits, ownership. */
describe("Shortlists (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let otherToken: string;
  let creatorId: string;
  let listId: string;

  const api = () => request(app.getHttpServer());
  const base = "/api/v1/businesses/me/shortlists";

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    token = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    otherToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    void creatorToken;

    const user = await prisma.user.create({ data: { phone: "+917611111111", roles: ["CREATOR"] } });
    creatorId = (
      await prisma.creatorProfile.create({
        data: {
          userId: user.id,
          username: "shortlistme",
          displayName: "Shortlist Me",
          status: "ACTIVE",
        },
      })
    ).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it("creates, lists, renames", async () => {
    const created = await api()
      .post(base)
      .set(bearer(token))
      .send({ name: "Diwali drive" })
      .expect(201);
    listId = created.body.data.id;
    expect(created.body.data).toMatchObject({ name: "Diwali drive", creatorCount: 0 });

    await api().post(base).set(bearer(token)).send({ name: "Diwali drive" }).expect(409);

    await api()
      .patch(`${base}/${listId}`)
      .set(bearer(token))
      .send({ name: "Diwali 2026" })
      .expect(200);
    const list = await api().get(base).set(bearer(token)).expect(200);
    expect(list.body.data.map((l: { name: string }) => l.name)).toContain("Diwali 2026");
  });

  it("adds a creator with a note and shows the card in the detail", async () => {
    await api()
      .post(`${base}/${listId}/items`)
      .set(bearer(token))
      .send({ creatorId, note: "Great reels" })
      .expect(201);
    const detail = await api().get(`${base}/${listId}`).set(bearer(token)).expect(200);
    expect(detail.body.data.creatorCount).toBe(1);
    expect(detail.body.data.items[0]).toMatchObject({
      note: "Great reels",
      creator: { id: creatorId, displayName: "Shortlist Me" },
    });
  });

  it("says which lists hold a creator when asked with ?creatorId=", async () => {
    const other = await api()
      .post(base)
      .set(bearer(token))
      .send({ name: "Membership probe" })
      .expect(201);
    const res = await api().get(`${base}?creatorId=${creatorId}`).set(bearer(token)).expect(200);
    const byId = new Map(
      res.body.data.map((l: { id: string; hasCreator: boolean }) => [l.id, l.hasCreator]),
    );
    expect(byId.get(listId)).toBe(true);
    expect(byId.get(other.body.data.id)).toBe(false);

    const plain = await api().get(base).set(bearer(token)).expect(200);
    expect(plain.body.data[0]).not.toHaveProperty("hasCreator");
    await api().get(`${base}?creatorId=not-a-cuid`).set(bearer(token)).expect(422);
    await api().delete(`${base}/${other.body.data.id}`).set(bearer(token)).expect(204);
  });

  it("re-adding updates the note instead of duplicating", async () => {
    await api()
      .post(`${base}/${listId}/items`)
      .set(bearer(token))
      .send({ creatorId, note: "Updated note" })
      .expect(201);
    const detail = await api().get(`${base}/${listId}`).set(bearer(token)).expect(200);
    expect(detail.body.data.items).toHaveLength(1);
    expect(detail.body.data.items[0].note).toBe("Updated note");
  });

  it("edits the note and removes the creator", async () => {
    await api()
      .patch(`${base}/${listId}/items/${creatorId}`)
      .set(bearer(token))
      .send({ note: null })
      .expect(200);
    await api().delete(`${base}/${listId}/items/${creatorId}`).set(bearer(token)).expect(204);
    const detail = await api().get(`${base}/${listId}`).set(bearer(token)).expect(200);
    expect(detail.body.data.items).toHaveLength(0);
  });

  it("rejects an unknown or inactive creator", async () => {
    await api()
      .post(`${base}/${listId}/items`)
      .set(bearer(token))
      .send({ creatorId: "cknotacreator0000000000000" })
      .expect(404);
  });

  it("another business cannot see or touch the list", async () => {
    await api().get(`${base}/${listId}`).set(bearer(otherToken)).expect(404);
    await api().delete(`${base}/${listId}`).set(bearer(otherToken)).expect(404);
  });

  it("enforces the 20-list limit", async () => {
    for (let i = 0; i < 19; i += 1) {
      await api()
        .post(base)
        .set(bearer(token))
        .send({ name: `Bulk ${i}` })
        .expect(201);
    }
    const res = await api()
      .post(base)
      .set(bearer(token))
      .send({ name: "One too many" })
      .expect(409);
    expect(res.body.error.code).toBe("LIMIT_REACHED");
  });

  it("deleting a list removes its items too", async () => {
    await api().post(`${base}/${listId}/items`).set(bearer(token)).send({ creatorId }).expect(201);
    await api().delete(`${base}/${listId}`).set(bearer(token)).expect(204);
    expect(await prisma.shortlistItem.count({ where: { shortlistId: listId } })).toBe(0);
  });
});
