import { type Prisma } from "@prisma/client";

/**
 * "A conversation opens only after an application, invite or contract exists between the
 * two" (spec). Called from `apply`, `invite` and `hire` — the three places that relationship
 * first comes into being — rather than from a `ChatService` dependency, so the jobs module
 * does not need to import the chat module just for this one three-line upsert.
 */
export async function ensureConversation(
  db: Prisma.TransactionClient,
  params: { creatorId: string; businessId: string; jobId: string; contractId?: string },
): Promise<void> {
  await db.conversation.upsert({
    where: {
      creatorId_businessId_jobId: {
        creatorId: params.creatorId,
        businessId: params.businessId,
        jobId: params.jobId,
      },
    },
    create: {
      creatorId: params.creatorId,
      businessId: params.businessId,
      jobId: params.jobId,
      contractId: params.contractId,
    },
    update: params.contractId ? { contractId: params.contractId } : {},
  });
}
