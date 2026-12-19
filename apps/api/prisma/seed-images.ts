/**
 * Image helpers shared by the local seeds: generated SVG placeholders pushed through the same
 * pipeline as the media worker, so the stored variants and public URLs are real.
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { type MediaPurpose } from "@aurevia/shared";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { processImage } from "../src/modules/media/image-pipeline";
import { originalKey, variantKey } from "../src/modules/media/media.keys";

if (existsSync(resolve(__dirname, "../.env"))) process.loadEnvFile(resolve(__dirname, "../.env"));

const env = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`${name} is not set (expected in apps/api/.env)`);
  return value;
};

let client: S3Client | null = null;
function s3(): S3Client {
  client ??= new S3Client({
    region: env("S3_REGION", "us-east-1"),
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: env("S3_ACCESS_KEY_ID"),
      secretAccessKey: env("S3_SECRET_ACCESS_KEY"),
    },
  });
  return client;
}

/** Text inside an SVG is XML: a raw `&` in "Food & styling" breaks the parser. */
export const xml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
  );

/** A square portrait placeholder: initials on a two-tone gradient, 900×900. */
export function portraitSvg(name: string, seed: number): Promise<Buffer> {
  const hue = (seed * 47) % 360;
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue},60%,58%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},60%,36%)"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="450" cy="340" r="150" fill="rgba(255,255,255,0.22)"/>
    <ellipse cx="450" cy="760" rx="300" ry="190" fill="rgba(255,255,255,0.22)"/>
    <text x="450" y="395" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="150" fill="white">${xml(initials)}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/**
 * Processes `input` exactly like an upload and stores the WebP variants in the media bucket.
 * `tag` namespaces the temporary key so each seed can find and remove its own objects.
 */
export async function storeImage(
  prisma: PrismaClient,
  ownerId: string,
  purpose: MediaPurpose,
  input: Buffer,
  tag: string,
): Promise<string> {
  const bucket = env("S3_BUCKET_MEDIA");
  const processed = await processImage(input, purpose);
  const mimeType = `image/${processed.original.format === "jpg" ? "jpeg" : processed.original.format}`;
  const media = await prisma.mediaFile.create({
    data: {
      ownerId,
      purpose,
      key: `${tag}/pending/${randomUUID()}`,
      mimeType,
      sizeBytes: input.length,
      status: "PENDING",
    },
  });
  const ref = { id: media.id, ownerId, purpose, isPrivate: false };
  const variants: Record<string, { key: string; width: number; height: number }> = {};
  for (const v of processed.variants) {
    const key = variantKey(ref, v.name);
    await s3().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: v.buffer,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    variants[v.name] = { key, width: v.width, height: v.height };
  }
  await prisma.mediaFile.update({
    where: { id: media.id },
    data: {
      key: originalKey(ownerId, purpose, media.id, mimeType),
      width: processed.original.width,
      height: processed.original.height,
      status: "READY",
      variants,
    },
  });
  return media.id;
}
