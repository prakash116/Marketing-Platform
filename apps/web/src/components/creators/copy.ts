/** User-facing strings for creator cards (business search, dashboard recommendations). */
export const creatorCardCopy = {
  verified: "Verified",
  followers: (n: string) => `${n} followers`,
  from: (price: string) => `From ${price}`,
  noRates: "Rates on request",
  noRating: "New",
  ratingLabel: (avg: string, count: number) =>
    `Rated ${avg} out of 5 from ${count} review${count === 1 ? "" : "s"}`,
  availability: {
    OPEN: "Available",
    BUSY: "Busy",
    NOT_AVAILABLE: "Not available",
  },
  unnamed: "Creator",
};
