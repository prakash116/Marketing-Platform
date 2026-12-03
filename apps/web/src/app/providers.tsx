"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

import { SessionBoot } from "@/components/auth/session-boot";
import { MotionProvider } from "@/components/motion/motion-provider";
import { AnalyticsProvider } from "@/lib/analytics/posthog-provider";
import { getQueryClient } from "@/lib/query-client";

import type { ReactNode } from "react";

export function Providers({ children, nonce }: { children: ReactNode; nonce?: string }) {
  // getQueryClient() returns a stable singleton in the browser; no useState needed.
  const queryClient = getQueryClient();

  return (
    // next-themes injects an inline script that sets the theme class before
    // paint. Without the nonce the CSP blocks it and the page flashes the
    // wrong theme on every load.
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      <QueryClientProvider client={queryClient}>
        <AnalyticsProvider>
          <MotionProvider>
            <SessionBoot />
            {children}
            <Toaster
              position="top-right"
              closeButton
              richColors
              toastOptions={{ className: "animate-toast-in font-sans" }}
            />
          </MotionProvider>
        </AnalyticsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
