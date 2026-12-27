/** Every string on /templates. Curly braces mark the words the reader replaces. */
export const templatesCopy = {
  metaTitle: "Free templates: WhatsApp messages, captions, ad copy and review replies · Aurevia",
  metaDescription:
    "Ready-to-copy WhatsApp messages, Instagram captions, ad copy and review replies for restaurants, salons, shops, clinics, gyms and coaching centres. Fill the blanks, copy, send. No sign-up.",

  hero: {
    eyebrow: "Templates",
    title: "Copy, fill the blanks, send",
    accent: "fill the blanks",
    intro:
      "Plain messages that small businesses actually send, written to be read on a phone. The words in {curly braces} are yours to replace. Nothing here needs an account.",
    count: (n: number) => (n === 1 ? "1 template" : `${n} templates`),
  },

  filters: {
    channelLabel: "Channel",
    industryLabel: "Business",
    any: "Any",
    clear: "Clear filters",
    empty: "No template fits both filters yet. Loosen one.",
  },

  channels: {
    whatsapp: { label: "WhatsApp message", short: "WhatsApp" },
    caption: { label: "Post caption", short: "Caption" },
    ad: { label: "Ad copy", short: "Ad" },
    review: { label: "Review reply", short: "Review reply" },
  },

  industries: {
    restaurants: "Restaurant",
    salons: "Salon",
    retail: "Shop",
    clinics: "Clinic",
    gyms: "Gym",
    coaching: "Coaching",
    any: "Any business",
  },

  card: {
    copy: "Copy",
    copied: "Copied",
    blanksLabel: "Blanks to fill",
    festive: "Festive",
    adHeadline: "Headline",
    adBody: "Primary text",
  },

  rules: {
    eyebrow: "Before you send",
    title: "Three rules we follow with every template",
    accent: "every template",
    items: [
      {
        title: "Only to people who said yes",
        body: "A WhatsApp broadcast goes to customers who gave you their number for this. A bought list gets your number blocked, and we will not run one.",
      },
      {
        title: "One message, one ask",
        body: "Each template asks for exactly one thing: reply, book, visit, order. Two asks in one message usually gets neither.",
      },
      {
        title: "A real name at the bottom",
        body: "Sign messages with a person's name, not the shop's. People reply to people.",
      },
    ],
  },
} as const;

export type TemplateChannel = keyof typeof templatesCopy.channels;
export type TemplateIndustry = keyof typeof templatesCopy.industries;

export interface Template {
  id: string;
  channel: TemplateChannel;
  industry: TemplateIndustry;
  title: string;
  festive?: boolean;
  /** For ads: the first line is the headline, the rest the primary text. */
  body: string;
}

