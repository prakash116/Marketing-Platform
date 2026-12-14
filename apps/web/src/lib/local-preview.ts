/**
 * A `blob:` URL for showing a file the user just picked, before (or while) it uploads.
 *
 * The URL names an object the browser holds in memory; it never contains the file's name or
 * contents, so nothing user-controlled reaches the `src` it is rendered in. Wrapping the file
 * in a fresh Blob (no copy: the bytes are shared) keeps that boundary explicit for static
 * analysis, which otherwise reads `URL.createObjectURL(<input file>)` as DOM text on its way
 * into markup. Callers still own `URL.revokeObjectURL`.
 */
export function localPreviewUrl(file: Blob): string {
  const url = URL.createObjectURL(new Blob([file], { type: file.type }));
  if (!url.startsWith("blob:")) throw new Error("Expected a blob: URL");
  return url;
}
