/**
 * Trim leading/trailing `char` without a regex. `/^-+|-+$/` is quadratic on long runs of the
 * same character (CodeQL js/polynomial-redos); a two-pointer scan is linear.
 */
export function trimChar(value: string, char: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === char) start += 1;
  while (end > start && value[end - 1] === char) end -= 1;
  return value.slice(start, end);
}
