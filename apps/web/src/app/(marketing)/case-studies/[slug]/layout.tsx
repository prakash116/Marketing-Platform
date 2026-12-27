import { notFound } from "next/navigation";

import { isCaseSlug } from "@/components/case-studies/copy";

type Props = LayoutProps<"/case-studies/[slug]">;

/** The slug check lives above the segment's loading boundary so unknown slugs stay real 404s. */
export default async function CaseStudyLayout({ params, children }: Props) {
  const { slug } = await params;
  if (!isCaseSlug(slug)) notFound();
  return children;
}
