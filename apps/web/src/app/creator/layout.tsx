import { CreatorShell } from "@/components/creator-shell/creator-shell";

export default function CreatorLayout({ children }: LayoutProps<"/creator">) {
  return <CreatorShell>{children}</CreatorShell>;
}
