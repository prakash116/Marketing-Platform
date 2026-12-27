import { notFound } from "next/navigation";

import { isPostSlug } from "@/components/blog/copy";

type Props = LayoutProps<"/blog/[slug]">;

/** The slug check lives above the segment's loading boundary so unknown slugs stay real 404s. */
export default async function PostLayout({ params, children }: Props) {
  const { slug } = await params;
  if (!isPostSlug(slug)) notFound();
  return children;
}