export const TEMPLATES: readonly Template[] = [
  // ---- WhatsApp ----
  {
    id: "wa-rest-weekend",
    channel: "whatsapp",
    industry: "restaurants",
    title: "Weekend special to regulars",
    body: "Hi {first name}, {dish} is on this weekend at {shop name}, {price} for two. Tables go by 8, reply TABLE with a time and we will hold one for you. — {your name}",
  },
  {
    id: "wa-rest-diwali",
    channel: "whatsapp",
    industry: "restaurants",
    festive: true,
    title: "Diwali party orders",
    body: "Hi {first name}, we are taking Diwali party orders at {shop name} till {date}. Thalis and sweet boxes, delivered in {area}. Reply MENU and I will send the list. — {your name}",
  },
  {
    id: "wa-salon-reminder",
    channel: "whatsapp",
    industry: "salons",
    title: "Appointment reminder",
    body: "Hi {first name}, this is {your name} from {salon name}. You are booked for {service} tomorrow at {time} with {stylist}. Reply YES to confirm or NEW if you need another slot.",
  },
  {
    id: "wa-salon-rebook",
    channel: "whatsapp",
    industry: "salons",
    title: "Six-week rebook nudge",
    body: "Hi {first name}, it has been about six weeks since your {service} at {salon name}. {stylist} has {day} and {day} open this week. Want me to book one? — {your name}",
  },
  {
    id: "wa-retail-restock",
    channel: "whatsapp",
    industry: "retail",
    title: "Back in stock",
    body: "Hi {first name}, the {product} you asked about is back at {shop name}, {count} pieces only. Reply HOLD and I will keep one aside till {day}. — {your name}",
  },
  {
    id: "wa-retail-festive",
    channel: "whatsapp",
    industry: "retail",
    festive: true,
    title: "Festive catalogue",
    body: "Hi {first name}, our {festival} collection is in at {shop name}. Sending the catalogue as a PDF; prices are on each page. Reply with the code of anything you want held. — {your name}",
  },
  {
    id: "wa-clinic-reminder",
    channel: "whatsapp",
    industry: "clinics",
    title: "Appointment reminder",
    body: "Hello {first name}, reminder of your appointment with Dr {doctor} at {clinic name} on {date} at {time}. Please bring earlier reports. Reply R to reschedule.",
  },
  {
    id: "wa-clinic-followup",
    channel: "whatsapp",
    industry: "clinics",
    title: "Follow-up due",
    body: "Hello {first name}, Dr {doctor} had suggested a follow-up around {month}. We have slots on {day} and {day}. Reply with a day and we will confirm the time. — {clinic name}",
  },
  {
    id: "wa-gym-trial",
    channel: "whatsapp",
    industry: "gyms",
    title: "After a trial visit",
    body: "Hi {first name}, good to have you at {gym name} today. If you want to continue, {plan} starts at {price} and I can hold today's rate till {day}. Any questions, just reply here. — {your name}",
  },
  {
    id: "wa-gym-renewal",
    channel: "whatsapp",
    industry: "gyms",
    title: "Renewal due",
    body: "Hi {first name}, your {gym name} membership ends on {date}. Renew before then and the {month} rate stays. Reply RENEW and I will send the UPI link. — {your name}",
  },
  {
    id: "wa-coach-demo",
    channel: "whatsapp",
    industry: "coaching",
    title: "Demo class invite",
    body: "Hello {parent name}, {institute name} has a free demo for {class} {subject} on {day} at {time}. Reply YES with the student's name and we will save a seat. — {your name}",
  },
  {
    id: "wa-coach-parent",
    channel: "whatsapp",
    industry: "coaching",
    title: "Weekly parent update",
    body: "Hello {parent name}, this week {student} covered {topic} and scored {score} in the Saturday test. Next week: {next topic}. Any concern, reply here or call {phone}. — {teacher name}",
  },
  // ---- Captions ----
  {
    id: "cap-rest-dish",
    channel: "caption",
    industry: "restaurants",
    title: "Dish of the week",
    body: "{dish}, made the way {cook name} learnt it in {place}. On the menu this week only, {price}.\n\n{area} · open till {time} · call {phone} to book\n\n#{city}food #{dish hashtag} #{shop hashtag}",
  },
  {
    id: "cap-salon-before-after",
    channel: "caption",
    industry: "salons",
    title: "Before and after",
    body: "{service} for {client first name}, who wanted {what they asked for}. {time taken}, by {stylist}.\n\nShared with permission. Book: {phone}\n\n#{city}salon #{service hashtag}",
  },
  {
    id: "cap-retail-arrival",
    channel: "caption",
    industry: "retail",
    title: "New arrivals",
    body: "New this week at {shop name}: {product one}, {product two}, {product three}. Limited pieces, prices in the comments.\n\n{address line} · {hours}\n\n#{city}shopping #{category hashtag}",
  },
  {
    id: "cap-retail-festive",
    channel: "caption",
    industry: "retail",
    festive: true,
    title: "Festive opening",
    body: "The {festival} collection is in. Visit this week and the shop is quieter than it will be next.\n\n{shop name} · {address line} · open {hours} right through {festival}\n\n#{festival hashtag} #{city}",
  },
  {
    id: "cap-clinic-tip",
    channel: "caption",
    industry: "clinics",
    title: "One health tip",
    body: "{one-line tip in plain words}.\n\nDr {doctor}, {clinic name}. Appointments: {phone}. This is general advice, not a diagnosis.\n\n#{city}clinic #{topic hashtag}",
  },
  {
    id: "cap-gym-member",
    channel: "caption",
    industry: "gyms",
    title: "Member story",
    body: "{member first name} joined in {month} with one goal: {goal}. {what changed}, in their own words. Shared with permission.\n\nTrial week at {gym name}: {phone}\n\n#{city}fitness #{gym hashtag}",
  },
  {
    id: "cap-coach-result",
    channel: "caption",
    industry: "coaching",
    title: "Result, with consent",
    body: "{student first name}, {class}, {achievement}. Taught by {teacher name} at {institute name}. Posted with the family's permission.\n\nAdmissions for {session}: {phone}\n\n#{city}coaching #{subject hashtag}",
  },
  // ---- Ads ----
  {
    id: "ad-rest-local",
    channel: "ad",
    industry: "restaurants",
    title: "Local reach, one dish",
    body: "{dish} in {area}, {price} for two\nFresh every evening at {shop name}, {landmark}. Tap to see the menu and send us a WhatsApp to book. Open till {time}.",
  },
  {
    id: "ad-salon-offer",
    channel: "ad",
    industry: "salons",
    title: "First-visit offer",
    body: "{service} at {salon name}, {offer} on your first visit\nBook on WhatsApp, pick your time, walk in. {address line}, parking at {landmark}.",
  },
  {
    id: "ad-clinic-book",
    channel: "ad",
    industry: "clinics",
    title: "Appointment lead",
    body: "Dr {doctor}, {speciality}, {area}\n{clinic name}. Mon–Sat {hours}. Tap to book a time on WhatsApp, no waiting room call.",
  },
  {
    id: "ad-gym-trial",
    channel: "ad",
    industry: "gyms",
    title: "Trial week",
    body: "A trial week at {gym name}, {area}\n{what is included}. Trainers on the floor from {open time}. Tap to pick your start day.",
  },
  {
    id: "ad-coach-demo",
    channel: "ad",
    industry: "coaching",
    title: "Demo class",
    body: "{subject} for {class}, {area}: free demo on {day}\n{institute name}, batches of {batch size}. Tap to save a seat on WhatsApp.",
  },
  {
    id: "ad-retail-festive",
    channel: "ad",
    industry: "retail",
    festive: true,
    title: "Festive footfall",
    body: "{festival} collection at {shop name}, {area}\n{product one}, {product two} and more, in store from {date}. Tap for directions and the catalogue.",
  },
  // ---- Review replies ----
  {
    id: "rev-any-5",
    channel: "review",
    industry: "any",
    title: "Five stars, named",
    body: "Thank you, {reviewer first name}. {one specific thing from the review} is exactly what we try to get right. See you next time. — {your name}, {shop name}",
  },
  {
    id: "rev-any-3",
    channel: "review",
    industry: "any",
    title: "Three stars, honest",
    body: "Thanks for taking the time, {reviewer first name}. You are right about {the issue}; we have {what changed}. If you give us another visit, ask for me. — {your name}, {shop name}",
  },
  {
    id: "rev-any-1",
    channel: "review",
    industry: "any",
    title: "One star, calm",
    body: "{reviewer first name}, I am sorry this was your experience. I would like to understand what happened on {day}. Please call me on {phone} or reply here with a time and I will call you. — {your name}, owner, {shop name}",
  },
  {
    id: "rev-clinic",
    channel: "review",
    industry: "clinics",
    title: "Clinic reply, no details",
    body: "Thank you for the feedback. For privacy we do not discuss visits here; please call {phone} and ask for {person} and we will take it up directly. — {clinic name}",
  },
];
