import { type MediaPurpose } from "@aurevia/shared";
import sharp from "sharp";

// The API runs on a 2 GB box: one libvips thread per image, no in-memory cache.
sharp.concurrency(1);
sharp.cache(false);

export type VariantName = "main" | "thumb";

interface VariantSpec {
  name: VariantName;
  width: number;
  height: number;
  fit: "cover" | "inside";
}

/** What the media worker produces for each upload purpose (all WebP, EXIF stripped). */
export const VARIANTS: Record<MediaPurpose, VariantSpec[]> = {
  AVATAR: [{ name: "main", width: 400, height: 400, fit: "cover" }],
  COVER: [{ name: "main", width: 1600, height: 600, fit: "cover" }],
  SAMPLE: [
    { name: "main", width: 1200, height: 1200, fit: "inside" },
    { name: "thumb", width: 400, height: 400, fit: "inside" },
  ],
  VERIFICATION: [{ name: "main", width: 1600, height: 1600, fit: "inside" }],
  LOGO: [{ name: "main", width: 256, height: 256, fit: "cover" }],
  CERTIFICATE: [
    { name: "main", width: 1600, height: 1600, fit: "inside" },
    { name: "thumb", width: 400, height: 400, fit: "inside" },
  ],
};

export interface ProcessedImage {
  original: { width: number; height: number; format: string };
  variants: { name: VariantName; buffer: Buffer; width: number; height: number }[];
}

export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidImageError";
  }
}

const MAX_INPUT_PIXELS = 50_000_000; // ~ 7000×7000; protects memory from decompression bombs

/**
 * Decode, auto-orient (EXIF rotation), resize and re-encode as WebP. sharp drops all metadata
 * (EXIF/GPS/ICC comments) unless asked to keep it, so outputs carry no location data.
 */
export async function processImage(input: Buffer, purpose: MediaPurpose): Promise<ProcessedImage> {
  let meta: sharp.Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw new InvalidImageError("File is not a readable image");
  }
  if (!meta.width || !meta.height || !["jpeg", "png", "webp"].includes(meta.format ?? "")) {
    throw new InvalidImageError(`Unsupported image format: ${meta.format ?? "unknown"}`);
  }
  // EXIF orientations 5–8 rotate by 90°, so width/height swap after auto-orient.
  const swap = (meta.orientation ?? 1) >= 5;
  const original = {
    width: swap ? meta.height : meta.width,
    height: swap ? meta.width : meta.height,
    format: meta.format,
  };

  const variants = [];
  for (const spec of VARIANTS[purpose]) {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({
        width: spec.width,
        height: spec.height,
        fit: spec.fit,
        position: "attention",
        withoutEnlargement: spec.fit === "inside",
      })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    variants.push({ name: spec.name, buffer: data, width: info.width, height: info.height });
  }
  return { original, variants };
}
