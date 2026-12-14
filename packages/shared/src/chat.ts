import { z } from "zod";

import { cuidSchema, cursorQuerySchema } from "./schemas";

export const CHAT_LIMITS = {
  bodyMax: 2000,
  mediaMax: 10,
  /** Messages per 10s window per user, enforced by the gateway. */
  rateLimitPerWindow: 20,
  rateLimitWindowSeconds: 10,
} as const;

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(CHAT_LIMITS.bodyMax),
  mediaIds: z.array(cuidSchema).max(CHAT_LIMITS.mediaMax).default([]),
});
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

export const messageListQuerySchema = cursorQuerySchema;
export type MessageListQuery = z.infer<typeof messageListQuerySchema>;

export const CONVERSATION_FILTERS = ["all", "unread"] as const;
export type ConversationFilter = (typeof CONVERSATION_FILTERS)[number];

export const conversationListQuerySchema = cursorQuerySchema.extend({
  /** `unread`: only conversations with messages I have not read. */
  filter: z.enum(CONVERSATION_FILTERS).default("all"),
});
export type ConversationListQuery = z.infer<typeof conversationListQuerySchema>;

// ---------------------------------------------------------------------------------------------
// Contact-detail masking
//
// A conversation only exists between a creator and a business who already have a real
// relationship (an application, invite or contract) through Aurevia. Swapping a phone number,
// email, WhatsApp link or UPI ID moves the relationship (and its payment) off-platform, where
// neither side is protected. Rather than block the message outright, it is masked and the
// attempt is logged (AuditLog) — the spec's own wording: "Keep payments on Aurevia for
// protection."
// ---------------------------------------------------------------------------------------------

export const ContactDetailKind = {
  PHONE: "PHONE",
  EMAIL: "EMAIL",
  WHATSAPP_LINK: "WHATSAPP_LINK",
  UPI_ID: "UPI_ID",
} as const;
export type ContactDetailKind = (typeof ContactDetailKind)[keyof typeof ContactDetailKind];

const WHATSAPP_LINK = /(https?:\/\/)?(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/\S+/gi;
// The lookbehinds keep matching linear: a run of local-part characters is tried once from its
// start, not again from every position inside it (CodeQL js/polynomial-redos).
const EMAIL = /(?<![\w.+-])[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}/g;
/**
 * 10 digits starting 6-9, with an optional +91/91/0 prefix. A separator (space/dot/dash) is
 * allowed before *any* digit rather than at fixed positions, because people write these in
 * several groupings — "98765 43210" (5-5), "987-654-3210" (3-3-4), or none at all. The
 * lookaround asserts there is no adjacent digit, so this never matches a 10-digit run inside
 * a longer number.
 */
const PHONE = /(?<!\d)(?:\+?91[\s.-]?|0)?[6-9](?:[\s.-]?\d){9}(?!\d)/g;
/**
 * `name@handle` with no dot in the handle, e.g. `rahul@upi`, `9876543210@ybl`. Must run after
 * EMAIL has already masked real email addresses (those have a dotted domain), or every email
 * would also match here.
 */
const UPI_ID = /(?<![\w.-])[\w.-]{2,256}@[a-zA-Z]{2,20}\b/g;

export interface ContactMaskResult {
  masked: string;
  /** Empty when nothing was found — the common case. */
  detected: ContactDetailKind[];
}

/** Pure and side-effect free: logging the attempt is the caller's job, not this function's. */
export function maskContactDetails(text: string): ContactMaskResult {
  const detected = new Set<ContactDetailKind>();
  // Bound the work regardless of caller: anything past the message limit is never stored.
  let masked = text.slice(0, CHAT_LIMITS.bodyMax);

  const apply = (pattern: RegExp, kind: ContactDetailKind, placeholder: string) => {
    masked = masked.replace(pattern, () => {
      detected.add(kind);
      return placeholder;
    });
  };

  apply(WHATSAPP_LINK, ContactDetailKind.WHATSAPP_LINK, "[link removed]");
  apply(EMAIL, ContactDetailKind.EMAIL, "[email removed]");
  apply(PHONE, ContactDetailKind.PHONE, "[number removed]");
  apply(UPI_ID, ContactDetailKind.UPI_ID, "[UPI ID removed]");

  return { masked, detected: [...detected] };
}

// ---------------------------------------------------------------------------------------------
// View / response types
// ---------------------------------------------------------------------------------------------

export interface ChatParticipant {
  /** The participant's User id (not the CreatorProfile/BusinessProfile id). */
  userId: string;
  /** CreatorProfile or BusinessProfile id. */
  profileId: string;
  kind: "creator" | "business";
  name: string;
  avatarUrl: string | null;
  /** Creator username (`/c/[username]`) or business slug (`/b/[slug]`); null when unset. */
  handle: string | null;
}

/** Business side: may I message this creator yet, and is there a conversation already? */
export interface ChatPermissionView {
  creatorId: string;
  canMessage: boolean;
  conversationId: string | null;
}

export const chatPermissionQuerySchema = z.object({ creatorId: cuidSchema });
export type ChatPermissionQuery = z.infer<typeof chatPermissionQuerySchema>;

export interface ConversationListItem {
  id: string;
  jobTitle: string | null;
  counterpart: ChatParticipant;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface MessageView {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  mediaIds: string[];
  createdAt: string;
  readAt: string | null;
}

export interface ConversationDetail {
  id: string;
  jobId: string | null;
  contractId: string | null;
  counterpart: ChatParticipant;
}

// ---------------------------------------------------------------------------------------------
// T13a: starting a conversation
// ---------------------------------------------------------------------------------------------

/**
 * A business passes `creatorId`, a creator passes `businessId`. The server only opens the
 * conversation when a relation exists between the pair (application, invite, offer, contract
 * or accepted connection) and reuses the pair's existing conversation when there is one.
 */
export const startConversationSchema = z
  .object({
    creatorId: cuidSchema.optional(),
    businessId: cuidSchema.optional(),
    context: z
      .object({
        jobId: cuidSchema.optional(),
        offerId: cuidSchema.optional(),
        contractId: cuidSchema.optional(),
      })
      .strip()
      .optional(),
  })
  .strip()
  .refine((v) => (v.creatorId ? !v.businessId : !!v.businessId), {
    message: "Pass exactly one of creatorId or businessId",
    path: ["creatorId"],
  });
export type StartConversationInput = z.infer<typeof startConversationSchema>;
