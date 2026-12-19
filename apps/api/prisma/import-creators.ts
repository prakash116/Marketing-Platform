/**
 * LOCAL ONLY: import influencer (creator) profiles — with photos — from a JSON file you write.
 *
 *   pnpm --filter @aurevia/api db:import:creators                       # prisma/data/creators.json
 *   pnpm --filter @aurevia/api db:import:creators path/to/my-file.json
 *
 * Field reference: prisma/data/README.md. Every entry is checked with the same Zod schemas the
 * API uses, and every image goes through the same pipeline as a real upload (resized, WebP,
 * EXIF stripped, stored in MinIO), so imported creators look exactly like real ones.
 * Idempotent: re-running updates creators by `phone` and replaces their images and lists.
 * Refuses to run when NODE_ENV=production.
 */
/* eslint-disable no-console -- a CLI script: console output is its UI. */
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DeleteObjectsCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  createPlatformSchema,
  Gender,
  indianPhoneSchema,
  LANGUAGE_CODES,
  type MediaPurpose,
  payoutSchema,
  rateSchema,
  usernameSchema,
} from "@aurevia/shared";
import { PrismaClient } from "@prisma/client";
import { createScriptClient } from "./client";
import { Redis } from "ioredis";
import sharp from "sharp";
import { z } from "zod";
import { FieldEncryptionService } from "../src/infra/crypto/field-encryption.service";
import { CacheKeys } from "../src/common/cache-keys";
import { type ConfigService } from "../src/config/config.service";
import { processImage } from "../src/modules/media/image-pipeline";
import { originalKey, variantKey } from "../src/modules/media/media.keys";
import { computeCompletion, isPublishable } from "../src/modules/creators/completion";

if (existsSync(resolve(__dirname, "../.env"))) process.loadEnvFile(resolve(__dirname, "../.env"));

// ---------------------------------------------------------------------------------------------
// JSON shape (see prisma/data/README.md for every field explained)
// ---------------------------------------------------------------------------------------------

/** A local path (relative to the JSON file) or an http(s) URL. */
const imageRef = z.string().trim().min(1);

const sampleInput = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("IMAGE"),
    image: imageRef,
    title: z.string().trim().max(100).nullish(),
  }),
  z.object({ kind: z.literal("LINK"), url: z.url(), title: z.string().trim().max(100).nullish() }),
]);

const creatorInput = z.object({
  phone: indianPhoneSchema,
  username: usernameSchema,
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(500).nullish(),
  city: z.string().trim().nullish(),
  languages: z.array(z.enum(LANGUAGE_CODES)).max(10).default([]),
  gender: z.enum(Object.values(Gender) as [Gender, ...Gender[]]).nullish(),
  dateOfBirth: z.iso.date().nullish(),
  avatar: imageRef.nullish(),
  cover: imageRef.nullish(),
  creatorTypes: z.array(z.string().trim()).max(5).default([]),
  categories: z.array(z.string().trim()).max(5).default([]),
  platforms: z.array(createPlatformSchema).max(10).default([]),
  rates: z.array(rateSchema).max(20).default([]),
  samples: z.array(sampleInput).max(12).default([]),
  payout: payoutSchema.nullish(),
  verified: z.boolean().default(false),
});
type CreatorInput = z.infer<typeof creatorInput>;

const fileSchema = z.object({ creators: z.array(creatorInput).min(1) });

// ---------------------------------------------------------------------------------------------

const env = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`${name} is not set (expected in apps/api/.env)`);
  return value;
};

const s3 = new S3Client({
  region: env("S3_REGION", "us-east-1"),
  endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
  credentials: {
    accessKeyId: env("S3_ACCESS_KEY_ID"),
    secretAccessKey: env("S3_SECRET_ACCESS_KEY"),
  },
});
const bucket = env("S3_BUCKET_MEDIA");
const crypto = new FieldEncryptionService({
  get: () => env("FIELD_ENCRYPTION_KEY"),
} as unknown as ConfigService);

/** Matches a lookup row by its name or slug, case-insensitively. */
function findLookup<T extends { name: string; slug: string }>(
  rows: T[],
  value: string,
  what: string,
): T {
  const v = value.toLowerCase();
  const row = rows.find((r) => r.name.toLowerCase() === v || r.slug === v);
  if (!row)
    throw new Error(`unknown ${what} "${value}" — valid: ${rows.map((r) => r.name).join(", ")}`);
  return row;
}

