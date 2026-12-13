import { type Prisma } from "@prisma/client";

const businessSelect = {
  id: true,
  businessName: true,
  slug: true,
  // With deletedAt: the slug is only exposed while the public page is live.
  status: true,
  deletedAt: true,
  logo: { select: { status: true, isPrivate: true, variants: true } },
} satisfies Prisma.BusinessProfileSelect;

export const jobListInclude = {
  business: { select: businessSelect },
  city: { select: { id: true, name: true, state: true } },
} satisfies Prisma.JobInclude;

export type JobWithRelations = Prisma.JobGetPayload<{ include: typeof jobListInclude }>;

export const contractInclude = {
  job: { select: { id: true, title: true, description: true, deliverables: true } },
  offer: { select: { id: true, title: true, brief: true, deliverables: true } },
  creator: {
    select: {
      id: true,
      username: true,
      displayName: true,
      verificationStatus: true,
      avatar: { select: { status: true, isPrivate: true, variants: true } },
    },
  },
  // userId: tells which side raised a dispute.
  business: { select: { ...businessSelect, userId: true } },
  updates: { orderBy: { createdAt: "desc" } },
  disputes: { orderBy: { createdAt: "desc" }, take: 1 },
  conversations: { select: { id: true }, orderBy: { createdAt: "desc" }, take: 1 },
  // Newest first: the frontend's delivery history and the business's review screen both want
  // the latest attempt on top, and the latest is also what `reviewDelivery` acts on.
  deliveries: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.ContractInclude;

export type ContractWithRelations = Prisma.ContractGetPayload<{ include: typeof contractInclude }>;
