/**
 * Every user-facing string on `/features/whatsapp`. English for now; Hindi later.
 *
 * The page sells a managed service: we build and run the automation, while the
 * WhatsApp Business Account stays registered to the customer. That promise is
 * the spine of the copy, so keep it in the ownership section and the FAQ.
 */
export const whatsappCopy = {
  metaTitle: "WhatsApp automation for your business · Aurevia",
  metaDescription:
    "Chatbot replies, OTP and order alerts, opt-in campaigns and one shared inbox on WhatsApp — built and run by our team on your own WhatsApp Business account, in your name.",

  hero: {
    eyebrow: "WhatsApp Business API",
    title: "Put your WhatsApp on autopilot",
    accent: "autopilot",
    intro:
      "Chatbot replies, OTP and order alerts, offer campaigns and one shared inbox — running on your own WhatsApp Business number, built and looked after by our team.",
    pills: [
      "Your account, your number",
      "Official WhatsApp Business API",
      "Opt-in and STOP handled",
      "Hindi and English",
    ],
    primary: "Start free",
    secondary: "See what we automate",
  },

  preview: {
    label: "Example of an automated WhatsApp chat",
    businessName: "Sharma Sweets",
    status: "Typically replies instantly",
    incoming: "Diwali gift box available hai?",
    outgoingLead: "Haan ji! 3 sizes hain 👇",
    buttons: ["₹499 · Small", "₹899 · Family", "Talk to us"],
    delivered: "Read",
    badge: "Answered in 2 seconds, at 11:40 pm",
  },

  ownership: {
    eyebrow: "Ownership",
    title: "The account stays yours",
    accent: "yours",
    subtitle:
      "We build and run the automation. The WhatsApp Business Account, the number and every chat stay in your business name.",
    items: [
      {
        title: "Registered in your name",
        text: "The WhatsApp Business Account is created under your business, with your legal name and GST — not under ours, and not shared with other businesses.",
      },
      {
        title: "Your number, your chats",
        text: "Your existing business number can usually move over. Contacts, conversations and approved templates all live in your account, and you can export them whenever you want.",
      },
      {
        title: "Access you can take back",
        text: "We are added as a partner so we can build and run the flows. Remove that access any time and your WhatsApp keeps working exactly as it is.",
      },
    ],
  },

  automate: {
    eyebrow: "What we automate",
    title: "Six things your WhatsApp can handle on its own",
    accent: "on its own",
    subtitle:
      "Shown the way a customer would actually see them. Set up once, then watched and improved every month — and nothing goes out without your approval first.",
    // Each one is a real exchange rather than a feature bullet: on this page the
    // product *is* the conversation, so the card should look like one.
    items: [
      {
        title: "Chatbot",
        text: "A menu, FAQ answers, bookings and order links — with buttons, so customers tap instead of typing. Anything the bot cannot answer goes to a human.",
        incoming: "Aaj open ho kya?",
        outgoing: "Haan ji, 9 pm tak khula hai 🙏 Kya dekhna chahenge?",
        chips: ["Menu", "Order karein", "Call back"],
      },
      {
        title: "OTP and alerts",
        text: "Login codes, order confirmations, delivery updates and booking reminders, sent the moment they happen instead of being typed by hand.",
        incoming: null,
        outgoing: "Order #4821 pack ho gaya hai. Aaj 6–8 pm ke beech delivery.",
        chips: ["Track order"],
      },
      {
        title: "Campaigns",
        text: "Offers, festival messages and new arrivals, sent only to contacts who opted in. You see the cost before it goes out, and STOP removes a contact at once.",
        incoming: null,
        outgoing: "Diwali hampers aa gaye 🪔 Pre-book aaj, pickup 28 ko.",
        chips: ["Dekhiye", "STOP"],
      },
      {
        title: "Team inbox",
        text: "Every chat in one list for your whole team. Assign to staff, add labels and notes, and reply with saved answers so nobody waits.",
        incoming: "Bulk order ke liye rate?",
        outgoing: "Assigned to Ankit · Sales — reply in a minute.",
        chips: null,
      },
      {
        title: "Follow-ups",
        text: "A welcome message for new contacts, a reminder before a visit, a review request after it, and a gentle nudge for customers who went quiet.",
        incoming: null,
        outgoing: "Kal ka order kaisa laga? Ek line likh dijiye to khushi hogi 🙏",
        chips: ["Review likhein"],
      },
      {
        title: "Reports",
        text: "Delivered, read, replied and clicked for every message, plus which flows and campaigns actually brought customers back.",
        incoming: null,
        outgoing: "This week: 412 chats answered, 38 by a human, 0 missed.",
        chips: null,
      },
    ],
  },

  steps: {
    eyebrow: "How we start",
    title: "From the first call to the first automated chat",
    accent: "first automated chat",
    subtitle:
      "Most of the waiting is Meta's review, not ours. We prepare everything to pass the first time.",
    items: [
      {
        title: "Setup call",
        text: "We read how customers already message you — what they ask, when they ask it — and agree what the bot should answer on its own.",
      },
      {
        title: "Account in your name",
        text: "Your WhatsApp Business Account and number are registered under your business. We are added as a partner on it, never as the owner.",
      },
      {
        title: "Bot and templates",
        text: "We build the chat flow and write your message templates. Meta reviews each template and your display name before they can be used.",
      },
      {
        title: "Live, then looked after",
        text: "We go live with a small group first, then everyone. After that we watch message quality, fix flows and add campaigns every month.",
      },
    ],
    photo: {
      alt: "A shop manager behind a counter answering a message on her phone while a customer waits",
      caption: "The replies still come from your counter. We only build what sends them.",
    },
    note: "Meta reviews every template and the display name. We write them to pass the first time, but the timing is theirs, not ours.",
  },

  faq: {
    eyebrow: "Questions",
    title: "What businesses ask us first",
    accent: "ask us first",
    subtitle: "The honest answers, including the parts that are not in our hands.",
    items: [
      {
        q: "Whose WhatsApp account is it?",
        a: "Yours. The WhatsApp Business Account is registered under your business name and GST. We are added as a partner so we can build and run the automation, and you can remove that access at any time.",
      },
      {
        q: "Can I keep my current number?",
        a: "Usually yes. A number already running on the WhatsApp Business app can be moved across, and the chats on that phone stay where they are. If the number is on a personal WhatsApp we will tell you the options before anything changes.",
      },
      {
        q: "Who pays for the messages?",
        a: "You do, on your own account. WhatsApp charges per conversation your business starts; replies within 24 hours of a customer writing to you are free. We always show the cost before a campaign goes out.",
      },
      {
        q: "How long does approval take?",
        a: "The account and number are usually ready within a few days. Message templates and your display name are reviewed by Meta separately, and that review is out of our hands — which is why we write them carefully the first time.",
      },
      {
        q: "Can we change the bot ourselves?",
        a: "Yes. You get the whole flow and can ask for changes any time. Most businesses start with what we build, then adjust the wording once they see what real customers actually ask.",
      },
      {
        q: "What happens if we want to stop?",
        a: "Remove our partner access. The account, the number, the contacts and every approved template belong to you and keep working without us.",
      },
    ],
  },
} as const;
