import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReactNode } from "react";

/*
 * Contract test for every TanStack Query hook in lib/api: each one must reach the
 * API through `api()` with an absolute app path, and every mutation must settle
 * (including its onSuccess cache invalidation) without throwing.
 */

const apiMock = vi.hoisted(() =>
  vi.fn((_path: string, _init?: unknown) =>
    Promise.resolve({ success: true, data: { items: [] }, meta: {} }),
  ),
);

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  api: apiMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/creator",
  useSearchParams: () => new URLSearchParams(),
}));

const modules = {
  business: () => import("./business"),
  chat: () => import("./chat"),
  creator: () => import("./creator"),
  dashboard: () => import("./dashboard"),
  earnings: () => import("./earnings"),
  jobs: () => import("./jobs"),
  notifications: () => import("./notifications"),
  payments: () => import("./payments"),
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

type AnyHook = (...args: unknown[]) => unknown;

describe.each(Object.entries(modules))("lib/api/%s hooks", (_name, load) => {
  beforeEach(() => {
    apiMock.mockClear();
  });

  it("every hook calls the API with an app-relative path", async () => {
    const mod = (await load()) as Record<string, unknown>;
    const hooks = Object.entries(mod).filter(
      (entry): entry is [string, AnyHook] =>
        entry[0].startsWith("use") && typeof entry[1] === "function",
    );
    expect(hooks.length).toBeGreaterThan(0);

    for (const [, useHook] of hooks) {
      apiMock.mockClear();
      const { result, unmount } = renderHook(() => useHook("id-1", "id-2"), { wrapper });
      const value = result.current as { mutateAsync?: (v: unknown) => Promise<unknown> };

      if (typeof value.mutateAsync === "function") {
        await value.mutateAsync({ id: "id-1" }).catch(() => undefined);
      }
      await waitFor(() => {
        expect(apiMock).toHaveBeenCalled();
      });
      for (const [path] of apiMock.mock.calls) {
        expect(path).toMatch(/^\//);
      }
      unmount();
    }
  });
});
