import { type PrismaService } from "../../infra/prisma/prisma.service";

/**
 * Which of these creators a business may message: any non-withdrawn application to one of its
 * jobs, any invite, offer or contract, or an accepted connection either way. One query per
 * relation kind regardless of how many creators are asked about (search pages, shortlists).
 * This is the rule ChatService.start enforces.
 */
export async function relatedCreatorIds(
  prisma: PrismaService,
  businessId: string,
  creatorIds: string[],
): Promise<Set<string>> {
  const ids = [...new Set(creatorIds)];
  if (!ids.length) return new Set();
  const inIds = { in: ids };
  const [applications, invites, offers, contracts, connections] = await Promise.all([
    prisma.jobApplication.findMany({
      where: { creatorId: inIds, job: { businessId }, status: { not: "WITHDRAWN" } },
      select: { creatorId: true },
      distinct: ["creatorId"],
    }),
    prisma.jobInvite.findMany({
      where: { creatorId: inIds, job: { businessId } },
      select: { creatorId: true },
      distinct: ["creatorId"],
    }),
    prisma.offer.findMany({
      where: { creatorId: inIds, businessId },
      select: { creatorId: true },
      distinct: ["creatorId"],
    }),
    prisma.contract.findMany({
      where: { creatorId: inIds, businessId },
      select: { creatorId: true },
      distinct: ["creatorId"],
    }),
    prisma.connection.findMany({
      where: {
        status: "ACCEPTED",
        OR: [
          {
            requester: { businessProfile: { id: businessId } },
            addressee: { creatorProfile: { id: inIds } },
          },
          {
            requester: { creatorProfile: { id: inIds } },
            addressee: { businessProfile: { id: businessId } },
          },
        ],
      },
      select: {
        requester: { select: { creatorProfile: { select: { id: true } } } },
        addressee: { select: { creatorProfile: { select: { id: true } } } },
      },
    }),
  ]);
  const related = new Set<string>();
  for (const rows of [applications, invites, offers, contracts]) {
    for (const r of rows) related.add(r.creatorId);
  }
  for (const c of connections) {
    const id = c.requester.creatorProfile?.id ?? c.addressee.creatorProfile?.id;
    if (id) related.add(id);
  }
  return related;
}

/** The caller's business profile id, or null when the user has none. */
export async function businessIdForUser(
  prisma: PrismaService,
  userId: string,
): Promise<string | null> {
  const business = await prisma.businessProfile.findFirst({
    where: { userId, deletedAt: null },
    select: { id: true },
  });
  return business?.id ?? null;
}

/** A business's `/b/[slug]` slug, only when that page is live (active, not deleted). */
export function publicBusinessSlug(
  business: { slug: string | null; status: string; deletedAt: Date | null } | null | undefined,
): string | null {
  return business?.slug && business.status === "ACTIVE" && !business.deletedAt
    ? business.slug
    : null;
}
