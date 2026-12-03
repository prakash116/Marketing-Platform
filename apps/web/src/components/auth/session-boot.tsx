"use client";

import { useEffect, useRef } from "react";

import { bootstrapSession } from "@/lib/auth/session";

/**
 * Fires the cold-boot session refresh once per page load (see
 * `lib/auth/session.ts#bootstrapSession`). Renders nothing — mounted once
 * near the root in `app/providers.tsx` so every route benefits without each
 * page having to remember to call it.
 */
export function SessionBoot(): null {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void bootstrapSession();
  }, []);

  return null;
}
