/** `{a: 1, b: undefined, c: false}` -> `"?a=1&c=false"`. Skips `undefined`/`null`/`""` so an
 *  unset filter never becomes a literal `"undefined"` in the URL. */
export function toQueryString(
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
