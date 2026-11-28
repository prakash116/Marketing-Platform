import { z } from "zod";

/** `?page=1&limit=20` */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

/** `?cursor=abc&limit=20` */
export const cursorQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type CursorQuery = z.infer<typeof cursorQuerySchema>;

/** Indian mobile number in E.164 form, e.g. +919876543210. */
export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^\+91[6-9]\d{9}$/, "must be an Indian mobile number like +919876543210");

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const imageUploadRequestSchema = z.object({
  contentType: z.enum(ALLOWED_IMAGE_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_IMAGE_BYTES),
});
export type ImageUploadRequest = z.infer<typeof imageUploadRequestSchema>;
