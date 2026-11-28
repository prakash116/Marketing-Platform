import { type MediaPurpose } from "@aurevia/shared";
import { type VariantName } from "./image-pipeline";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Bucket layout
 *   uploads/<userId>/<purpose>/<id>.<ext>              originals (private, may contain EXIF/GPS)
 *   creators/<userId>/<purpose>/<id>[_thumb].webp      processed, public via MEDIA_CDN_URL
 *   private/creators/<userId>/verification/<id>.webp   processed, signed URLs only
 * Only the `creators/` prefix is public (CloudFront origin path / MinIO anonymous policy).
 */
export function originalKey(userId: string, purpose: MediaPurpose, id: string, mimeType: string) {
  return `uploads/${userId}/${purpose.toLowerCase()}/${id}.${EXT[mimeType] ?? "bin"}`;
}

export function variantKey(
  media: { id: string; ownerId: string; purpose: MediaPurpose; isPrivate: boolean },
  name: VariantName,
): string {
  const base = `creators/${media.ownerId}/${media.purpose.toLowerCase()}/${media.id}`;
  const key = name === "main" ? `${base}.webp` : `${base}_${name}.webp`;
  return media.isPrivate ? `private/${key}` : key;
}

export const PUBLIC_MEDIA_PREFIX = "creators/";
