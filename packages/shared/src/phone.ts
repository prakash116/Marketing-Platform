/**
 * Indian mobile numbers.
 *
 * Two representations are in play and both belong here so they cannot drift:
 * - **national**: the 10 digits a user types, e.g. `9876543210`
 * - **E.164**: what the API and SMS provider accept, e.g. `+919876543210`
 *
 * Pure string helpers only: no DOM, no Node built-ins, so React Native can use them.
 */

export const INDIA_COUNTRY_CODE = "+91";

/** 10 digits starting with 6–9. Single source of truth for `indianPhoneSchema` too. */
export const INDIAN_MOBILE_NATIONAL = /^[6-9]\d{9}$/;

/** Keep digits only and cap at 10 (drops spaces, dashes and a pasted +91 / 0 prefix). */
export function toMobileDigits(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function isValidIndianMobile(digits: string): boolean {
  return INDIAN_MOBILE_NATIONAL.test(digits);
}

/** "9876543210" → "98765 43210" (partial input is formatted as it grows). */
export function formatIndianMobile(digits: string): string {
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

/** National digits → E.164, the form every API route expects. */
export function toE164(digits: string): string {
  return `${INDIA_COUNTRY_CODE}${digits}`;
}

/** E.164 → the 10 national digits, for display and for prefilling the input. */
export function fromE164(phone: string): string {
  return phone.startsWith(INDIA_COUNTRY_CODE) ? phone.slice(INDIA_COUNTRY_CODE.length) : phone;
}
