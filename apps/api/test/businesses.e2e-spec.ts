import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { uploadImage } from "./utils/media";
import { BusinessVerificationService } from "../src/modules/business/business-verification.service";

/**
 * /businesses/me/**: profile view + patch, slug rules (availability, cooldown, uniqueness),
 * onboarding steps, billing, and the completion %.
 */
describe("Businesses (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let otherToken: string;
  let creatorToken: string;

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    token = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    otherToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it("starts with an empty draft profile at 0% completion", async () => {
    const res = await api().get("/api/v1/businesses/me").set(bearer(token)).expect(200);
    expect(res.body.data).toMatchObject({
      slug: null,
      accountType: "BUSINESS",
      status: "DRAFT",
      onboardingStep: 0,
      onboardingCompleted: false,
      completionPercent: 0,
      verificationStatus: "NONE",
    });
  });

  it("a creator cannot use the business surface", async () => {
    await api().get("/api/v1/businesses/me").set(bearer(creatorToken)).expect(403);
  });

  describe("PATCH /businesses/me", () => {
    it("updates fields, strips unknown ones and recomputes completion", async () => {
      const city = await prisma.city.findFirstOrThrow({ where: { isActive: true } });
      const category = await prisma.category.findFirstOrThrow({ where: { isActive: true } });
      const res = await api()
        .patch("/api/v1/businesses/me")
        .set(bearer(token))
        .send({
          businessName: "Glow & Co.",
          accountType: "AGENCY",
          categoryId: category.id,
          cityId: city.id,
          tagline: "Beauty content that sells",
          about: "An agency for beauty brands.",
          socials: { instagram: "glowco", tiktok: "stripped" },
          hacker: true,
        })
        .expect(200);
      expect(res.body.data.businessName).toBe("Glow & Co.");
      expect(res.body.data.accountType).toBe("AGENCY");
      expect(res.body.data.socials).toEqual({ instagram: "glowco" });
      // basics 25 + about 15 + socials 10.
      expect(res.body.data.completionPercent).toBe(50);
      expect(res.body.data.state).toBe(city.state);
    });

    it("rejects an unknown city and a bad website", async () => {
      await api()
        .patch("/api/v1/businesses/me")
        .set(bearer(token))
        .send({ cityId: "ckunknown00000000000000000" })
        .expect(422);
      await api()
        .patch("/api/v1/businesses/me")
        .set(bearer(token))
        .send({ website: "ftp://nope" })
        .expect(422);
    });
  });

  describe("slug", () => {
    it("suggests, checks and sets a slug", async () => {
      const suggestion = await api()
        .get("/api/v1/businesses/me/slug-suggestion")
        .set(bearer(token))
        .expect(200);
      expect(suggestion.body.data.slug).toBe("glow-co");

      const check = await api()
        .get("/api/v1/businesses/slug-available?s=glow-co")
        .set(bearer(token))
        .expect(200);
      expect(check.body.data.available).toBe(true);

      const set = await api()
        .put("/api/v1/businesses/me/slug")
        .set(bearer(token))
        .send({ slug: "glow-co" })
        .expect(200);
      expect(set.body.data.slug).toBe("glow-co");
      // First pick does not start the 30-day cooldown.
      expect(set.body.data.slugChangeAllowedAt).toBeNull();
    });

    it("another business cannot take it and sees it as unavailable", async () => {
      const check = await api()
        .get("/api/v1/businesses/slug-available?s=glow-co")
        .set(bearer(otherToken))
        .expect(200);
      expect(check.body.data.available).toBe(false);
      const res = await api()
        .put("/api/v1/businesses/me/slug")
        .set(bearer(otherToken))
        .send({ slug: "glow-co" })
        .expect(409);
      expect(res.body.error.code).toBe("SLUG_TAKEN");
    });

    it("a change after the first pick starts the cooldown and blocks the next change", async () => {
      const first = await api()
        .put("/api/v1/businesses/me/slug")
        .set(bearer(token))
        .send({ slug: "glow-and-co" })
        .expect(200);
      expect(first.body.data.slugChangeAllowedAt).not.toBeNull();
      const res = await api()
        .put("/api/v1/businesses/me/slug")
        .set(bearer(token))
        .send({ slug: "glow-three" })
        .expect(409);
      expect(res.body.error.code).toBe("SLUG_CHANGE_TOO_SOON");
    });

    it("rejects a malformed slug", async () => {
      await api()
        .put("/api/v1/businesses/me/slug")
        .set(bearer(otherToken))
        .send({ slug: "Bad Slug!" })
        .expect(422);
    });
  });

  describe("onboarding", () => {
    it("advances monotonically and completing activates the profile", async () => {
      const up = await api()
        .put("/api/v1/businesses/me/onboarding-step")
        .set(bearer(token))
        .send({ step: 3 })
        .expect(200);
      expect(up.body.data.onboardingStep).toBe(3);

      const back = await api()
        .put("/api/v1/businesses/me/onboarding-step")
        .set(bearer(token))
        .send({ step: 1 })
        .expect(200);
      expect(back.body.data.onboardingStep).toBe(3);

      const done = await api()
        .put("/api/v1/businesses/me/onboarding-step")
        .set(bearer(token))
        .send({ step: 5 })
        .expect(200);
      expect(done.body.data.onboardingCompleted).toBe(true);
      expect(done.body.data.status).toBe("ACTIVE");
    });

    it("rejects an out-of-range step", async () => {
      await api()
        .put("/api/v1/businesses/me/onboarding-step")
        .set(bearer(token))
        .send({ step: 9 })
        .expect(422);
    });
  });

  describe("billing", () => {
    it("saves billing, normalises email + GSTIN and bumps completion by 20", async () => {
      const before = await api().get("/api/v1/businesses/me").set(bearer(token)).expect(200);
      const res = await api()
        .put("/api/v1/businesses/me/billing")
        .set(bearer(token))
        .send({
          legalName: "Glow & Co. Media LLP",
          gstin: "29abcde1234f1z5",
          billingAddress: {
            line1: "4 Residency Road",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560025",
          },
          invoiceEmail: "Accounts@GlowCo.in",
        })
        .expect(200);
      expect(res.body.data).toMatchObject({
        legalName: "Glow & Co. Media LLP",
        gstin: "29ABCDE1234F1Z5",
        invoiceEmail: "accounts@glowco.in",
      });
      const after = await api().get("/api/v1/businesses/me").set(bearer(token)).expect(200);
      expect(after.body.data.completionPercent).toBe(before.body.data.completionPercent + 20);
    });

    it("rejects a bad pincode", async () => {
      await api()
        .put("/api/v1/businesses/me/billing")
        .set(bearer(token))
        .send({
          legalName: "X",
          billingAddress: { line1: "x", city: "y", state: "z", pincode: "12345" },
          invoiceEmail: "a@b.c",
        })
        .expect(422);
    });

    it("billing is never in the profile view", async () => {
      const res = await api().get("/api/v1/businesses/me").set(bearer(token)).expect(200);
      const json = JSON.stringify(res.body);
      expect(json).not.toContain("Glow & Co. Media LLP");
      expect(json).not.toContain("29ABCDE1234F1Z5");
      expect(json).not.toContain("accounts@glowco.in");
    });
  });

  describe("verification", () => {
    it("starts as NONE", async () => {
      const res = await api()
        .get("/api/v1/businesses/me/verification")
        .set(bearer(token))
        .expect(200);
      expect(res.body.data).toMatchObject({ status: "NONE", reason: null, submittedAt: null });
    });

    it("submits proof and goes PENDING; a second submit conflicts", async () => {
      const mediaId = await uploadImage(app, token, "VERIFICATION");
      const res = await api()
        .post("/api/v1/businesses/me/verification")
        .set(bearer(token))
        .send({ proofMediaIds: [mediaId] })
        .expect(201);
      expect(res.body.data.status).toBe("PENDING");

      const again = await api()
        .post("/api/v1/businesses/me/verification")
        .set(bearer(token))
        .send({ proofMediaIds: [mediaId] })
        .expect(409);
      expect(again.body.error.code).toBe("VERIFICATION_ALREADY_PENDING");
    });

    it("reject stores the reason; approve verifies and bumps completion by 15", async () => {
      const review = app.get(BusinessVerificationService);
      const profile = await prisma.businessProfile.findFirstOrThrow({
        where: { slug: "glow-and-co" },
      });
      await review.review(profile.id, "REJECT", null, "Blurry document");
      const rejected = await api()
        .get("/api/v1/businesses/me/verification")
        .set(bearer(token))
        .expect(200);
      expect(rejected.body.data).toMatchObject({ status: "REJECTED", reason: "Blurry document" });

      const mediaId = await uploadImage(app, token, "VERIFICATION");
      await api()
        .post("/api/v1/businesses/me/verification")
        .set(bearer(token))
        .send({ proofMediaIds: [mediaId], note: "GST certificate attached" })
        .expect(201);
      const before = await api().get("/api/v1/businesses/me").set(bearer(token)).expect(200);
      await review.review(profile.id, "APPROVE", null);
      const after = await api().get("/api/v1/businesses/me").set(bearer(token)).expect(200);
      expect(after.body.data.verificationStatus).toBe("VERIFIED");
      expect(after.body.data.completionPercent).toBe(before.body.data.completionPercent + 15);

      const res = await api()
        .post("/api/v1/businesses/me/verification")
        .set(bearer(token))
        .send({ proofMediaIds: [mediaId] })
        .expect(409);
      expect(res.body.error.code).toBe("ALREADY_VERIFIED");
    });
  });
});
