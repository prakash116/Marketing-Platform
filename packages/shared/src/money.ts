const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format an amount stored as integer paise into Indian Rupees, e.g. 12345678 → "₹1,23,456.78".
 * Works with `bigint` without losing precision. Floats are rejected on purpose.
 */
export function formatINR(paise: number | bigint): string {
  if (typeof paise === "number" && !Number.isSafeInteger(paise)) {
    throw new RangeError("formatINR expects an integer amount in paise");
  }
  const value = BigInt(paise);
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const rupees = abs / 100n;
  const rest = (abs % 100n).toString().padStart(2, "0");
  // Intl.NumberFormat accepts exact decimal strings (ES2023), so no float rounding happens.
  const decimal = `${negative ? "-" : ""}${rupees}.${rest}` as `${number}`;
  return inrFormatter.format(decimal);
}

/** Convert rupees (as entered by a human) to integer paise. */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** Like `formatINR`, but whole-rupee amounts drop the ".00" (₹40,000); paise are kept otherwise. */
export function formatINRCompact(paise: number | bigint): string {
  return formatINR(paise).replace(/.00$/, "");
}
