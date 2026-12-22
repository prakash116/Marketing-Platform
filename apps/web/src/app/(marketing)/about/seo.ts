import { aboutCopy as copy } from "@/components/about/copy";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

/** AboutPage pointing at the Organization the landing page declares. */
export function aboutJsonLd() {
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: copy.metaTitle,
    description: copy.metaDescription,
    url: `${origin}/about`,
    about: { "@type": "Organization", name: BRAND_NAME, url: origin, areaServed: "IN" },
  };
}