/** Loads an image from a URL or a path relative to the JSON file. */
async function loadImage(ref: string, baseDir: string): Promise<Buffer> {
  if (/^https?:\/\//i.test(ref)) {
    const res = await fetch(ref, { signal: AbortSignal.timeout(20_000), redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  return readFileSync(resolve(baseDir, ref));
}

/** A coloured placeholder with initials — used when no image is given, or one fails to load. */
function placeholder(name: string, width: number, height: number, seed: number): Promise<Buffer> {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const hue = (seed * 47) % 360;
  const size = Math.round(Math.min(width, height) * 0.38);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue},70%,55%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},70%,40%)"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Arial, sans-serif"
      font-weight="700" font-size="${size}" fill="white">${initials}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** Processes + stores one image exactly like the media worker does, returning the MediaFile id. */
async function storeImage(
  prisma: PrismaClient,
  ownerId: string,
  purpose: MediaPurpose,
  input: Buffer,
): Promise<string> {
  const processed = await processImage(input, purpose);
  const mimeType = `image/${processed.original.format === "jpg" ? "jpeg" : processed.original.format}`;
  const media = await prisma.mediaFile.create({
    data: {
      ownerId,
      purpose,
      key: `import/pending/${randomUUID()}`,
      mimeType,
      sizeBytes: input.length,
      status: "PENDING",
    },
  });
  const ref = { id: media.id, ownerId, purpose, isPrivate: false };
  const variants: Record<string, { key: string; width: number; height: number }> = {};
  for (const v of processed.variants) {
    const key = variantKey(ref, v.name);
    await s3.send(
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

async function imageFor(
  prisma: PrismaClient,
  ownerId: string,
  purpose: MediaPurpose,
  ref: string | null | undefined,
  baseDir: string,
  fallback: { name: string; width: number; height: number; seed: number },
): Promise<string> {
  let input: Buffer | undefined;
  if (ref) {
    try {
      input = await loadImage(ref, baseDir);
    } catch (err) {
      console.warn(
        `    ! ${purpose.toLowerCase()} "${ref}" failed (${(err as Error).message}) — using a placeholder`,
      );
    }
  }
  input ??= await placeholder(fallback.name, fallback.width, fallback.height, fallback.seed);
  return storeImage(prisma, ownerId, purpose, input);
}

/** Removes this user's previously imported avatar/cover/sample images (rows + MinIO objects). */
async function clearImages(prisma: PrismaClient, userId: string, creatorId: string): Promise<void> {
  await prisma.creatorSample.deleteMany({ where: { creatorId } });
  await prisma.creatorProfile.update({
    where: { id: creatorId },
    data: { avatarMediaId: null, coverMediaId: null },
  });
  const old = await prisma.mediaFile.findMany({
    where: { ownerId: userId, purpose: { in: ["AVATAR", "COVER", "SAMPLE"] } },
  });
  const keys = old.flatMap((m) =>
    Object.values((m.variants ?? {}) as Record<string, { key: string }>).map((v) => v.key),
  );
  if (keys.length) {
    await s3.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: keys.map((Key) => ({ Key })) },
      }),
    );
  }
  await prisma.mediaFile.deleteMany({ where: { id: { in: old.map((m) => m.id) } } });
}

