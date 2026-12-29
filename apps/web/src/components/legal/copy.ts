/**
 * Every string on /terms, /privacy and /refunds.
 *
 * These are DRAFTS written from how the product actually behaves (OTP login,
 * UPI escrow, 5-day auto-approval, 30-day restore after deletion, GST invoices).
 * Anything in [square brackets] is a placeholder the company must fill, and a
 * lawyer must review the whole text before the draft banner comes off.
 */
export const LEGAL_SLUGS = ["terms", "privacy", "refunds"] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

export interface LegalSection {
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export const legalCopy = {
  shared: {
    draftBadge: "Draft",
    draftNote:
      "A draft for legal review. Words in [square brackets] are placeholders. Until the company's lawyer signs this off, the signed agreement in your account, where there is one, is what applies.",
    effective: "Effective",
    effectiveDate: "[date]",
    company: "Aurevia (Rachna Gupta, sole proprietor)",
    address:
      "Second Floor, C-9/198, Sector 7, Rohini, New Delhi, Delhi 110085 · GSTIN 07AJUPG4970C1Z1",
    grievance: "Vaibhav Agarwal, aureviatechteam@gmail.com, +91 83687 08750",
    tocLabel: "On this page",
    lastLabel: "Questions about this page",
    contactBody:
      "Write to the grievance officer above, or use the help centre. We answer within one working day.",
    helpHref: "/help",
    helpLabel: "Help centre",
    otherDocs: "The other two",
    plainLabel: "In plain words",
    readTime: (min: number) => `${min} min read`,
  },

  docs: {
    terms: {
      title: "Terms of use",
      accent: "of use",
      metaTitle: "Terms of use · Aurevia",
      metaDescription:
        "The rules for using Aurevia as a business or a creator: accounts, briefs, offers, escrow, deliveries, approvals, disputes, fees, content you post and ending your account. Draft for legal review.",
      lede: "Aurevia is a marketplace where local businesses hire creators and a managed service for WhatsApp, posts, ads and Google profiles. These terms are the deal between you and Rachna Gupta, trading as Aurevia, when you use either.",
      readMinutes: 9,
      /** The right-hand column: each point in plain words, next to the legal section it summarises. */
      plain: [
        "One account, your mobile number, your responsibility.",
        "A brief is an invitation; an accepted offer is a contract between the business and the creator.",
        "Money sits in escrow and moves only on approval or after five quiet days.",
        "Disputes are read by a person. We decide on the evidence in the contract page.",
        "You own what you upload; you let us show it where you asked us to.",
        "Fees are the percentages on the pricing page on the day you pay.",
        "Either side can leave; open contracts finish first.",
      ],
      sections: [
        {
          heading: "1. Who we are and what these terms cover",
          paragraphs: [
            "Aurevia is operated by Rachna Gupta, a sole proprietor registered in India under GSTIN 07AJUPG4970C1Z1, trading as Aurevia from Second Floor, C-9/198, Sector 7, Rohini, New Delhi, Delhi 110085. 'We', 'us' and 'Aurevia' mean that business. 'You' means the person or business using the site or app, whether as a business, a creator, or both.",
            "These terms cover the marketplace (searching, briefing, hiring and paying creators) and the managed services (WhatsApp, social posts, ads, the Google Business Profile and monthly reports). Where a managed service has its own signed order or statement of work, that document adds to these terms and wins where the two conflict.",
          ],
        },
        {
          heading: "2. Your account",
          paragraphs: [
            "You sign in with a mobile number and a one-time code. The number is your identity on Aurevia; keep the phone safe and tell us at once if it is lost. You are responsible for what is done from your account until you tell us.",
            "You must be 18 or older and, if you act for a business, authorised to bind it. One person may hold both a business and a creator role on the same account. A session lasts up to 30 days unless you sign out.",
            "We may suspend an account that breaks these terms, impersonates someone, or is used to send unsolicited messages. We tell you why, unless the law stops us.",
          ],
        },
        {
          heading: "3. Briefs, offers and contracts",
          paragraphs: [
            "A business posts a brief or a job; creators apply or are invited. Nothing is agreed until the business sends an offer and the creator accepts it. At that moment a contract exists between the business and the creator, on the terms written on the contract page: the work, the deadline, the amount, the usage rights and the number of revisions.",
            "Aurevia is a party to the payment and the dispute process, not to the creative work. We do not promise that a creator will accept, that content will perform, or that a business will hire.",
          ],
        },
        {
          heading: "4. Payment and escrow",
          paragraphs: [
            "When an offer is accepted the business pays the agreed amount plus the platform fee by UPI. The money is held in escrow with our payment partner, [Payment partner name], and is not ours or the creator's until released.",
            "Escrow is released to the creator when the business approves the delivery, or automatically five days after a delivery if the business neither approves nor requests changes. A request for changes restarts the five days after the creator redelivers.",
            "Payouts go to the bank account in the creator's payout details, after the creator commission and tax deducted at source. Every payment produces a GST invoice. The current percentages are on the pricing page; they can change for future contracts with notice, never for a contract already paid.",
          ],
        },
        {
          heading: "5. Deliveries, approvals and disputes",
          paragraphs: [
            "A creator delivers through the contract page. A business reviews within five days and either approves, requests changes within the agreed revisions, or opens a dispute. Approval cannot be withdrawn.",
            "A dispute pauses the escrow. A person from Aurevia reads the brief, the messages and the delivery and decides within 10 working days whether the work resumes, the escrow is released to the creator, or it is refunded in full to the business. Both sides may add evidence; both sides agree to accept the decision as final for the purposes of the escrow. Nothing here stops either side going to court or to consumer forums.",
          ],
        },
        {
          heading: "6. Managed services",
          paragraphs: [
            "For WhatsApp, posts, ads and the Google profile we work inside accounts you own. You give us access as a manager or agent, never as owner, and you can withdraw it at any time. Ad spend is paid by you to the ad platform; our fee is separate.",
            "We will not buy followers, write or buy reviews, message people who have not opted in, or post anything you have not approved. If you ask us to, we will refuse, and repeated requests end the service.",
          ],
        },
        {
          heading: "7. Content and rights",
          paragraphs: [
            "You keep ownership of everything you upload: photos, videos, logos, menus, messages. You give us a licence to store it, show it on your profile and in the places you asked us to publish it, and keep a copy for records and disputes.",
            "Rights in content a creator makes for a business are whatever the contract page says. By default the business may use the delivered content on its own channels for as long as it likes; posting on the creator's own channel and any wider rights must be written in the offer.",
            "Do not upload anything you have no right to, anything unlawful, or anything that targets a person. We remove such content and may close the account.",
          ],
        },
        {
          heading: "8. Fees and taxes",
          paragraphs: [
            "The business pays a platform fee on top of the agreed amount, plus GST on that fee. The creator's payout has a commission and tax deducted at source taken from it. The percentages that apply are those shown on the pricing page when the offer is accepted. You are responsible for your own tax filings; our invoices and TDS certificates are there to help you.",
          ],
        },
        {
          heading: "9. Ending your account",
          paragraphs: [
            "You can delete your account from settings once every contract is complete or cancelled. The account is restorable for 30 days, after which the personal data is removed as described in the privacy policy. Invoices and payment records are kept for the period Indian tax law requires.",
            "We can end these terms with 30 days' notice, or at once if you have broken them. Open contracts and escrow are settled first either way.",
          ],
        },
        {
          heading: "10. Liability and law",
          paragraphs: [
            "We provide the platform with care but as it is. To the extent Indian law allows, our liability to you for anything arising from the platform is limited to the fees you paid us in the twelve months before the claim. We are not liable for the acts of a business or a creator towards each other, beyond the escrow process described above.",
            "These terms are governed by the laws of India. Courts at New Delhi have jurisdiction, subject to your rights under consumer protection law. If any part of these terms is unenforceable the rest still stands.",
          ],
        },
        {
          heading: "11. Changes and contact",
          paragraphs: [
            "We may change these terms. We give at least 15 days' notice by email or in the app for changes that affect you, and the new terms apply to contracts accepted after they take effect. The grievance officer for complaints under the Information Technology Rules is Vaibhav Agarwal, reachable at aureviatechteam@gmail.com and +91 83687 08750.",
          ],
        },
      ],
    },

    privacy: {
      title: "Privacy policy",
      accent: "policy",
      metaTitle: "Privacy policy · Aurevia",
      metaDescription:
        "What Aurevia collects, why, who sees it, how long it is kept and the choices you have, written under India's Digital Personal Data Protection Act. Draft for legal review.",
      lede: "This page says, in plain words, what we collect about you, why, who else sees it and how to get it changed or deleted. It is written to meet the Digital Personal Data Protection Act, 2023.",
      readMinutes: 8,
      /** The opening table: each thing we hold, why, and how long. */
      table: {
        head: ["What", "Why we have it", "How long"],
        rows: [
          [
            "Mobile number, name, email",
            "To sign you in and reach you about contracts and payments",
            "Account life + 30 days",
          ],
          [
            "Business or creator profile: city, languages, rates, samples, logo",
            "To show you to the other side; it is public if you publish it",
            "Until you remove it or delete the account",
          ],
          [
            "Messages, briefs, offers, deliveries",
            "To run the contract and decide disputes",
            "Account life + 30 days; longer if a dispute is open",
          ],
          [
            "Payment records, invoices, payout bank details",
            "To hold and release escrow, issue GST invoices, deduct TDS",
            "As tax law requires, currently 8 years",
          ],
          [
            "Device and usage data (pages, clicks, errors)",
            "To keep the service working and find what breaks",
            "Up to 12 months, then aggregated",
          ],
          [
            "Profile view counts",
            "To show you how many people saw your page",
            "A one-way hash of the viewer only, never the address",
          ],
        ],
      },
      sections: [
        {
          heading: "1. Who is responsible",
          paragraphs: [
            "Rachna Gupta, trading as Aurevia, Second Floor, C-9/198, Sector 7, Rohini, New Delhi, Delhi 110085, is the data fiduciary for the personal data described here. Questions and requests go to the grievance officer: Vaibhav Agarwal, aureviatechteam@gmail.com, +91 83687 08750.",
          ],
        },
        {
          heading: "2. What we collect and why",
          paragraphs: [
            "The table above is the full list. We collect only what the service needs: a mobile number to sign you in, a profile so the other side can find you, the contract trail so payments and disputes can be settled, payment details so money can move, and usage data so the product keeps working.",
            "We do not collect government identifiers except where a payout legally requires a PAN, and we do not read your WhatsApp or social accounts beyond the access you grant for a managed service.",
          ],
        },
        {
          heading: "3. Legal basis and consent",
          paragraphs: [
            "We process your data for the purposes you signed up for (running the account, contracts and payments) on the basis of your consent given at sign-up, and for legal obligations such as tax records. You can withdraw consent at any time by deleting your account; the records we must keep by law stay for the period the law sets.",
          ],
        },
        {
          heading: "4. Who sees your data",
          paragraphs: [
            "The other party to a contract sees what they need: a business sees a creator's public profile and deliveries; a creator sees the business name, the brief and the messages. Nobody sees another person's phone number through the platform unless they choose to share it in a message.",
            "Our processors see data only to do a job for us: [Payment partner name] for UPI collection and payouts, [SMS provider] for one-time codes, [Email provider] for email, [Cloud provider] for hosting and storage in India, and [Analytics provider] for usage data with no personal identifiers. Each is bound by contract to use the data for that job only.",
            "We disclose data to authorities only when a law or a court requires it, and we tell you unless the order forbids it. We never sell personal data.",
          ],
        },
        {
          heading: "5. Public pages",
          paragraphs: [
            "A creator's portfolio and a business's public page are public by design. What is on them is what you chose to publish. You can unpublish or edit them at any time from your settings; search engines may take a while to catch up.",
          ],
        },
        {
          heading: "6. Cookies and analytics",
          paragraphs: [
            "We set a small number of cookies that the service needs: a session, a role marker so the right app loads, and your theme choice. Usage analytics run without third-party advertising cookies and without identifying you to the analytics provider. We do not run advertising trackers on the site.",
          ],
        },
        {
          heading: "7. Your rights",
          paragraphs: [
            "You can see and correct your data from your account settings. You can download a copy, ask us to correct what you cannot edit yourself, or ask for erasure by writing to the grievance officer. We act within 30 days, and sooner where we can.",
            "If you are not satisfied with our answer you may complain to the Data Protection Board of India once it is constituted, or to any other authority the law provides.",
          ],
        },
        {
          heading: "8. Security",
          paragraphs: [
            "Data is stored on servers in India, encrypted in transit and at rest. Payout bank details are encrypted with a separate key. Access inside the company is limited to the people who need it for support, payments and disputes, and is logged.",
            "No system is perfect. If a breach affects your data we will tell you and the authorities as the law requires, and say plainly what happened and what to do.",
          ],
        },
        {
          heading: "9. Children",
          paragraphs: [
            "Aurevia is for people 18 and over. We do not knowingly collect data from children; tell us if you believe we have and we will delete it.",
          ],
        },
        {
          heading: "10. Changes",
          paragraphs: [
            "When this policy changes we update the date at the top and, for changes that matter, tell you by email or in the app before they take effect.",
          ],
        },
      ],
    },

    refunds: {
      title: "Refunds and cancellations",
      accent: "and cancellations",
      metaTitle: "Refunds and cancellations · Aurevia",
      metaDescription:
        "When escrow is refunded to a business, when it goes to the creator, what happens in a dispute, and how managed-service subscriptions are cancelled. Draft for legal review.",
      lede: "Escrow exists so that neither side has to trust the other with the money. This page says where the money goes in each situation, and how long it takes.",
      readMinutes: 5,
      /** The opening matrix: situation → who gets the escrow. */
      matrix: {
        head: ["Situation", "Escrow goes to", "How"],
        rows: [
          [
            "Business cancels before paying",
            "Nothing was paid",
            "Cancel from the contract page; nothing to refund",
          ],
          [
            "Business has paid and the creator delivers nothing by the deadline",
            "Business, in full",
            "Raise it from the contract page; our team confirms and records the refund to the UPI account that paid",
          ],
          ["Business approves the delivery", "Creator", "Payout to the creator's bank account"],
          [
            "Business neither approves nor requests changes within 5 days of delivery",
            "Creator",
            "Automatic approval, then payout",
          ],
          [
            "Business requests changes within the agreed revisions",
            "Held",
            "Clock restarts when the creator redelivers",
          ],
          [
            "Dispute opened from the contract page",
            "Decided by Aurevia",
            "Work resumes, the creator is paid, or the business is refunded in full, within 10 working days",
          ],
        ],
      },
      sections: [
        {
          heading: "1. What is refundable",
          paragraphs: [
            "The amount held is refundable in the situations in the table above. A refund returns everything the business paid for that contract: the agreed amount, the platform fee and the GST on it. Nothing is refunded once a delivery has been approved or auto-approved, because the service was provided.",
            "Ad spend paid to Meta or Google is between you and the ad platform; we cannot refund it. Fees for a managed service month that has already run are not refunded; see cancellations below.",
          ],
        },
        {
          heading: "2. How a refund reaches you",
          paragraphs: [
            "Refunds go back by the route the money came: to the UPI account that paid. A person on our team makes the transfer and records its reference against your payment within 7 working days of the decision; banks usually show it within 3 to 5 working days after that. The contract page and the payments section then show the refund with its reference, and you get a message when it is recorded.",
          ],
        },
        {
          heading: "3. Disputes",
          paragraphs: [
            "A dispute is opened from the contract page while the money is held. Say what went wrong and attach what shows it. The other side has 3 working days to reply. A person from Aurevia then decides on the evidence in the contract: the brief, the messages, the delivery. The decision is one of three: the work resumes, the delivery is approved and the creator paid, or the business is refunded in full. It is given in writing with the reason, and both sides see it on the contract page.",
            "A delivery that follows the brief is paid even if the business no longer wants it. A delivery that plainly does not follow the brief is refunded. Many disputes sit between the two, which is why both sides are asked to be specific in the brief, and why a dispute can also end with the work resuming on agreed terms.",
          ],
        },
        {
          heading: "4. Cancelling a managed service",
          paragraphs: [
            "Managed services (WhatsApp, posts, ads, Google profile, reports) run month to month. Cancel from settings or by writing to us at least 7 days before the next billing date and nothing further is charged. The current month runs to its end; we hand back manager access and a copy of the month's report. Nothing you own, such as your number, your pages or your ad account, is held back.",
          ],
        },
        {
          heading: "5. Mistakes and duplicates",
          paragraphs: [
            "If you paid twice for the same offer, or paid for an offer that was withdrawn before you paid, write to us with the UPI reference and the duplicate is refunded in full, fee included, within 7 working days of our confirming it.",
          ],
        },
        {
          heading: "6. Contact",
          paragraphs: [
            "For anything about money, write to the grievance officer with the contract id from the contract page: Vaibhav Agarwal, aureviatechteam@gmail.com, +91 83687 08750. You also have the rights given by the Consumer Protection Act, 2019, which this page does not reduce.",
          ],
        },
      ],
    },
  },
} as const;

export type LegalDoc = (typeof legalCopy.docs)[LegalSlug];
