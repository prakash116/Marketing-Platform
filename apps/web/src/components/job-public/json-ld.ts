import type { PublicJobDetail } from "@aurevia/shared";

/** schema.org JobPosting (Google job search). Pay is per project, so no unitText. */
function jobPostingData(job: PublicJobDetail, appUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: job.createdAt,
    validThrough: job.applyBy,
    employmentType: "CONTRACTOR",
    directApply: true,
    url: `${appUrl}/jobs/${job.slug}`,
    hiringOrganization: {
      "@type": "Organization",
      name: job.business.name,
      ...(job.business.slug ? { sameAs: `${appUrl}/b/${job.business.slug}` } : {}),
      ...(job.business.logoUrl ? { logo: job.business.logoUrl } : {}),
    },
    ...(job.city
      ? {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: job.city.name,
              addressRegion: job.city.state,
              addressCountry: "IN",
            },
          },
        }
      : {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "India" },
        }),
    baseSalary: {
      "@type": "MonetaryAmount",
      currency: "INR",
      value: {
        "@type": "QuantitativeValue",
        minValue: job.budgetMinPaise / 100,
        maxValue: job.budgetMaxPaise / 100,
      },
    },
  };
}

/**
 * The JobPosting as a `<script type="application/ld+json">` body. Every `<` is escaped, so text
 * in the title or brief can never close the script tag.
 */
export function jobPostingJsonLd(job: PublicJobDetail, appUrl: string): string {
  return JSON.stringify(jobPostingData(job, appUrl)).replace(/</g, "\\u003c");
}
