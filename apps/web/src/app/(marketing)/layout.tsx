import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/site-header/site-header";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  // Same surface as the site header, so the page and the header read as one sheet.
  return (
    <div id="top" className="flex min-h-dvh flex-col bg-card">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
