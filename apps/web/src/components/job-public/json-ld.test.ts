import { describe, expect, it } from "vitest";

import { jobPostingJsonLd } from "./json-ld";

import type { PublicJobDetail } from "@aurevia/shared";

const job = {
  id: "cjob1",
  slug: "cjob1-reel",
  title: "Reel </script><script>alert(1)</script>",
  description: "Brief with <b>markup</b>",
  business: {
    name: "Spice",
    slug: "spice",
    logoUrl: null,
    isVerified: true,
    city: null,
    rating: null,
  },
  city: null,
  budgetMinPaise: 150_000,
  budgetMaxPaise: 300_000,
  applyBy: "2026-12-25T00:00:00.000Z",
  createdAt: "2026-12-10T00:00:00.000Z",
} as unknown as PublicJobDetail;

describe("jobPostingJsonLd", () => {
  it("never lets job text close the script tag", () => {
    const body = jobPostingJsonLd(job, "https://aurevia.in");
    expect(body).not.toContain("<");
    expect(JSON.parse(body).title).toBe(job.title);
  });

  it("describes a remote job with pay in rupees and links the business page", () => {
    const data = JSON.parse(jobPostingJsonLd(job, "https://aurevia.in"));
    expect(data).toMatchObject({
      "@type": "JobPosting",
      url: "https://aurevia.in/jobs/cjob1-reel",
      validThrough: "2026-12-25T00:00:00.000Z",
      jobLocationType: "TELECOMMUTE",
      hiringOrganization: { name: "Spice", sameAs: "https://aurevia.in/b/spice" },
      baseSalary: { currency: "INR", value: { minValue: 1500, maxValue: 3000 } },
    });
  });
});
