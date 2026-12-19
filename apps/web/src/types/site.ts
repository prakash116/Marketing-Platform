/**
 * Shapes of the public-site data the backend will return.
 *
 * Until the API exists, `src/db/site-header.ts` holds the record in exactly this shape and
 * `src/lib/api/site.ts` reads it. Everything here must stay JSON-serialisable:
 * icons are lucide names (kebab-case, e.g. "message-circle") resolved on the
 * frontend by `getIcon()`, and hrefs are plain strings.
 */

export interface SiteLink {
  title: string;
  href: string;
  description?: string;
  /** Lucide icon name, e.g. "message-circle". Unknown names render no icon. */
  icon?: string;
}

export interface SiteCta {
  title: string;
  href: string;
}

export interface SiteNavMenu {
  kind: "menu";
  id: string;
  title: string;
  items: SiteLink[];
  /** Fill the mega-menu grid column by column (3 per column). */
  columnMajor?: boolean;
  /** Below 1280px the About link and the theme toggle move into this menu. */
  holdsAbout?: boolean;
  footer: { text: string; cta: SiteCta };
  promo: { icon: string; title: string; description: string; cta: SiteCta };
}

export interface SiteNavLink {
  kind: "link";
  title: string;
  href: string;
  /**
   * Prefetch only conversion paths (Signup, later Pricing), and only routes that
   * exist: prefetching a missing page logs a 404 (db.test.ts checks this).
   */
  prefetch?: boolean;
}

export type SiteNavItem = SiteNavLink | SiteNavMenu;

/** `GET /site/header` */
export interface SiteHeaderData {
  nav: SiteNavItem[];
  /** Top-level link from 1280px; below that it moves into the `holdsAbout` menu. */
  about: SiteLink;
  /** wa.me link for "Chat on WhatsApp". */
  whatsappUrl: string;
}
