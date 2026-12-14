import { apiPath } from "@aurevia/shared";

import { jobsBoardCopy as copy } from "@/components/jobs-board/copy";
import { JobBoard } from "@/components/jobs-board/job-board";
import { env } from "@/config/env";
import { serverEnv } from "@/config/server-env";
import { type JobBoardPage } from "@/lib/api/public-jobs";
import { parseJobBoardParams, toJobBoardApiQuery, toJobBoardParams } from "@/lib/job-board-params";

import type { Metadata } from "next";

type Props = PageProps<"/jobs">;

const EMPTY_PAGE: JobBoardPage = {
  data: [],
  meta: { limit: 0, nextCursor: null, hasMore: false, total: 0 },
};

/** First page of the board, server-side (SEO). A failed fetch renders the empty board. */
async function getFirstPage(query: string): Promise<JobBoardPage> {
  try {
    const response = await fetch(
      `${serverEnv.API_INTERNAL_URL}${apiPath("/public/jobs")}?${query}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    return response.ok ? ((await response.json()) as JobBoardPage) : EMPTY_PAGE;
  } catch {
    return EMPTY_PAGE;
  }
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseJobBoardParams(await searchParams);
  const query = toJobBoardParams(filters).toString();
  const url = `${env.NEXT_PUBLIC_APP_URL}/jobs`;
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    // Filtered and searched variants all point at the board itself.
    alternates: { canonical: url },
    robots: query ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", title: copy.metaTitle, description: copy.metaDescription, url },
  };
}

export default async function JobsBoardPage({ searchParams }: Props) {
  const filters = parseJobBoardParams(await searchParams);
  const firstPage = await getFirstPage(toJobBoardApiQuery(filters));

  return (
    <main className="flex-1 bg-background">
      <section className="border-b border-border bg-linear-to-b from-primary-soft/60 to-background">
        <div className="mx-auto max-w-320 px-4 pt-12 pb-8 sm:pt-16 lg:px-8">
          <p className="text-xs font-bold tracking-[0.15em] text-primary uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {copy.title}
          </h1>
          <p className="mt-3 max-w-xl text-[16px] leading-7 text-text-secondary">{copy.intro}</p>
        </div>
      </section>
      <div className="mx-auto max-w-320 px-4 py-8 lg:px-8">
        <JobBoard filters={filters} initialPage={firstPage} />
      </div>
    </main>
  );
}
