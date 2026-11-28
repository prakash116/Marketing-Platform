import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { StorageService } from "../src/infra/storage/storage.service";
import { bearer, login, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { fixtureImage, uploadImage, waitForMedia } from "./utils/media";

describe("Media uploads (e2e, MinIO)", () => {
  let app: NestExpressApplication;
  let token: string;

  beforeAll(async () => {
    app = await createTestApp();
    token = (await login(app, await testPhone(app))).accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it("presign → PUT → complete → worker makes a public WebP", async () => {
    const mediaId = await uploadImage(app, token, "SAMPLE", await fixtureImage(2400, 1600));
    const media = await waitForMedia(app, token, mediaId);
    expect(media).toMatchObject({
      status: "READY",
      purpose: "SAMPLE",
      width: 2400,
      height: 1600,
      url: expect.stringMatching(/\/creators\/.+\.webp$/),
      thumbUrl: expect.stringMatching(/_thumb\.webp$/),
    });

    // the processed image is public; the original upload is not
    const pub = await fetch(media.url!);
    expect(pub.status).toBe(200);
    expect(pub.headers.get("content-type")).toBe("image/webp");

    const row = await app
      .get(PrismaService)
      .mediaFile.findUniqueOrThrow({ where: { id: mediaId } });
    expect(row.key).toMatch(/^uploads\//);
    const original = await fetch(app.get(StorageService).getPublicUrl(row.key));
    expect(original.status).toBe(403);
  });

  it("verification screenshots stay private (no public URL)", async () => {
    const mediaId = await uploadImage(app, token, "VERIFICATION");
    const media = await waitForMedia(app, token, mediaId);
    expect(media).toMatchObject({ status: "READY", url: null, thumbUrl: null });
    const row = await app
      .get(PrismaService)
      .mediaFile.findUniqueOrThrow({ where: { id: mediaId } });
    const variants = row.variants as { main: { key: string } };
    expect(variants.main.key).toMatch(/^private\//);
    const direct = await fetch(app.get(StorageService).getPublicUrl(variants.main.key));
    expect(direct.status).toBe(403);
  });

  it("rejects wrong types/sizes and completing before the upload", async () => {
    const api = () => request(app.getHttpServer()).post("/api/v1/media/presign").set(bearer(token));
    await api().send({ purpose: "AVATAR", contentType: "image/gif", sizeBytes: 10 }).expect(422);
    const tooBig = await api()
      .send({ purpose: "VERIFICATION", contentType: "image/png", sizeBytes: 4 * 1024 * 1024 })
      .expect(422);
    expect(tooBig.body.error.details[0].path).toBe("sizeBytes");

    const presign = await api()
      .send({ purpose: "AVATAR", contentType: "image/png", sizeBytes: 1000 })
      .expect(200);
    const res = await request(app.getHttpServer())
      .post(`/api/v1/media/${presign.body.data.mediaId}/complete`)
      .set(bearer(token))
      .expect(409);
    expect(res.body.error.code).toBe("MEDIA_NOT_UPLOADED");
  });

  it("a non-image upload ends as FAILED", async () => {
    const mediaId = await uploadImage(app, token, "AVATAR", Buffer.from("definitely not a png"));
    const media = await waitForMedia(app, token, mediaId);
    expect(media.status).toBe("FAILED");
  });

  it("media of other users is not visible", async () => {
    const mediaId = await uploadImage(app, token, "AVATAR");
    const other = (await login(app, await testPhone(app))).accessToken;
    await request(app.getHttpServer())
      .get(`/api/v1/media/${mediaId}`)
      .set(bearer(other))
      .expect(404);
  });
});
