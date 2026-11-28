import { AuthShell } from "@/components/auth/auth-shell";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LoginPage() {
  return <AuthShell variant="login" />;
}
