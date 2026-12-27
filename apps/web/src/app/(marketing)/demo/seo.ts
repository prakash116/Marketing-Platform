import { demoCopy as copy } from "@/components/demo/copy";
import { BRAND_NAME } from "@/config/brand";
import { env } from "@/config/env";

/** ContactPage: the demo request is how a business first talks to us. */
export function demoJsonLd() {
  const origin = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: copy.metaTitle,
    description: copy.metaDescription,
    url: `${origin}/demo`,
    about: { "@type": "Organization", name: BRAND_NAME, url: origin, areaServed: "IN" },
  };
}
