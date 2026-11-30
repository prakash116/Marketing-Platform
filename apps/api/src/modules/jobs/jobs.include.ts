import { type Prisma } from "@prisma/client";

const businessSelect = {
  id: true,
  businessName: true,
  logo: { select: { status: true, isPrivate: true, variants: true } },
} satisfies Prisma.BusinessProfileSelect;

export const jobListInclude = {
  business: { select: businessSelect },
  city: { select: { id: true, name: true, state: true } },
} satisfies Prisma.JobInclude;

export type JobWithRelations = Prisma.JobGetPayload<{ include: typeof jobListInclude }>;

export const contractInclude = {
  job: { select: { id: true, title: true } },
  creator: { select: { id: true, username: true, displayName: true } },
  business: { select: businessSelect },
} satisfies Prisma.ContractInclude;

export type ContractWithRelations = Prisma.ContractGetPayload<{ include: typeof contractInclude }>;
