import { BusinessShell } from "@/components/business-shell/business-shell";

export default function BusinessLayout({ children }: LayoutProps<"/business">) {
  return <BusinessShell>{children}</BusinessShell>;
}
