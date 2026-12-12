/** Creator-side strings for contract progress updates (T24). */
export const postUpdateCopy = {
  title: "Progress updates",
  hint: "Keep the business in the loop: a quick note (and a photo or two) while you work.",
  label: "Post an update",
  placeholder: "e.g. Shot the first two dishes today, editing tomorrow.",
  required: "Write a short note first.",
  addImage: (n: number, max: number) => (n ? `Add image (${n}/${max})` : "Add image"),
  imageAlt: (n: number) => `Attached image ${n}`,
  removeImage: (n: number) => `Remove image ${n}`,
  post: "Post update",
  posted: "Update posted. The business has been notified.",
  failed: "Could not post that update. Please try again.",
  none: "No updates yet.",
  updateImageAlt: (n: number) => `Update image ${n}`,
  deliveryImageAlt: (n: number) => `Delivered image ${n}`,
  processing: "Processing…",
  brief: "Brief",
};
