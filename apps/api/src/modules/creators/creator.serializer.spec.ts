import { randomBytes } from "node:crypto";
import { type PublicViewerState } from "@aurevia/shared";
import { type ConfigService } from "../../config/config.service";
import { FieldEncryptionService } from "../../infra/crypto/field-encryption.service";
import { type MediaService } from "../media/media.service";
import { type CreatorWithRelations, type PublicPortfolioExtras } from "./creator.include";
import { CreatorSerializer } from "./creator.serializer";

const env: Record<string, string> = {
  APP_URL: "https://aurevia.in/",
  FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
};
const config = { get: (k: string) => env[k] } as unknown as ConfigService;
const crypto = new FieldEncryptionService(config);
const media = {
  publicUrl: (m: { status?: string; variants?: { main?: { key: string } } } | null) =>
    m?.status === "READY" && m.variants?.main ? `https://cdn/${m.variants.main.key}` : null,
} as unknown as MediaService;

const now = new Date("2026-11-28T10:00:00Z");
const readyMedia = (id: string) => ({
  id,
  ownerId: "u1",
  key: `uploads/${id}.png`,
  mimeType: "image/png",
  sizeBytes: 100,
  width: 10,
  height: 10,
  status: "READY" as const,
  purpose: "SAMPLE" as const,
  isPrivate: false,
  variants: { main: { key: `creators/u1/${id}.webp` } },
  error: null,
  createdAt: now,
  updatedAt: now,
});

const profile = {
  id: "cp1",
  userId: "u1",
  username: "riya",
  displayName: "Riya Sharma",
  bio: "Food blogger",
  avatarMediaId: "m1",
  coverMediaId: null,
  cityId: "city1",
  languages: ["hi", "en"],
  headline: "Delhi food creator · Hindi + English",
  availability: "BUSY",
  availableFrom: new Date("2027-01-10"),
  workModes: ["REMOTE", "TRAVEL"],
  audience: { topCities: ["Delhi"], ageRange: "18–24", genderSplit: { female: 60 } },
  gender: "FEMALE",
  dateOfBirth: new Date("1998-05-01"),
  status: "ACTIVE",
  onboardingStep: 6,
  onboardingCompletedAt: now,
  usernameChangedAt: null,
  verificationStatus: "VERIFIED",
  completionPercent: 90,
  totalFollowers: 12400,
  statusReason: "internal note",
  createdAt: now,
  updatedAt: now,
  avatar: readyMedia("m1"),
  cover: null,
  city: { id: "city1", slug: "delhi", name: "Delhi", state: "Delhi" },
  platforms: [
    {
      id: "p1",
      creatorId: "cp1",
      platform: "INSTAGRAM",
      handle: "riya",
      url: "https://instagram.com/riya",
      followers: 12400,
      avgViews: 3000,
      isPrimary: true,
    },
  ],
  types: [{ creatorType: { id: "t1", slug: "food-blogger", name: "Food Blogger" } }],
  categories: [
    { category: { id: "c1", slug: "food-and-restaurants", name: "Food & Restaurants" } },
  ],
  rates: [
    {
      id: "r1",
      deliverable: "INSTA_REEL",
      customLabel: null,
      pricePaise: 250000,
      note: null,
      order: 0,
    },
    {
      id: "r2",
      deliverable: "CUSTOM",
      customLabel: "Podcast",
      pricePaise: 500000,
      note: "1 hr",
      order: 1,
    },
  ],
  samples: [
    {
      id: "s1",
      kind: "IMAGE",
      media: readyMedia("m2"),
      url: null,
      title: "Biryani",
      platform: null,
      order: 0,
    },
    {
      id: "s2",
      kind: "IMAGE",
      media: { ...readyMedia("m3"), status: "PENDING" },
      url: null,
      title: null,
      platform: null,
      order: 1,
    },
    {
      id: "s3",
      kind: "LINK",
      media: null,
      url: "https://instagram.com/reel/x",
      title: "Reel",
      platform: "INSTAGRAM",
      order: 2,
    },
  ],
  payout: {
    id: "po1",
    creatorId: "cp1",
    upiId: "riya@okhdfc",
    panEncrypted: crypto.encrypt("ABCDE1234F"),
    panLast4: "234F",
    gstin: null,
    legalName: "Riya Sharma",
    createdAt: now,
    updatedAt: now,
  },
  verificationRequests: [],
  experiences: [],
  trainings: [],
  portfolio: null,
} as unknown as CreatorWithRelations;

/** No reviews, no projects, no connections: the public page for a fresh creator. */
const noExtras: PublicPortfolioExtras = {
  reviews: [],
  ratingAverage: null,
  ratingCount: 0,
  projectsCompleted: 0,
  clients: 0,
  connections: 0,
  connectionsPreview: [],
  clientNames: new Map(),
};
const anonymous: PublicViewerState = {
  isSelf: false,
  role: "anonymous",
  connectionStatus: "none",
  canMessage: false,
};

describe("CreatorSerializer", () => {
  const serializer = new CreatorSerializer(media, crypto, config);

  it("public profile exposes only public fields", () => {
    const pub = serializer.toPublic(profile, noExtras, anonymous);
    const json = JSON.stringify(pub);
    // payout, PAN, DOB, gender, admin notes and database ids never appear.
    // (Media URLs do contain the owner id, by the bucket key layout creators/<userId>/…)
    for (const secret of ["ABCDE", "riya@okhdfc", "1998", "FEMALE", "internal note", "234F"]) {
      expect(json).not.toContain(secret);
    }
    // The profile cuid is exposed once, as inviteId, and never under any other key.
    expect(pub.inviteId).toBe("cp1");
    expect(json.split("cp1")).toHaveLength(2);
    expect(json).not.toMatch(/"(id|userId|phone|email)":/);
    expect(Object.keys(pub).sort()).toEqual(
      [
        "audience",
        "availability",
        "availableFrom",
        "avatarUrl",
        "bio",
        "categories",
        "city",
        "connectionsPreview",
        "coverUrl",
        "experience",
        "displayName",
        "headline",
        "inviteId",
        "isVerified",
        "languages",
        "platforms",
        "portfolioUrl",
        "rateGroups",
        "rates",
        "reviews",
        "samples",
        "sections",
        "settings",
        "stats",
        "totalFollowers",
        "training",
        "types",
        "updatedAt",
        "username",
        "viewer",
        "work",
        "workModes",
      ].sort(),
    );
  });

  it("public profile shows the rate card, verified badge and only ready samples", () => {
    const pub = serializer.toPublic(profile, noExtras, anonymous);
    expect(pub.rates).toEqual([
      { deliverable: "INSTA_REEL", label: "Instagram Reel", pricePaise: 250000, note: null },
      { deliverable: "CUSTOM", label: "Podcast", pricePaise: 500000, note: "1 hr" },
    ]);
    expect(pub.isVerified).toBe(true);
    expect(pub.samples.map((s) => s.title)).toEqual(["Biryani", "Reel"]);
    expect(pub.portfolioUrl).toBe("https://aurevia.in/c/riya");
    expect(pub.languages).toEqual([
      { code: "hi", label: "Hindi" },
      { code: "en", label: "English" },
    ]);
  });

  it("own profile masks the PAN", () => {
    const me = serializer.toMe(profile);
    expect(me.payout?.panMasked).toBe("ABCDE****F");
    expect(JSON.stringify(me)).not.toContain("ABCDE1234F");
    expect(me.dateOfBirth).toBe("1998-05-01");
  });
});
