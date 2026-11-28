/** Everything is stored in UTC. These helpers only format for display in India. */
export const APP_TIMEZONE = "Asia/Kolkata";

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: APP_TIMEZONE,
  dateStyle: "medium",
  timeStyle: "short",
});
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: APP_TIMEZONE,
  dateStyle: "medium",
});
const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

type DateInput = Date | string | number;

/** e.g. "28 Nov 2026, 6:30 pm" in IST. */
export function formatIST(date: DateInput): string {
  return dateTimeFormatter.format(new Date(date));
}

/** e.g. "28 Nov 2026" in IST. */
export function formatISTDate(date: DateInput): string {
  return dateFormatter.format(new Date(date));
}

/** Calendar date in IST as `YYYY-MM-DD` (useful for invoices and daily buckets). */
export function toISTDateString(date: DateInput): string {
  return isoDateFormatter.format(new Date(date));
}