async function importOne(
  prisma: PrismaClient,
  c: CreatorInput,
  index: number,
  baseDir: string,
  lookups: {
    cities: { id: string; name: string; slug: string }[];
    types: { id: string; name: string; slug: string }[];
    categories: { id: string; name: string; slug: string }[];
  },
): Promise<string> {
  const cityId = c.city ? findLookup(lookups.cities, c.city, "city").id : null;
  const typeIds = c.creatorTypes.map((t) => findLookup(lookups.types, t, "creator type").id);
  const categoryIds = c.categories.map((t) => findLookup(lookups.categories, t, "category").id);

  const user = await prisma.user.upsert({
    where: { phone: c.phone },
    create: { phone: c.phone, name: c.displayName, roles: ["CREATOR"], activeRole: "CREATOR" },
    update: { name: c.displayName },
  });
  if (!user.roles.includes("CREATOR")) {
    await prisma.user.update({
      where: { id: user.id },
      data: { roles: { push: "CREATOR" }, activeRole: user.activeRole ?? "CREATOR" },
    });
  }

  const taken = await prisma.creatorProfile.findUnique({ where: { username: c.username } });
  if (taken && taken.userId !== user.id) {
    throw new Error(`username "${c.username}" already belongs to another creator`);
  }
  const profile = await prisma.creatorProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, username: c.username },
    update: { username: c.username },
  });

  await clearImages(prisma, user.id, profile.id);
  await prisma.$transaction([
    prisma.creatorPlatform.deleteMany({ where: { creatorId: profile.id } }),
    prisma.creatorRate.deleteMany({ where: { creatorId: profile.id } }),
    prisma.creatorProfileType.deleteMany({ where: { creatorId: profile.id } }),
    prisma.creatorProfileCategory.deleteMany({ where: { creatorId: profile.id } }),
  ]);

  const avatarMediaId = await imageFor(prisma, user.id, "AVATAR", c.avatar, baseDir, {
    name: c.displayName,
    width: 400,
    height: 400,
    seed: index,
  });
  const coverMediaId = await imageFor(prisma, user.id, "COVER", c.cover, baseDir, {
    name: c.displayName,
    width: 1600,
    height: 600,
    seed: index + 3,
  });

  // Exactly one primary platform: the first one flagged, else the first in the list.
  const primaryIndex = Math.max(
    0,
    c.platforms.findIndex((p) => p.isPrimary),
  );
  await prisma.creatorPlatform.createMany({
    data: c.platforms.map((p, i) => ({
      creatorId: profile.id,
      platform: p.platform,
      handle: p.handle,
      url: p.url,
      followers: p.followers,
      avgViews: p.avgViews ?? null,
      isPrimary: i === primaryIndex,
    })),
  });
  await prisma.creatorRate.createMany({
    data: c.rates.map((r, order) => ({
      creatorId: profile.id,
      deliverable: r.deliverable,
      customLabel: r.customLabel ?? null,
      pricePaise: r.pricePaise,
      note: r.note ?? null,
      order,
    })),
  });
  await prisma.creatorProfileType.createMany({
    data: typeIds.map((creatorTypeId) => ({ creatorId: profile.id, creatorTypeId })),
  });
  await prisma.creatorProfileCategory.createMany({
    data: categoryIds.map((categoryId) => ({ creatorId: profile.id, categoryId })),
  });

  for (const [order, s] of c.samples.entries()) {
    if (s.kind === "IMAGE") {
      const mediaId = await imageFor(prisma, user.id, "SAMPLE", s.image, baseDir, {
        name: s.title ?? c.displayName,
        width: 1080,
        height: 1350,
        seed: index + order + 7,
      });
      await prisma.creatorSample.create({
        data: { creatorId: profile.id, kind: "IMAGE", mediaId, title: s.title ?? null, order },
      });
    } else {
      await prisma.creatorSample.create({
        data: { creatorId: profile.id, kind: "LINK", url: s.url, title: s.title ?? null, order },
      });
    }
  }

  if (c.payout) {
    const payout = {
      upiId: c.payout.upiId,
      panEncrypted: crypto.encrypt(c.payout.pan),
      panLast4: c.payout.pan.slice(-4),
      legalName: c.payout.legalName,
      gstin: c.payout.gstin ?? null,
    };
    await prisma.creatorPayoutDetails.upsert({
      where: { creatorId: profile.id },
      create: { creatorId: profile.id, ...payout },
      update: payout,
    });
  } else {
    await prisma.creatorPayoutDetails.deleteMany({ where: { creatorId: profile.id } });
  }

  const completionInput = {
    displayName: c.displayName,
    username: c.username,
    cityId,
    bio: c.bio ?? null,
    avatarMediaId,
    platforms: c.platforms.length,
    types: typeIds.length,
    categories: categoryIds.length,
    rates: c.rates.length,
    samples: c.samples.length,
    hasPayout: Boolean(c.payout),
    verified: c.verified,
  };
  const { percent } = computeCompletion(completionInput);
  const status = isPublishable(completionInput) ? "ACTIVE" : "DRAFT";

  await prisma.creatorProfile.update({
    where: { id: profile.id },
    data: {
      displayName: c.displayName,
      bio: c.bio ?? null,
      cityId,
      languages: c.languages,
      gender: c.gender ?? null,
      dateOfBirth: c.dateOfBirth ? new Date(c.dateOfBirth) : null,
      avatarMediaId,
      coverMediaId,
      status,
      onboardingStep: 6,
      onboardingCompletedAt: new Date(),
      verificationStatus: c.verified ? "VERIFIED" : "NONE",
      completionPercent: percent,
      totalFollowers: c.platforms.reduce((sum, p) => sum + p.followers, 0),
    },
  });
  return `${status} ${percent}%`;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production")
    throw new Error("import-creators refuses to run in production");

  const file = resolve(process.argv[2] ?? resolve(__dirname, "data/creators.json"));
  if (!existsSync(file)) throw new Error(`File not found: ${file}`);
  const parsed = fileSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    console.error(`\n${file} has problems:\n`);
    for (const issue of parsed.error.issues) {
      console.error(`  creators.${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  const prisma = createScriptClient();
  const redis = new Redis(env("REDIS_URL"));
  let failed = 0;
  try {
    const [cities, types, categories] = await Promise.all([
      prisma.city.findMany(),
      prisma.creatorType.findMany(),
      prisma.category.findMany(),
    ]);
    console.log(`Importing ${parsed.data.creators.length} creator(s) from ${file}\n`);

    for (const [i, c] of parsed.data.creators.entries()) {
      try {
        const result = await importOne(prisma, c, i, dirname(file), { cities, types, categories });
        await redis.del(`cache:${CacheKeys.publicCreator(c.username)}`);
        console.log(`  ✓ ${c.displayName.padEnd(24)} @${c.username.padEnd(22)} ${result}`);
      } catch (err) {
        failed += 1;
        console.error(`  ✗ ${c.displayName} (@${c.username}): ${(err as Error).message}`);
      }
    }

    console.log(`\nDone. Public profiles: http://localhost:3000/c/<username>`);
    if (failed) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
    redis.disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
