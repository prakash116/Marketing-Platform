/** Every string on /blog. Four guides, written for the owner of a small shop, in plain words. */
export const POST_SLUGS = [
  "whatsapp-broadcast-people-do-not-block",
  "google-business-profile-in-an-afternoon",
  "festive-calendar-for-a-small-shop",
  "how-to-brief-a-local-creator",
] as const;
export type PostSlug = (typeof POST_SLUGS)[number];
export const isPostSlug = (s: string): s is PostSlug =>
  (POST_SLUGS as readonly string[]).includes(s);

export interface PostSection {
  heading: string;
  paragraphs: readonly string[];
  /** Optional bullet list under the paragraphs. */
  bullets?: readonly string[];
}

export const blogCopy = {
  index: {
    metaTitle: "Guides for local businesses · Aurevia blog",
    metaDescription:
      "Plain-words guides on WhatsApp broadcasts, Google Business Profile, festive calendars and briefing local creators. Written for the owner, not the agency.",
    hero: {
      eyebrow: "Blog",
      title: "Guides you can act on this week",
      accent: "this week",
      intro:
        "Short, specific, no jargon. Each one ends with something you can do before the shop closes today.",
    },
    featuredLabel: "Start here",
    latestLabel: "All guides",
    readMore: "Read the guide",
  },
  article: {
    byline: "By the Aurevia team",
    published: "Published",
    readTime: (min: number) => `${min} min read`,
    tocLabel: "In this guide",
    doTodayLabel: "Do this today",
    moreLabel: "More guides",
    allLabel: "All guides",
    tagsLabel: "Topics",
  },
  posts: {
    "whatsapp-broadcast-people-do-not-block": {
      title: "The WhatsApp broadcast people do not block",
      coverAlt:
        "Over a shopkeeper's shoulder: a phone showing a WhatsApp broadcast list with a few named lists, the shop shelves blurred behind",
      accent: "do not block",
      description:
        "How to build an opted-in list, what to write, how often to send, and the one line that keeps your number out of trouble.",
      tags: ["WhatsApp", "Retention"],
      date: "2026-12-15",
      readMinutes: 6,
      sections: [
        {
          heading: "Start with permission, not a list",
          paragraphs: [
            "Every broadcast that works starts with people who asked for it. A list bought from somewhere, or scraped from old invoices, gets your number reported within a week, and WhatsApp slows or stops a reported number no matter who is sending.",
            "Permission is easy to ask for at the counter. A small card by the till that says 'Our offers on WhatsApp: scan and reply YES' collects more real numbers in a month than any list you could buy, and every one of them wanted to hear from you.",
          ],
        },
        {
          heading: "Write like a person who works there",
          paragraphs: [
            "The messages that get replies read like they came from the shop, because they did. One idea, two or three sentences, a name at the bottom. 'Hi Asha, the kaju katli is fresh today, reply if you want a box kept aside. — Rohan' beats any banner with five offers on it.",
            "Avoid the words that look like spam to both the reader and the system: all capitals, a row of emoji, 'LIMITED TIME', a link in every message. If you need a link, send it only when someone replies.",
          ],
        },
        {
          heading: "Send less than you think",
          paragraphs: [
            "A shop that sends once a week is remembered. A shop that sends every day is muted. For most local businesses, two to four broadcasts a month is plenty: a new arrival, a reminder before a festival, a thank-you after.",
            "Watch two numbers after each send: how many replied, and how many left the list. If the second number climbs, the next message should be quieter or later, not louder.",
          ],
        },
        {
          heading: "Always leave the door open",
          paragraphs: [
            "End the first message to any new contact with how to stop: 'Reply STOP and we will not message again.' It costs you almost nobody, and it tells the people who stay that you respect their phone. It also keeps the number healthy with WhatsApp.",
          ],
          bullets: [
            "Put a QR card at the counter today and ask the next ten customers.",
            "Write one broadcast of three sentences, signed with a name.",
            "Send it to the list you have, with a STOP line, and count the replies.",
          ],
        },
      ],
    },
    "google-business-profile-in-an-afternoon": {
      title: "Your Google Business Profile, done properly in an afternoon",
      coverAlt:
        "A shop owner holding a phone up to photograph his own shopfront under a striped awning, the sign left blank",
      accent: "in an afternoon",
      description:
        "Verification in your own name, the fields most shops leave empty, which photos matter, and how to answer reviews without sounding like a bot.",
      tags: ["Google", "Local SEO"],
      date: "2026-12-08",
      readMinutes: 7,
      sections: [
        {
          heading: "Own it yourself",
          paragraphs: [
            "Before anything else, make sure the profile is verified under an email you control, not an agency's or a relative's old account. If someone else set it up years ago, go through the recovery flow now; it takes longer when you are in a hurry.",
            "Ownership matters because the profile outlives any helper. Whoever you work with later should be added as a manager, never made the owner.",
          ],
        },
        {
          heading: "Fill the fields nobody fills",
          paragraphs: [
            "Most profiles have a name, a pin and a phone number and nothing else. The fields that actually change what a searcher sees are further down: the services or menu, the attributes (women-led, wheelchair access, parking), the description, and the hours including special days.",
            "Write the description the way you would describe the shop to a neighbour. The first sentence should say what you sell and where you are. Keywords stuffed in a row do nothing good.",
          ],
        },
        {
          heading: "Photos: the shopfront first",
          paragraphs: [
            "Upload the outside of the shop as it looks from the road, in daylight. That one photo helps people find you more than any product shot. Then the inside, then the people, then the products, then anything else.",
            "Twenty honest phone photos beat three professional ones that look like every other shop. Add a few every month so the profile looks alive.",
          ],
        },
        {
          heading: "Answer every review, by name",
          paragraphs: [
            "Reply to every review within a day or two, including the good ones. Use the reviewer's first name and mention something specific from what they wrote. For a bad review, apologise plainly, say what you will do, and move the conversation to a phone call. Never argue in public and never ask for a review to be taken down unless it is clearly fake.",
            "Do not buy reviews, trade discounts for them, or write them yourself. The profile gets filtered and you lose the real ones too.",
          ],
          bullets: [
            "Check who owns the profile and fix it if it is not you.",
            "Fill in hours, services and the description.",
            "Upload the shopfront photo and nine more.",
            "Reply to the last five reviews.",
          ],
        },
      ],
    },
    "festive-calendar-for-a-small-shop": {
      title: "A festive calendar for a small shop, without burning out",
      coverAlt:
        "A paper wall calendar in a shop with four festival dates circled in red pen, a marigold garland along its edge",
      accent: "without burning out",
      description:
        "Pick the three festivals that matter for your trade, plan backwards from each, and decide in advance what you will not do.",
      tags: ["Planning", "Social posts"],
      date: "2026-11-24",
      readMinutes: 5,
      sections: [
        {
          heading: "Three festivals, not twelve",
          paragraphs: [
            "The calendar is full of occasions, and a shop that tries to post for every one of them posts badly for all of them. Choose the three that bring customers through your door: for a sweet shop, Diwali, Holi and Raksha Bandhan; for a salon, the wedding season, Karva Chauth and New Year; for a coaching centre, admissions, results day and the start of the session.",
            "Everything else gets, at most, one friendly greeting post. No offer, no campaign.",
          ],
        },
        {
          heading: "Count backwards from the day",
          paragraphs: [
            "For each of the three, work back four weeks. Week four: decide the offer and photograph the products. Week three: tell your WhatsApp list and update the Google profile hours. Week two: post twice, take orders. Week one: reminders, last-day messages, thank-yous after.",
            "Write the dates on a real sheet of paper and stick it by the till. The plan that lives in a phone gets forgotten.",
          ],
        },
        {
          heading: "Decide what you will not do",
          paragraphs: [
            "Decide now that you will not discount more than a set amount, will not post after ten at night, and will not take orders beyond what the kitchen or the chairs can handle. The busiest week is the worst time to make those calls.",
          ],
        },
        {
          heading: "Reuse, do not reinvent",
          paragraphs: [
            "Last year's photos, messages and offers are a draft for this year. Keep a folder per festival. By the third year the calendar mostly runs itself and you can spend the time on the counter where it matters.",
          ],
          bullets: [
            "Write down your three festivals and the dates.",
            "For the nearest one, list the four weekly jobs on paper.",
            "Make a folder on your phone named after it and move last year's photos in.",
          ],
        },
      ],
    },
    "how-to-brief-a-local-creator": {
      title: "How to brief a local creator so you both get what you want",
      coverAlt:
        "A café owner pointing at a one-page handwritten brief on the table while a young creator listens, a camera beside the coffee",
      accent: "both get what you want",
      description:
        "What to say about your shop, what to ask for, what to offer, and the two things that go wrong most often.",
      tags: ["Creators", "Briefs"],
      date: "2026-11-10",
      readMinutes: 6,
      sections: [
        {
          heading: "Pick for the work, not the number",
          paragraphs: [
            "Watch five of the creator's recent videos before you look at the follower count. Do they film places like yours? Do their viewers comment from your city? A creator with four thousand nearby followers who films food every week will do more for a restaurant than one with forty thousand spread across the country.",
          ],
        },
        {
          heading: "Five lines that make a brief",
          paragraphs: [
            "What you sell and who buys it. What you want made: how many videos or photos, how long, which format. Where it will be posted and by whom. When you need it. What you can give: the product, a free visit, a discount code for their viewers.",
            "Honesty in the brief gets honesty back. If the shop is small and the lane is narrow, say so; good creators make that the charm rather than hiding it.",
          ],
        },
        {
          heading: "Agree the small things in writing",
          paragraphs: [
            "Who owns the footage and whether you may repost it. Whether the creator will mention a price. How many rounds of changes are included. Whether the post stays up for a year or a week. Each of these has caused a falling-out somewhere; a contract page that lists them avoids it.",
          ],
        },
        {
          heading: "The two things that go wrong",
          paragraphs: [
            "First, the shop expects a sales spike from one video. One honest video is one honest video; the value is a real person vouching for you, and it compounds over several. Second, the creator is handed a script. Viewers can tell, and it wastes the one thing you were paying for, which is their voice.",
          ],
          bullets: [
            "Shortlist three creators by watching their last five videos.",
            "Write the five-line brief for one of them.",
            "Send it with a date and a clear offer, and let them reply in their own words.",
          ],
        },
      ],
    },
  },
} as const;

export type Post = (typeof blogCopy.posts)[PostSlug];
