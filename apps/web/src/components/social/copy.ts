/**
 * Every user-facing string on `/features/social`. English for now; Hindi later.
 *
 * Same promise as the WhatsApp page: we plan and publish, the pages stay the
 * customer's. Keep that in the ownership section and the FAQ — it is the first
 * thing a business asks an agency.
 */
export const socialCopy = {
  metaTitle: "Social media posts, planned and published · Aurevia",
  metaDescription:
    "One post, every channel. We plan the month, design the creatives and publish to Facebook, Instagram, YouTube and your Google profile — from your own accounts, in your name.",

  hero: {
    eyebrow: "Social publishing",
    title: "One post, every channel",
    accent: "every channel",
    intro:
      "We plan the month, design the creatives and publish to Facebook, Instagram, YouTube and your Google profile — resized correctly for each one, from your own accounts.",
    pills: [
      "Your pages, your accounts",
      "Facebook · Instagram · YouTube",
      "Hindi, English or Hinglish",
      "Festival calendar built in",
    ],
    primary: "Start free",
    secondary: "See what we handle",
  },

  calendar: {
    label: "An illustration of one month's posting plan",
    month: "October",
    weekdays: ["M", "T", "W", "T", "F", "S", "S"],
    legendLabel: "Planned for",
    legend: [
      { channel: "Instagram", tone: "ig" },
      { channel: "Facebook", tone: "fb" },
      { channel: "YouTube", tone: "yt" },
    ],
    // day → the channels posting that day. Everything else is a quiet day.
    plan: [
      { day: 2, tones: ["ig"] },
      { day: 4, tones: ["ig", "fb"] },
      { day: 7, tones: ["yt"] },
      { day: 9, tones: ["ig"] },
      { day: 11, tones: ["ig", "fb"] },
      { day: 14, tones: ["ig", "yt"] },
      { day: 16, tones: ["fb"] },
      { day: 18, tones: ["ig"] },
      { day: 20, tones: ["ig", "fb", "yt"] },
      { day: 23, tones: ["ig"] },
      { day: 25, tones: ["fb"] },
      { day: 28, tones: ["ig", "yt"] },
      { day: 30, tones: ["ig", "fb"] },
    ],
    highlightDay: 20,
    highlightLabel: "Diwali",
    footnote: "Festivals first, quiet days left quiet. You see the whole month before it starts.",
  },

  crops: {
    eyebrow: "One post, every channel",
    title: "Written once, then cut to fit",
    accent: "cut to fit",
    subtitle:
      "The same idea, resized properly for each place it lands — not one square stretched three ways.",
    caption: "Diwali gift boxes ready hain 🪔 Order aaj — delivery pure Delhi NCR me.",
    items: [
      { ratio: "9:16", use: "Reel and Story", where: "Instagram · Facebook" },
      { ratio: "1:1", use: "Feed post", where: "Instagram · Facebook" },
      { ratio: "16:9", use: "Short and cover", where: "YouTube · Google profile" },
    ],
    note: "Same words, same photo, three different crops — so nothing important gets cut off.",
  },

  ownership: {
    eyebrow: "Ownership",
    title: "The pages stay yours",
    accent: "yours",
    subtitle:
      "We plan and publish. The Facebook Page, the Instagram account and everything posted from them stay in your business name.",
    items: [
      {
        title: "Posted from your own accounts",
        text: "Every post goes out from your Page and your handle, never shared from an agency account. The followers, the reach and the comments all stay with you.",
      },
      {
        title: "Your media, your archive",
        text: "The photos, videos and captions we make are yours to keep and reuse anywhere — on your website, on a printed poster, in a WhatsApp broadcast.",
      },
      {
        title: "Access you can take back",
        text: "We are added as a partner on your pages through Meta's own settings, so we never see your password. Remove that access any time and everything published stays where it is.",
      },
    ],
  },

  handle: {
    eyebrow: "What we handle",
    title: "Everything between an idea and a published post",
    accent: "a published post",
    subtitle:
      "Planned a month ahead and approved by you before anything goes out. Nothing is posted on a whim.",
    items: [
      {
        title: "Content calendar",
        text: "A month planned in advance around your offers, your festivals and your quiet days, so nothing has to be thought up at the last minute.",
      },
      {
        title: "One post, every channel",
        text: "Written and designed once, then resized to 9:16, 1:1 and 16:9 so the same idea looks right as a Reel, a feed post and a Short.",
      },
      {
        title: "Captions that sound local",
        text: "Hindi, English or Hinglish, in the way your customers actually speak, with hashtags tied to your city and your trade instead of generic ones.",
      },
      {
        title: "Creatives and posters",
        text: "Product photos cleaned up, festival posters and offer cards — all in your own colours, fonts and logo, so the feed looks like one brand.",
      },
      {
        title: "Scheduled publishing",
        text: "Posts go out at the hours your customers are actually on their phones, not whenever someone in the shop remembers to post.",
      },
      {
        title: "Results you can read",
        text: "Reach, likes, comments, saves and which posts actually brought people in — one monthly report, written in plain words.",
      },
    ],
  },

  steps: {
    eyebrow: "How we start",
    title: "From an empty page to a month planned ahead",
    accent: "a month planned ahead",
    subtitle: "The first month is the slowest, because that is the month we learn your business.",
    items: [
      {
        title: "Brand call",
        text: "We look at what you sell, who buys it and what you have posted so far, then agree the look, the tone and how often you want to post.",
      },
      {
        title: "Access on your pages",
        text: "You add us as a partner on your Facebook Page and Instagram account from Meta's own settings. Ownership never moves, and no password is shared.",
      },
      {
        title: "First calendar",
        text: "We plan the month, write the captions and design every creative. You see the whole calendar and approve it before a single post goes out.",
      },
      {
        title: "Publish and adjust",
        text: "Posts go out on schedule. At the end of each month we read what worked and build the next plan around it.",
      },
    ],
    photo: {
      alt: "A shop owner photographing a plated dessert on her phone across the counter",
      caption: "Every month is planned and designed with you before it is published.",
    },
    note: "Nothing goes out without your approval. You see the whole month before it starts.",
  },

  faq: {
    eyebrow: "Questions",
    title: "What businesses ask us first",
    accent: "ask us first",
    subtitle: "The honest answers, including where the work is yours and not ours.",
    items: [
      {
        q: "Whose Facebook and Instagram accounts are these?",
        a: "Yours. We are added as a partner on your existing Page and account, and every post goes out from them. If you have no Page yet we will create it in your business name, with you as the owner.",
      },
      {
        q: "Do we have to give you our password?",
        a: "No. Meta has its own way of giving an agency access to a Page and an Instagram account without sharing a password, and that is what we use. You can see and remove that access yourself at any time.",
      },
      {
        q: "Who writes the captions and makes the posters?",
        a: "We do, in your brand colours and in the language your customers speak. You approve the whole month before anything is published, and you can ask for changes on any post.",
      },
      {
        q: "What if we do not like a post?",
        a: "Tell us before it goes out and we change it — that is what the approval step is for. If something is already live, we can take it down and replace it the same day.",
      },
      {
        q: "Can you use our own photos?",
        a: "Yes, and we prefer it. Real photos of your shop, your food or your work do better than stock. Send them on WhatsApp and we will clean them up, crop them and use them.",
      },
      {
        q: "What happens if we want to stop?",
        a: "Remove our partner access. The Page, the account, every post and all the media we made for you stay with you and keep working without us.",
      },
    ],
  },
} as const;
