import {
  apiPath,
  type ApiSuccess,
  type PublicJobCard,
  type PublicJobDetail,
} from "@aurevia/shared";
import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

import { jobPageCopy as copy } from "@/components/job-public/copy";
import { JobActionCard, JobMobileBar } from "@/components/job-public/job-actions";
import {
  budgetText,
  JobBody,
  JobBusinessCard,
  JobHeader,
  SimilarJobs,
} from "@/components/job-public/job-details";
import { jobPostingJsonLd } from "@/components/job-public/json-ld";
import { ShareMenu } from "@/components/portfolio/share-menu";
import { env } from "@/config/env";
import { serverEnv } from "@/config/server-env";

import type { Metadata } from "next";

type Props = PageProps<"/jobs/[slug]">;

const publicJobUrl = (path: string) =>
  `${serverEnv.API_INTERNAL_URL}${apiPath(`/public/jobs/${path}`)}`;

/**
 * Public job page. Server-rendered without the visitor's token from `GET /public/jobs/:slug`
 * (only the public business card, never billing or contact data); `cache` shares the request
 * with the metadata. The Apply bar hydrates the visitor's state on the client, and that call
 * also counts the view, so the server fetch never inflates the stats.
 */
const getJob = cache(async (slug: string): Promise<PublicJobDetail | null> => {
  const response = await fetch(publicJobUrl(encodeURIComponent(slug)), {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Public job request failed (${response.status})`);
  return ((await response.json()) as ApiSuccess<PublicJobDetail>).data;
});

/** Best effort: the page renders without the strip if this fails. */
async function getSimilar(id: string): Promise<PublicJobCard[]> {
  try {
    const response = await fetch(publicJobUrl(`${id}/similar`), {
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok ? ((await response.json()) as ApiSuccess<PublicJobCard[]>).data : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) return { title: copy.notFoundTitle, robots: { index: false } };

  const url = `${env.NEXT_PUBLIC_APP_URL}/jobs/${job.slug}`;
  const title = `${job.title} · ${job.business.name}`;
  const description = copy.metaDescription(
    job.business.name,
    budgetText(job),
    job.city ? job.city.name : copy.remote,
  );
  const image = job.referenceFiles[0]?.url ?? job.business.logoUrl;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      images: image ? [{ url: image, alt: job.title }] : undefined,
    },
    twitter: {
      card: job.referenceFiles.length ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

export default async function PublicJobPage({ params }: Props) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();
  // `/jobs/<id>` or an old title in the URL: send everyone (and search engines) to one address.
  if (slug !== job.slug) permanentRedirect(`/jobs/${job.slug}`);

  const [similar, cookieStore] = await Promise.all([getSimilar(job.id), cookies()]);
  // Role hint only (a non-httpOnly UX cookie): lets the Apply bar render a placeholder.
  const roleHint = cookieStore.get("aurevia_role")?.value ?? null;
  const jsonLd = jobPostingJsonLd(job, env.NEXT_PUBLIC_APP_URL);

  return (
    <main className="flex-1 bg-background">
      {/* JSON-LD must be a raw script body (the Next.js-documented pattern); jobPostingJsonLd escapes every "<". */}
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <div className="mx-auto max-w-400 px-4 pt-4 pb-32 lg:w-[92%] lg:px-0 lg:pt-6 lg:pb-20">
        <JobHeader job={job} />
        <div className="mt-8 grid gap-10 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-12 lg:pt-10">
            <div className="lg:hidden">
              <ShareMenu
                url={`${env.NEXT_PUBLIC_APP_URL}/jobs/${job.slug}`}
                text={copy.actions.shareText(job.title)}
              />
            </div>
            <JobBody job={job} />
            <JobBusinessCard job={job} />
          </div>
          <aside className="hidden lg:block">
            {/* Pulled up over the band's bottom edge, then sticky as the brief scrolls. */}
            <div className="sticky top-24 lg:-mt-10">
              <JobActionCard job={job} roleHint={roleHint} />
            </div>
          </aside>
        </div>
        <div className="mt-16">
          <SimilarJobs jobs={similar} />
        </div>
      </div>
      <JobMobileBar job={job} roleHint={roleHint} />
    </main>
  );
}
