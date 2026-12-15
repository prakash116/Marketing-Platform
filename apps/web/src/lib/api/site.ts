import { siteHeaderRecord } from "@/db/site-header";
import type { SiteHeaderData } from "@/types/site";

/**
 * Public-site content. Components call only these functions, so switching to
 * the real API means changing the body of each function, nothing else:
 *
 *   return api<SiteHeaderData>("/site/header");
 *
 * These records are static placeholders. When the real API is connected,
 * add cache policies appropriate to the deployment target.
 */

export async function getSiteHeader(): Promise<SiteHeaderData> {
  // TODO: return api<SiteHeaderData>("/site/header") once the endpoint exists.
  return siteHeaderRecord;
}
