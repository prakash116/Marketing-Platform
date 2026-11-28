import { headers } from "next/headers";

import { BRAND_NAME } from "@/config/brand";

import { fontVariables } from "./fonts";
import { Providers } from "./providers";

import type { Metadata, Viewport } from "next";
import "./globals.css";

/**
 * Every route renders per request.
 *
 * This is required by the nonce-based CSP in `src/proxy.ts`: Next.js injects the
 * script nonce during server rendering, so a prerendered page would ship script
 * tags with no nonce and `'strict-dynamic'` would then block all of them — the
 * app would not hydrate at all. See docs/security.md for the trade-off and for
 * the hash-based (SRI) alternative that keeps pages static.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: BRAND_NAME,
    template: `%s · ${BRAND_NAME}`,
  },
  description: "Campaigns, audiences and analytics in one place.",
  applicationName: BRAND_NAME,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Minted per request by src/proxy.ts. Next.js nonces its own scripts
  // automatically; this is for the one inline script it does not control.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    // suppressHydrationWarning: next-themes sets the `class` attribute before hydration.
    <html lang="en" className={`${fontVariables} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  );
}
