import { type MediaPurpose, type MediaView, type PresignMediaResponse } from "@aurevia/shared";
import { type INestApplication } from "@nestjs/common";
import sharp from "sharp";
import request from "supertest";
import { bearer } from "./auth";

/** A small real PNG (so the worker can process it). */
export function fixtureImage(width = 900, height = 700): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 30, g: 120, b: 200 } } })
    .png()
    .toBuffer();
}

/** presign → PUT to S3/MinIO → complete. Returns the media id. */
export async function uploadImage(
  app: INestApplication,
  token: string,
  purpose: MediaPurpose,
  body?: Buffer,
): Promise<string> {
  const file = body ?? (await fixtureImage());
  const server = app.getHttpServer();
  const presign = await request(server)
    .post("/api/v1/media/presign")
    .set(bearer(token))
    .send({ purpose, contentType: "image/png", sizeBytes: file.length })
    .expect(200);
  const upload = (presign.body as { data: PresignMediaResponse }).data;

  const put = await fetch(upload.uploadUrl, {
    method: "PUT",
    headers: upload.headers,
    body: new Uint8Array(file),
  });
  if (!put.ok) throw new Error(`PUT failed: ${put.status} ${await put.text()}`);

  await request(server)
    .post(`/api/v1/media/${upload.mediaId}/complete`)
    .set(bearer(token))
    .expect(200);
  return upload.mediaId;
}

/** Poll GET /media/:id until the worker finishes. */
export async function waitForMedia(
  app: INestApplication,
  token: string,
  mediaId: string,
  timeoutMs = 15_000,
): Promise<MediaView> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/media/${mediaId}`)
      .set(bearer(token))
      .expect(200);
    const media = (res.body as { data: MediaView }).data;
    if (media.status === "READY" || media.status === "FAILED") return media;
    if (Date.now() > deadline) throw new Error(`media ${mediaId} still ${media.status}`);
    await new Promise((r) => setTimeout(r, 200));
  }
}
