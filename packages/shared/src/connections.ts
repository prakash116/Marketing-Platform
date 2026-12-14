import { z } from "zod";
import { cuidSchema, cursorQuerySchema } from "./schemas";

// ---------------------------------------------------------------------------------------------
// T14: connections between creators and businesses (and creator <-> creator).
// ---------------------------------------------------------------------------------------------

export const CONNECTION_LIMITS = { messageMax: 200 } as const;

/** Target is a creator profile or a business profile; exactly one. */
export const requestConnectionSchema = z
  .object({
    creatorId: cuidSchema.optional(),
    businessId: cuidSchema.optional(),
    message: z.string().trim().min(1).max(CONNECTION_LIMITS.messageMax).optional(),
  })
  .strip()
  .refine((v) => (v.creatorId ? !v.businessId : !!v.businessId), {
    message: "Pass exactly one of creatorId or businessId",
    path: ["creatorId"],
  });
export type RequestConnectionInput = z.infer<typeof requestConnectionSchema>;

export const connectionListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(["PENDING", "ACCEPTED"]).default("ACCEPTED"),
  /** For PENDING: requests I received (incoming) or sent (outgoing). */
  direction: z.enum(["incoming", "outgoing"]).default("incoming"),
  /** Only people of this kind (the other side of the connection). */
  kind: z.enum(["creator", "business"]).optional(),
});
export type ConnectionListQuery = z.infer<typeof connectionListQuerySchema>;

export interface ConnectionPerson {
  /** CreatorProfile or BusinessProfile id (e.g. to start a conversation). */
  profileId: string | null;
  name: string;
  avatarUrl: string | null;
  kind: "creator" | "business";
  /** Creator username or business slug, for linking to the public page. */
  handle: string | null;
}

/** Tab badges on the connections screen. */
export interface ConnectionCounts {
  accepted: number;
  incoming: number;
  outgoing: number;
}

export interface ConnectionView {
  id: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "BLOCKED";
  message: string | null;
  other: ConnectionPerson;
  createdAt: string;
  respondedAt: string | null;
}
