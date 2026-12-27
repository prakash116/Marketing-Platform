import { notFound } from "next/navigation";

import { isIndustrySlug } from "@/components/industries/industries";

type Props = LayoutProps<"/industries/[industry]">;

/**
 * The slug check lives here, above the segment's loading boundary, so an
 * unknown industry turns into a real 404 before any skeleton can flush a 200.
 * The index sits in its own `(index)` group for the same reason: its loading
 * file must not wrap this route.
 */
export default async function IndustryLayout({ params, children }: Props) {
  const { industry } = await params;
  if (!isIndustrySlug(industry)) notFound();
  return children;
}
