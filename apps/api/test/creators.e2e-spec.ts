import { type LookupsResponse } from "@aurevia/shared";
import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seedAdmin, seed } from "../prisma/seed";
import { bearer, login, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { uploadImage, waitForMedia } from "./utils/media";

/**
 * The full creator journey, in order. Each `it` builds on the previous one.
 */
describe("Creators (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let lookups: LookupsResponse;
  let adminToken: string;
  let creatorId: string;
  const username = `riya.e2e${Date.now() % 10_000}`;

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma); // lookup tables
    token = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it("starts as an empty DRAFT profile", async () => {
    const res = await api().get("/api/v1/creators/me").set(bearer(token)).expect(200);
    creatorId = res.body.data.id;
    expect(res.body.data).toMatchObject({
      status: "DRAFT",
      completionPercent: 0,
      onboardingStep: 0,
      verificationStatus: "NONE",
      platforms: [],
      payout: null,
    });
    expect(res.body.data.missingItems[0]).toMatchObject({ key: "displayName", section: "basic" });
  });

  it("serves public lookups", async () => {
    const res = await api().get("/api/v1/lookups").expect(200);
    lookups = res.body.data;
    expect(lookups.cities.map((c) => c.name)).toContain("Gurugram");
    expect(lookups.creatorTypes).toHaveLength(11);
    expect(lookups.deliverables.map((d) => d.value)).toContain("INSTA_REEL");
    expect(lookups.languages[0]).toEqual({ code: "hi", label: "Hindi" });
  });

  it("checks and sets the username", async () => {
    const reserved = await api()
      .get("/api/v1/creators/username-available?u=Admin")
      .set(bearer(token))
      .expect(200);
    expect(reserved.body.data).toMatchObject({
      username: "admin",
      available: false,
      reason: "RESERVED",
      suggestion: expect.stringMatching(/^admin[._]\d+$/),
    });

    const free = await api()
      .get(`/api/v1/creators/username-available?u=${username.toUpperCase()}`)
      .set(bearer(token))
      .expect(200);
    expect(free.body.data).toEqual({ username, available: true });

    const set = await api()
      .put("/api/v1/creators/me/username")
      .set(bearer(token))
      .send({ username })
      .expect(200);
    expect(set.body.data).toMatchObject({
      username,
      portfolioUrl: expect.stringContaining(`/c/${username}`),
    });

    // someone else now sees it taken
    const other = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const taken = await api()
      .get(`/api/v1/creators/username-available?u=${username}`)
      .set(bearer(other))
      .expect(200);
    expect(taken.body.data).toMatchObject({
      available: false,
      reason: "TAKEN",
      suggestion: expect.any(String),
    });
    const conflict = await api()
      .put("/api/v1/creators/me/username")
      .set(bearer(other))
      .send({ username })
      .expect(409);
    expect(conflict.body.error.code).toBe("USERNAME_TAKEN");
  });

  it("step 1: basic info with an uploaded avatar", async () => {
    const avatarId = await uploadImage(app, token, "AVATAR");
    await waitForMedia(app, token, avatarId);
    const city = lookups.cities.find((c) => c.name === "Gurugram")!;

    const res = await api()
      .patch("/api/v1/creators/me")
      .set(bearer(token))
      .send({
        displayName: "Riya Sharma",
        bio: "Food & travel creator from Gurugram",
        cityId: city.id,
        languages: ["hi", "en", "hi"],
        avatarMediaId: avatarId,
        dateOfBirth: "1998-05-01",
      })
      .expect(200);
    expect(res.body.data).toMatchObject({
      displayName: "Riya Sharma",
      city: { name: "Gurugram", state: "Haryana" },
      languages: ["hi", "en"],
      avatar: { id: avatarId, status: "READY", url: expect.stringContaining(".webp") },
      completionPercent: 20,
      status: "DRAFT",
    });

    // another user's media cannot be attached
    const other = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const foreign = await uploadImage(app, other, "AVATAR");
    await api()
      .patch("/api/v1/creators/me")
      .set(bearer(token))
      .send({ avatarMediaId: foreign })
      .expect(422);

    await api()
      .put("/api/v1/creators/me/onboarding-step")
      .set(bearer(token))
      .send({ step: 1 })
      .expect(200);
  });

  it("step 2: platforms (URL must match, totals recomputed, one primary)", async () => {
    const bad = await api()
      .post("/api/v1/creators/me/platforms")
      .set(bearer(token))
      .send({
        platform: "INSTAGRAM",
        handle: "riya",
        url: "https://youtube.com/@riya",
        followers: 10,
      })
      .expect(422);
    expect(bad.body.error.details[0].path).toBe("url");

    await api()
      .post("/api/v1/creators/me/platforms")
      .set(bearer(token))
      .send({
        platform: "INSTAGRAM",
        handle: "@riya",
        url: "https://instagram.com/riya",
        followers: 12_400,
      })
      .expect(201);
    const res = await api()
      .post("/api/v1/creators/me/platforms")
      .set(bearer(token))
      .send({
        platform: "YOUTUBE",
        handle: "riyacooks",
        url: "https://youtube.com/@riyacooks",
        followers: 50_000,
        avgViews: 8_000,
        isPrimary: true,
      })
      .expect(201);
    expect(res.body.data.totalFollowers).toBe(62_400);
    expect(res.body.data.platforms.filter((p: { isPrimary: boolean }) => p.isPrimary)).toHaveLength(
      1,
    );
    expect(res.body.data.platforms[0]).toMatchObject({ platform: "YOUTUBE", isPrimary: true });

    const dup = await api()
      .post("/api/v1/creators/me/platforms")
      .set(bearer(token))
      .send({
        platform: "INSTAGRAM",
        handle: "riya",
        url: "https://instagram.com/riya",
        followers: 1,
      })
      .expect(409);
    expect(dup.body.error.code).toBe("CONFLICT");
  });

  it("step 3: types and categories (max 5)", async () => {
    const types = lookups.creatorTypes.slice(0, 2).map((t) => t.id);
    await api()
      .put("/api/v1/creators/me/types")
      .set(bearer(token))
      .send({ ids: types })
      .expect(200);
    const tooMany = lookups.categories.slice(0, 6).map((c) => c.id);
    await api()
      .put("/api/v1/creators/me/categories")
      .set(bearer(token))
      .send({ ids: tooMany })
      .expect(422);
    const res = await api()
      .put("/api/v1/creators/me/categories")
      .set(bearer(token))
      .send({ ids: [lookups.categories[0]!.id] })
      .expect(200);
    expect(res.body.data.categories).toEqual([
      expect.objectContaining({ name: "Food & Restaurants" }),
    ]);
  });

  it("step 4: rate card → profile becomes ACTIVE", async () => {
    const res = await api()
      .put("/api/v1/creators/me/rates")
      .set(bearer(token))
      .send({
        rates: [
          { deliverable: "INSTA_REEL", pricePaise: 2_500_00, note: "60 sec" },
          { deliverable: "CUSTOM", customLabel: "Restaurant review", pricePaise: 5_000_00 },
        ],
      })
      .expect(200);
    expect(res.body.data.rates.map((r: { label: string }) => r.label)).toEqual([
      "Instagram Reel",
      "Restaurant review",
    ]);
    // basic + platform + rates done → public
    expect(res.body.data.status).toBe("ACTIVE");
    expect(res.body.data.completionPercent).toBe(20 + 20 + 15 + 15);
  });

  it("step 5: samples (image + links), reorder, validation", async () => {
    const mediaId = await uploadImage(app, token, "SAMPLE");
    await waitForMedia(app, token, mediaId);
    await api()
      .post("/api/v1/creators/me/samples")
      .set(bearer(token))
      .send({ kind: "IMAGE", mediaId, title: "Butter chicken shoot" })
      .expect(201);
    await api()
      .post("/api/v1/creators/me/samples")
      .set(bearer(token))
      .send({ kind: "LINK", url: "https://www.instagram.com/reel/abc123/" })
      .expect(201);
    const res = await api()
      .post("/api/v1/creators/me/samples")
      .set(bearer(token))
      .send({ kind: "LINK", url: "https://youtu.be/xyz", title: "Street food tour" })
      .expect(201);
    expect(res.body.data.samples.map((s: { platform: string | null }) => s.platform)).toEqual([
      null,
      "INSTAGRAM",
      "YOUTUBE",
    ]);
    await api()
      .post("/api/v1/creators/me/samples")
      .set(bearer(token))
      .send({ kind: "LINK", url: "https://example.com/video" })
      .expect(422);

    const ids = (res.body.data.samples as { id: string }[]).map((s) => s.id).reverse();
    const reordered = await api()
      .put("/api/v1/creators/me/samples/order")
      .set(bearer(token))
      .send({ ids })
      .expect(200);
    expect(reordered.body.data.samples.map((s: { id: string }) => s.id)).toEqual(ids);
    await api()
      .put("/api/v1/creators/me/samples/order")
      .set(bearer(token))
      .send({ ids: ids.slice(1) })
      .expect(422);
  });

  it("step 6: payout details are encrypted and masked", async () => {
    const res = await api()
      .put("/api/v1/creators/me/payout")
      .set(bearer(token))
      .send({ upiId: "riya@okhdfc", pan: "abcde1234f", legalName: "Riya Sharma" })
      .expect(200);
    expect(res.body.data).toMatchObject({
      upiId: "riya@okhdfc",
      panMasked: "ABCDE****F",
      gstin: null,
    });
    expect(JSON.stringify(res.body)).not.toContain("ABCDE1234F");

    const row = await prisma.creatorPayoutDetails.findUniqueOrThrow({ where: { creatorId } });
    expect(row.panEncrypted).not.toContain("ABCDE1234F");
    expect(row.panLast4).toBe("234F");

    await api()
      .put("/api/v1/creators/me/payout")
      .set(bearer(token))
      .send({ upiId: "riya", pan: "123", legalName: "R" })
      .expect(422);

    const step = await api()
      .put("/api/v1/creators/me/onboarding-step")
      .set(bearer(token))
      .send({ step: 6 })
      .expect(200);
    expect(step.body.data).toEqual({ onboardingStep: 6, onboardingCompleted: true });
  });

  it("dashboard reflects completion and aggregates jobs/chat/notifications/earnings", async () => {
    const res = await api().get("/api/v1/creators/me/dashboard").set(bearer(token)).expect(200);
    expect(res.body.data).toMatchObject({
      completionPercent: 95,
      missingItems: [{ key: "verified", section: "verification" }],
      verificationStatus: "NONE",
      status: "ACTIVE",
      // No jobs/contracts/messages/notifications exist yet for this fresh creator, so every
      // aggregated section is legitimately empty - this is the real DashboardService, not the
      // old placeholder (which had a different, flatter shape: profileViews/earnings.totalPaise).
      stats: {
        profileViews30d: 0,
        profileViewsChangePercent: null,
        applicationsSent: 0,
        activeJobs: 0,
        earningsThisMonthPaise: 0,
      },
      jobsForYou: [],
      pendingActions: [],
      recentMessages: [],
      recentNotifications: [],
    });
  });

  it("saves the portfolio hero/about fields", async () => {
    const res = await api()
      .patch("/api/v1/creators/me/portfolio-profile")
      .set(bearer(token))
      .send({
        headline: "Gurugram food creator · Hindi + English",
        availability: "BUSY",
        availableFrom: "2027-01-10",
        workModes: ["REMOTE", "TRAVEL", "REMOTE"],
        audience: {
          topCities: ["Gurugram", "Delhi"],
          ageRange: "18–24",
          genderSplit: { female: 62 },
        },
      })
      .expect(200);
    expect(res.body.data).toMatchObject({
      headline: "Gurugram food creator · Hindi + English",
      availability: "BUSY",
      availableFrom: "2027-01-10",
      workModes: ["REMOTE", "TRAVEL"],
      audience: { topCities: ["Gurugram", "Delhi"], ageRange: "18–24" },
    });
    await api()
      .patch("/api/v1/creators/me/portfolio-profile")
      .set(bearer(token))
      .send({ headline: "x".repeat(81) })
      .expect(422);
    // Back to open: the date is cleared with it.
    const open = await api()
      .patch("/api/v1/creators/me/portfolio-profile")
      .set(bearer(token))
      .send({ availability: "OPEN" })
      .expect(200);
    expect(open.body.data).toMatchObject({ availability: "OPEN", availableFrom: null });
  });

  it("public profile renders and hides private data", async () => {
    const res = await api().get(`/api/v1/public/creators/${username.toUpperCase()}`).expect(200);
    const pub = res.body.data;
    expect(pub).toMatchObject({
      username,
      displayName: "Riya Sharma",
      city: { name: "Gurugram", state: "Haryana" },
      isVerified: false,
      totalFollowers: 62_400,
      headline: "Gurugram food creator · Hindi + English",
      availability: "OPEN",
      workModes: ["REMOTE", "TRAVEL"],
      rates: [
        { deliverable: "INSTA_REEL", label: "Instagram Reel", pricePaise: 250000 },
        { deliverable: "CUSTOM", label: "Restaurant review", pricePaise: 500000 },
      ],
    });
    expect(pub.avatarUrl).toMatch(/\.webp$/);
    expect(pub.samples).toHaveLength(3);
    const json = JSON.stringify(pub);
    for (const secret of ["riya@okhdfc", "ABCDE", "1998-05-01", "+91"]) {
      expect(json).not.toContain(secret);
    }
    // The profile cuid is public exactly once, as inviteId (what a business invites with).
    expect(pub.inviteId).toBe(creatorId);
    expect(json.split(creatorId)).toHaveLength(2);
    await api().get("/api/v1/public/creators/nobody-here").expect(404);
  });

  it("public portfolio follows saved order and visibility and knows its owner", async () => {
    await api()
      .post("/api/v1/creators/me/experience")
      .set(bearer(token))
      .send({
        title: "Campaign face",
        organisation: "Chai Point",
        type: "BRAND_COLLAB",
        startDate: "2024-03-01",
        isCurrent: true,
      })
      .expect(201);
    await api()
      .put("/api/v1/creators/me/portfolio")
      .set(bearer(token))
      .send({
        sections: [
          { key: "experience", visible: true },
          { key: "work", visible: false },
          { key: "social", visible: true },
        ],
        showFollowerCounts: false,
        themeAccent: "success",
      })
      .expect(200);

    const anon = await api().get(`/api/v1/public/creators/${username}`).expect(200);
    // experience first (saved order), work hidden, the rest appended in default order.
    expect(anon.body.data.sections).toEqual(["experience", "social", "about", "rates"]);
    expect(anon.body.data.experience).toEqual([
      expect.objectContaining({
        title: "Campaign face",
        organisation: "Chai Point",
        isCurrent: true,
      }),
    ]);
    expect(anon.body.data.settings).toEqual({ showFollowerCounts: false, themeAccent: "success" });

    const self = await api()
      .get(`/api/v1/public/creators/${username}`)
      .set(bearer(token))
      .expect(200);
    expect(self.body.data.viewer).toMatchObject({ isSelf: true, role: "creator" });

    const other = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const asOther = await api()
      .get(`/api/v1/public/creators/${username}`)
      .set(bearer(other))
      .expect(200);
    expect(asOther.body.data.viewer).toEqual({
      isSelf: false,
      role: "creator",
      connectionStatus: "none",
      canMessage: false,
    });
    for (const secret of ["riya@okhdfc", "ABCDE", "1998-05-01", "+91"]) {
      expect(JSON.stringify(asOther.body.data)).not.toContain(secret);
    }
    expect(JSON.stringify(asOther.body.data).split(creatorId)).toHaveLength(2);
  });

  it("verification request → admin approves → verified badge", async () => {
    // creator submits screenshots
    const shot = await uploadImage(app, token, "VERIFICATION");
    await waitForMedia(app, token, shot);
    const req = await api()
      .post("/api/v1/creators/me/verification")
      .set(bearer(token))
      .send({ screenshotMediaIds: [shot], note: "Insights screenshot" })
      .expect(201);
    expect(req.body.data).toMatchObject({
      status: "PENDING",
      screenshots: [{ id: shot, url: null }],
    });
    const again = await api()
      .post("/api/v1/creators/me/verification")
      .set(bearer(token))
      .send({ screenshotMediaIds: [shot] })
      .expect(409);
    expect(again.body.error.code).toBe("VERIFICATION_ALREADY_PENDING");

    // admin
    const adminPhone = await testPhone(app);
    await seedAdmin(prisma, adminPhone);
    adminToken = (await login(app, adminPhone)).accessToken;

    // creators cannot use admin routes
    await api().get("/api/v1/admin/creators").set(bearer(token)).expect(403);

    const list = await api()
      .get("/api/v1/admin/creators?verification=PENDING&limit=50")
      .set(bearer(adminToken))
      .expect(200);
    expect(list.body.data.map((c: { id: string }) => c.id)).toContain(creatorId);
    expect(list.body.meta).toMatchObject({ page: 1, limit: 50 });
    const search = await api()
      .get(`/api/v1/admin/creators?q=${username}`)
      .set(bearer(adminToken))
      .expect(200);
    expect(search.body.data[0]).toMatchObject({
      id: creatorId,
      phone: expect.stringMatching(/^\+91/),
    });

    const detail = await api()
      .get(`/api/v1/admin/creators/${creatorId}`)
      .set(bearer(adminToken))
      .expect(200);
    const signed = detail.body.data.verificationRequests[0].screenshotUrls[0] as string;
    expect(signed).toContain("X-Amz-Signature");
    expect((await fetch(signed)).status).toBe(200);

    await api()
      .patch(`/api/v1/admin/creators/${creatorId}/verification`)
      .set(bearer(adminToken))
      .send({ action: "REJECT" })
      .expect(422);
    const approved = await api()
      .patch(`/api/v1/admin/creators/${creatorId}/verification`)
      .set(bearer(adminToken))
      .send({ action: "APPROVE" })
      .expect(200);
    expect(approved.body.data).toMatchObject({
      verificationStatus: "VERIFIED",
      completionPercent: 100,
    });

    // public cache was invalidated → badge visible right away
    const pub = await api().get(`/api/v1/public/creators/${username}`).expect(200);
    expect(pub.body.data.isVerified).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: { action: "creator.verification_approved", entityId: creatorId },
    });
    expect(audit).not.toBeNull();
  });

  it("admin can suspend (profile goes private) and re-activate", async () => {
    await api()
      .patch(`/api/v1/admin/creators/${creatorId}/status`)
      .set(bearer(adminToken))
      .send({ status: "SUSPENDED", reason: "Fake followers report" })
      .expect(200);
    await api().get(`/api/v1/public/creators/${username}`).expect(404);

    const back = await api()
      .patch(`/api/v1/admin/creators/${creatorId}/status`)
      .set(bearer(adminToken))
      .send({ status: "ACTIVE", reason: "Cleared after review" })
      .expect(200);
    expect(back.body.data.status).toBe("ACTIVE");
    await api().get(`/api/v1/public/creators/${username}`).expect(200);
  });

  it("username can change once after onboarding, then waits 30 days", async () => {
    await api()
      .put("/api/v1/creators/me/username")
      .set(bearer(token))
      .send({ username: `${username}x` })
      .expect(200);
    const soon = await api()
      .put("/api/v1/creators/me/username")
      .set(bearer(token))
      .send({ username: `${username}y` })
      .expect(429);
    expect(soon.body.error).toMatchObject({
      code: "USERNAME_CHANGE_TOO_SOON",
      details: { availableAt: expect.any(String) },
    });
    // the old URL stops working, the new one works
    await api().get(`/api/v1/public/creators/${username}`).expect(404);
    await api().get(`/api/v1/public/creators/${username}x`).expect(200);
  });

  it("a BUSINESS user gets 403 on creator routes", async () => {
    const business = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const res = await api().get("/api/v1/creators/me").set(bearer(business)).expect(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });
});
