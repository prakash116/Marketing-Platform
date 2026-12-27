import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import type { ApiSuccess, DemoRequestInput, DemoRequestReceipt } from "@aurevia/shared";

/** `POST /public/demo-requests`: the "Book a demo" form. No token; throttled server-side. */
export function useCreateDemoRequest() {
  return useMutation({
    mutationFn: (input: DemoRequestInput) =>
      api<ApiSuccess<DemoRequestReceipt>>("/public/demo-requests", { method: "POST", body: input }),
  });
}
