import { z } from "zod";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "./schemas";

export const MediaPurpose = {
  AVATAR: "AVATAR",
  COVER: "COVER",
  SAMPLE: "SAMPLE",
  VERIFICATION: "VERIFICATION",
  /** Portfolio experience: a brand/agency logo. */
  LOGO: "LOGO",
  /** Portfolio training: a certificate image. */
  CERTIFICATE: "CERTIFICATE",
} as const;
export type MediaPurpose = (typeof MediaPurpose)[keyof typeof MediaPurpose];

/** Upload size limit per purpose (bytes). */
export const MEDIA_MAX_BYTES: Record<MediaPurpose, number> = {
  AVATAR: MAX_IMAGE_BYTES,
  COVER: MAX_IMAGE_BYTES,
  SAMPLE: MAX_IMAGE_BYTES,
  VERIFICATION: 3 * 1024 * 1024,
  LOGO: 2 * 1024 * 1024,
  CERTIFICATE: MAX_IMAGE_BYTES,
};

export const presignMediaSchema = z
  .object({
    purpose: z.enum([
      MediaPurpose.AVATAR,
      MediaPurpose.COVER,
      MediaPurpose.SAMPLE,
      MediaPurpose.VERIFICATION,
      MediaPurpose.LOGO,
      MediaPurpose.CERTIFICATE,
    ]),
    contentType: z.enum(ALLOWED_IMAGE_TYPES),
    sizeBytes: z.number().int().positive(),
  })
  .superRefine((v, ctx) => {
    const max = MEDIA_MAX_BYTES[v.purpose];
    if (v.sizeBytes > max) {
      ctx.addIssue({
        code: "too_big",
        origin: "number",
        maximum: max,
        inclusive: true,
        path: ["sizeBytes"],
        message: `must be at most ${Math.round(max / 1024 / 1024)} MB for ${v.purpose}`,
      });
    }
  });
export type PresignMediaInput = z.infer<typeof presignMediaSchema>;

export interface PresignMediaResponse {
  mediaId: string;
  method: "PUT";
  uploadUrl: string;
  /** Send exactly these headers with the PUT. */
  headers: Record<string, string>;
  expiresIn: number;
}

/** UPLOADING → (complete) → PENDING (processing) → READY | FAILED */
export interface MediaView {
  id: string;
  purpose: MediaPurpose | null;
  status: "UPLOADING" | "PENDING" | "READY" | "FAILED";
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  /** Public CDN URL of the processed image (null until READY, and for private media). */
  url: string | null;
  thumbUrl: string | null;
}
