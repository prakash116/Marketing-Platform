import type { PublicConnection } from "@aurevia/shared";
import { type Prisma } from "@prisma/client";

/** Everything needed to render a full creator profile in one query. */
export const creatorInclude = {
  avatar: true,
  cover: true,
  city: true,
  platforms: { orderBy: [{ isPrimary: "desc" }, { followers: "desc" }, { createdAt: "asc" }] },
  types: { include: { creatorType: true }, orderBy: { creatorType: { sortOrder: "asc" } } },
  categories: { include: { category: true }, orderBy: { category: { sortOrder: "asc" } } },
  rates: { orderBy: { order: "asc" } },
  samples: { include: { media: true, thumbnail: true }, orderBy: { order: "asc" } },
  payout: true,
  verificationRequests: { orderBy: { createdAt: "desc" }, take: 1 },
  experiences: { include: { logo: true }, orderBy: { order: "asc" } },
  trainings: { include: { certificate: true }, orderBy: { order: "asc" } },
  portfolio: true,
} satisfies Prisma.CreatorProfileInclude;

/** Extra rows the public portfolio needs beyond `creatorInclude` (fetched separately). */
export interface PublicPortfolioExtras {
  reviews: Prisma.ContractReviewGetPayload<{
    include: {
      business: {
        select: { businessName: true; logo: true; slug: true; status: true; deletedAt: true };
      };
      contract: { select: { job: { select: { title: true } } } };
    };
  }>[];
  ratingAverage: number | null;
  ratingCount: number;
  projectsCompleted: number;
  clients: number;
  connections: number;
  connectionsPreview: PublicConnection[];
  /** Business names for work items linked to contracts, keyed by contract id. */
  clientNames: Map<string, string>;
}

export type CreatorWithRelations = Prisma.CreatorProfileGetPayload<{
  include: typeof creatorInclude;
}>;

/** Counts used by completion/status recomputation. */
export const creatorCountsSelect = {
  id: true,
  username: true,
  displayName: true,
  cityId: true,
  bio: true,
  avatarMediaId: true,
  status: true,
  verificationStatus: true,
  completionPercent: true,
  totalFollowers: true,
  payout: { select: { id: true } },
  _count: {
    select: { platforms: true, types: true, categories: true, rates: true, samples: true },
  },
} satisfies Prisma.CreatorProfileSelect;
