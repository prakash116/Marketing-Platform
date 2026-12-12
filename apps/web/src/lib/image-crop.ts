/**
 * Pure maths for the crop dialog. The image is scaled to cover the frame (`zoom` 1), then
 * zoomed and panned by an offset in frame pixels. Offsets are clamped so the image always
 * covers the frame: the user can never crop "outside" the picture.
 */

export interface Size {
  width: number;
  height: number;
}

export interface CropState {
  zoom: number;
  x: number;
  y: number;
}

export const CROP_ZOOM = { min: 1, max: 3, step: 0.05 } as const;

/** Output sizes match the server pipeline (COVER 1600×600 cover-fit, LOGO 256×256 at 2×). */
export const CROP_PRESETS = {
  logo: { aspect: 1, output: { width: 512, height: 512 }, type: "image/png" },
  cover: { aspect: 8 / 3, output: { width: 1600, height: 600 }, type: "image/jpeg" },
} as const;
export type CropPreset = keyof typeof CROP_PRESETS;

/** Scale at which the image exactly covers the frame. */
export function coverScale(image: Size, frame: Size): number {
  return Math.max(frame.width / image.width, frame.height / image.height);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keep zoom in range and the frame fully covered. */
export function clampCrop(state: CropState, image: Size, frame: Size): CropState {
  const zoom = clamp(state.zoom, CROP_ZOOM.min, CROP_ZOOM.max);
  const scale = coverScale(image, frame) * zoom;
  const maxX = Math.max(0, (image.width * scale - frame.width) / 2);
  const maxY = Math.max(0, (image.height * scale - frame.height) / 2);
  return { zoom, x: clamp(state.x, -maxX, maxX), y: clamp(state.y, -maxY, maxY) };
}

/** Source rectangle (in image pixels) visible in the frame. */
export function cropRect(
  state: CropState,
  image: Size,
  frame: Size,
): { sx: number; sy: number; sw: number; sh: number } {
  const { zoom, x, y } = clampCrop(state, image, frame);
  const scale = coverScale(image, frame) * zoom;
  const left = (frame.width - image.width * scale) / 2 + x;
  const top = (frame.height - image.height * scale) / 2 + y;
  return {
    sx: -left / scale,
    sy: -top / scale,
    sw: frame.width / scale,
    sh: frame.height / scale,
  };
}

/** Draw the cropped area to a canvas of the preset's output size and encode it. */
export async function renderCrop(
  image: HTMLImageElement,
  state: CropState,
  frame: Size,
  preset: CropPreset,
  fileName: string,
): Promise<File> {
  const { output, type } = CROP_PRESETS[preset];
  const canvas = document.createElement("canvas");
  canvas.width = output.width;
  canvas.height = output.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  const { sx, sy, sw, sh } = cropRect(
    state,
    { width: image.naturalWidth, height: image.naturalHeight },
    frame,
  );
  context.imageSmoothingQuality = "high";
  context.drawImage(image, sx, sy, sw, sh, 0, 0, output.width, output.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  if (!blob) throw new Error("Could not encode the image");
  const base = fileName.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${base}.${type === "image/png" ? "png" : "jpg"}`, { type });
}
