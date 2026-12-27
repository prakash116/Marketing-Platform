import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { BlogArticle, postJsonLd } from "@/components/blog/blog";
import { POST_SLUGS, blogCopy as copy, isPostSlug } from "@/components/blog/copy";
import { FinalCta } from "@/components/landing/final-cta";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

import type { Metadata } from "next";

type Props = PageProps<"/blog/[slug]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return POST_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isPostSlug(slug)) return {};
  const p = copy.posts[slug];
  const url = `${env.NEXT_PUBLIC_APP_URL}/blog/${slug}`;
  return {
    title: { absolute: `${p.title} · ${BRAND_NAME}` },
    description: p.description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "article",
      siteName: BRAND_NAME,
      locale: "en_IN",
      url,
      title: p.title,
      description: p.description,
      publishedTime: p.date,
    },
  };
}

/** `/blog/<slug>` — one guide. */
export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  if (!isPostSlug(slug)) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return (
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Structured data only: never executed, and every value comes from our own copy/env.
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(postJsonLd(slug, origin)) }}
      />
      <RevealObserver />
      <BlogArticle slug={slug} />
      <FinalCta />
    </main>
  );
}
