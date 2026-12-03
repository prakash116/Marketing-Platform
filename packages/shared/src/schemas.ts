import { z } from "zod";

import { INDIAN_MOBILE_NATIONAL, INDIA_COUNTRY_CODE } from "./phone";

/**
 * Hard ceiling on page size for every paginated route.
 *
 * A caller-controlled `limit` is a denial-of-service lever: one request asking
 * for 10000 rows can cost more than a thousand normal ones. 50 is the cap, and
 * it lives here so no route can quietly raise its own.
 */
export const MAX_PAGE_LIMIT = 50;
export const DEFAULT_PAGE_LIMIT = 20;

/** `?page=1&limit=20` */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

/** `?cursor=abc&limit=20` */
export const cursorQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
export type CursorQuery = z.infer<typeof cursorQuerySchema>;

/**
 * Every id in the Prisma schema is a `cuid()`, so a route that accepts an id
 * accepts only that shape — malformed input never reaches the query layer.
 */
export const cuidSchema = z.cuid("must be a valid resource id");

/**
 * Indian mobile number in E.164 form, e.g. +919876543210.
 *
 * Derived from INDIAN_MOBILE_NATIONAL so the API's rule and the web input's rule
 * cannot drift apart (phone.spec.ts asserts the two agree on every number).
 */
const nationalBody = INDIAN_MOBILE_NATIONAL.source.replace(/^\^/, "").replace(/\$$/, "");
export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(
    new RegExp("^\\" + INDIA_COUNTRY_CODE + nationalBody + "$"),
    "must be an Indian mobile number like " + INDIA_COUNTRY_CODE + "9876543210",
  );

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const imageUploadRequestSchema = z.object({
  contentType: z.enum(ALLOWED_IMAGE_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_IMAGE_BYTES),
});
export type ImageUploadRequest = z.infer<typeof imageUploadRequestSchema>;

/**
 * Turns a Prisma-style const-object enum into the non-empty tuple `z.enum()`
 * needs. `creator.ts` has its own copy of this (predates this one); new
 * modules should import this one instead of redeclaring it.
 */
export const enumValues = <T extends Record<string, string>>(o: T) =>
  Object.values(o) as [T[keyof T], ...T[keyof T][]];
