import { notFound } from "next/navigation";

/**
 * The spec keeps "Portfolio" reachable (a stray link, a bookmark) but the
 * samples editor itself is out of scope for this build — see
 * docs/creator-dashboard-audit.md. No nav item links here on purpose.
 */
export default function PortfolioPage() {
  notFound();
}
