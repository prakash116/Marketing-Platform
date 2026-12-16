import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/site-header/site-header";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
