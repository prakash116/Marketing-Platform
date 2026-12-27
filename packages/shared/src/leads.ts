import { z } from "zod";

import { indianPhoneSchema } from "./schemas";

// ---------------------------------------------------------------------------------------------
// Demo requests: the public "Book a demo" form on /demo. No login, no money.
// ---------------------------------------------------------------------------------------------

export const DEMO_INDUSTRIES = [
  "restaurants",
  "salons",
  "retail",
  "clinics",
  "gyms",
  "coaching",
  "other",
] as const;
export type DemoIndustry = (typeof DEMO_INDUSTRIES)[number];

/** When the caller would like to be phoned, IST. */
export const DEMO_SLOTS = ["morning", "afternoon", "evening"] as const;
export type DemoSlot = (typeof DEMO_SLOTS)[number];

export const DEMO_REQUEST_LIMITS = {
  name: 80,
  businessName: 120,
  city: 80,
  note: 500,
  source: 60,
} as const;

export const demoRequestSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(DEMO_REQUEST_LIMITS.name),
  /** E.164, `+91` + 10 digits. The form converts what the visitor typed before sending. */
  phone: indianPhoneSchema,
  businessName: z
    .string()
    .trim()
    .min(2, "Tell us the business name")
    .max(DEMO_REQUEST_LIMITS.businessName),
  industry: z.enum(DEMO_INDUSTRIES),
  city: z.string().trim().max(DEMO_REQUEST_LIMITS.city).optional(),
  slot: z.enum(DEMO_SLOTS),
  note: z.string().trim().max(DEMO_REQUEST_LIMITS.note).optional(),
  /** Which page sent the visitor here, e.g. `header-features`. Never shown back. */
  source: z
    .string()
    .trim()
    .max(DEMO_REQUEST_LIMITS.source)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
});
export type DemoRequestInput = z.infer<typeof demoRequestSchema>;

/** What `POST /public/demo-requests` returns. The row itself is never read back publicly. */
export interface DemoRequestReceipt {
  id: string;
  createdAt: string;
}
