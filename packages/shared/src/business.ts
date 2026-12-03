import { z } from "zod";

import { GSTIN_REGEX } from "./creator";
import { cuidSchema } from "./schemas";

export const BUSINESS_LIMITS = {
  businessNameMax: 120,
  categoryMax: 60,
  billingAddressMax: 300,
} as const;

export const updateBusinessSchema = z.object({
  businessName: z.string().trim().min(1).max(BUSINESS_LIMITS.businessNameMax),
  category: z.string().trim().min(1).max(BUSINESS_LIMITS.categoryMax),
  cityId: cuidSchema.nullable().optional(),
  logoMediaId: cuidSchema.nullable().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, "must be a 15-character GSTIN")
    .nullable()
    .optional(),
  billingAddress: z.string().trim().max(BUSINESS_LIMITS.billingAddressMax).nullable().optional(),
});
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

export interface BusinessCityView {
  id: string;
  name: string;
  state: string;
}

export interface BusinessMe {
  id: string;
  businessName: string | null;
  category: string | null;
  city: BusinessCityView | null;
  logoUrl: string | null;
  gstin: string | null;
  billingAddress: string | null;
  onboardingCompleted: boolean;
}
