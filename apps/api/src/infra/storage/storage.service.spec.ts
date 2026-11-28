import { type ConfigService } from "../../config/config.service";
import { AppException } from "../../common/exceptions/app.exception";
import { StorageService } from "./storage.service";

const env: Record<string, unknown> = {
  AWS_REGION: "ap-south-1",
  S3_BUCKET_MEDIA: "aurevia-media-dev",
  S3_ENDPOINT: "http://localhost:9000",
  S3_FORCE_PATH_STYLE: true,
  S3_ACCESS_KEY_ID: "minio",
  S3_SECRET_ACCESS_KEY: "minio12345",
  MEDIA_CDN_URL: "https://cdn.example.com/",
};
const config = { get: (key: string) => env[key] } as unknown as ConfigService;

describe("StorageService", () => {
  const storage = new StorageService(config);
  afterAll(() => storage.onApplicationShutdown());

  it("builds public CDN URLs", () => {
    expect(storage.getPublicUrl("media/u1/a b.jpg")).toBe(
      "https://cdn.example.com/media/u1/a%20b.jpg",
    );
  });

  it("builds keys with the right extension", () => {
    expect(storage.buildKey("u1", "image/webp")).toMatch(/^media\/u1\/c[a-z0-9]+\.webp$/);
  });

  it("presigns a PUT that signs content-type and content-length", async () => {
    const upload = await storage.createPresignedUpload({
      key: "media/u1/x.png",
      contentType: "image/png",
      sizeBytes: 1024,
    });
    expect(upload.method).toBe("PUT");
    expect(upload.url).toContain("http://localhost:9000/aurevia-media-dev/media/u1/x.png");
    const signed = new URL(upload.url).searchParams.get("X-Amz-SignedHeaders");
    expect(signed).toContain("content-length");
    expect(signed).toContain("content-type");
    expect(upload.headers).toEqual({ "Content-Type": "image/png", "Content-Length": "1024" });
  });

  it("rejects disallowed types and files over 5 MB", async () => {
    await expect(
      storage.createPresignedUpload({ key: "k", contentType: "image/gif", sizeBytes: 10 }),
    ).rejects.toBeInstanceOf(AppException);
    await expect(
      storage.createPresignedUpload({
        key: "k",
        contentType: "image/jpeg",
        sizeBytes: 5 * 1024 * 1024 + 1,
      }),
    ).rejects.toBeInstanceOf(AppException);
  });
});
