import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import type { ApiSuccess, MediaPurpose, MediaView, PresignMediaResponse } from "@aurevia/shared";

const POLL_INTERVAL_MS = 700;
const POLL_TIMEOUT_MS = 20_000;

async function pollUntilReady(mediaId: string): Promise<MediaView> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  for (;;) {
    const response = await api<ApiSuccess<MediaView>>(`/media/${mediaId}`, { auth: true });
    if (response.data.status === "READY" || response.data.status === "FAILED") {
      return response.data;
    }
    if (Date.now() > deadline) throw new Error("Upload is taking longer than expected.");
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

/**
 * presign -> PUT the file straight to S3/MinIO with the returned headers ->
 * complete -> poll until the WebP processing worker marks it READY. One
 * mutation call from the caller's point of view; used by the avatar upload
 * in onboarding and the verification screenshot upload.
 */
export function useImageUpload() {
  return useMutation({
    mutationFn: async ({ file, purpose }: { file: File; purpose: MediaPurpose }) => {
      const presign = await api<ApiSuccess<PresignMediaResponse>>("/media/presign", {
        method: "POST",
        auth: true,
        body: { purpose, contentType: file.type, sizeBytes: file.size },
      });

      const put = await fetch(presign.data.uploadUrl, {
        method: "PUT",
        headers: presign.data.headers,
        body: file,
      });
      if (!put.ok) throw new Error("Upload failed. Please try again.");

      await api<ApiSuccess<null>>(`/media/${presign.data.mediaId}/complete`, {
        method: "POST",
        auth: true,
      });

      const media = await pollUntilReady(presign.data.mediaId);
      if (media.status === "FAILED") throw new Error("That image could not be processed.");
      return media;
    },
  });
}
