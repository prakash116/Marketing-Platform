import { AuthShell } from "@/components/auth/auth-shell";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create your free account",
};

export default function SignupPage() {
  return <AuthShell variant="signup" />;
}
