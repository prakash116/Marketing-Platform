import { getLookups, getPublicStats } from "@/lib/api/landing";

import { whatsappHref } from "./final-cta";
import { industryCards } from "./industries-section";
import { footerStats, SiteFooterView } from "./site-footer-view";

/** Data-loading shell: the live counts and industry links are optional extras. */
export async function SiteFooter() {
  const [stats, lookups] = await Promise.all([getPublicStats(), getLookups()]);
  return (
    <SiteFooterView
      stats={footerStats(stats)}
      industries={industryCards(lookups)}
      whatsapp={whatsappHref()}
    />
  );
}
