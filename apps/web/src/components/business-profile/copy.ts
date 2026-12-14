/** User-facing strings for the business profile editor (`/business/profile`). */
export const profileEditorCopy = {
  title: "Business profile",
  subtitle: "How creators see you. Changes to each section save separately.",
  viewPublic: "View public profile",
  viewPublicHint: "Finish setting up your business to publish your public profile.",
  completion: (percent: number) => `Profile ${percent}% complete`,
  sectionsLabel: "Profile sections",
  save: "Save changes",
  saving: "Saving…",
  saved: "Saved",
  saveError: "Couldn't save. Please check the form and try again.",
  unsaved: "Unsaved changes",
  loadError: "We couldn't load your profile.",
  retry: "Try again",

  sections: {
    basic: {
      nav: "Basic",
      title: "Basic info",
      description: "Your name, public link and where you're based.",
    },
    branding: {
      nav: "Branding",
      title: "Branding",
      description: "Logo and cover image. They save as soon as they upload.",
    },
    about: {
      nav: "About",
      title: "About",
      description: "Tell creators what you do and the kind of work you offer.",
    },
    socials: {
      nav: "Socials",
      title: "Social profiles",
      description: "Handles or full links. All optional.",
    },
    billing: {
      nav: "Billing",
      title: "Billing details",
      description: "Private. Used on your GST invoices only.",
    },
    verification: {
      nav: "Verification",
      title: "Verification",
      description: "A verified badge tells creators you're a real, registered business.",
    },
    visibility: {
      nav: "Visibility",
      title: "Public visibility",
      description: "Choose which optional sections appear on your public profile.",
    },
  },

  basic: {
    tagline: "Tagline",
    taglinePlaceholder: "Regional Indian plates, slow-cooked",
    slugLocked: (date: string) => `You can change your link again on ${date}.`,
    slugWarning:
      "Changing your link breaks old links, and you can only change it once every 30 days.",
    nameRequired: "Enter your business name",
  },

  verification: {
    verifiedTitle: "Verified business",
    verifiedBody: "The verified badge shows on your public profile and your job posts.",
    pendingTitle: "Under review",
    pendingBody: (date: string) =>
      `Submitted ${date}. We'll notify you once an admin has reviewed your documents.`,
    rejectedTitle: "Verification was not approved",
    reason: "Reason",
    intro:
      "Upload a clear photo or scan of your GST certificate, shop & establishment licence or company registration. Files are private: only Aurevia admins can see them.",
    proofs: "Documents",
    proofCount: (count: number, max: number) => `${count} of ${max} added`,
    addProof: "Add document",
    uploading: "Uploading…",
    removeProof: (n: number) => `Remove document ${n}`,
    proofAlt: (n: number) => `Document ${n}`,
    note: "Note for the reviewer (optional)",
    notePlaceholder: "e.g. The GST certificate is under our legal name, Spice Route Foods LLP.",
    submit: "Submit for verification",
    resubmit: "Submit again",
    submitted: "Submitted for review.",
    submitError: "Couldn't submit. Please try again.",
    uploadError: "Upload failed. Please try again.",
    wrongType: "Use a JPG, PNG or WebP image.",
    needProof: "Add at least one document.",
  },

  visibility: {
    items: {
      openJobs: {
        label: "Open jobs",
        hint: "Your open job posts, so creators can apply from your profile.",
      },
      collaborations: {
        label: "Past collaborations",
        hint: "Creators you've completed work with, and what you made together.",
      },
      connections: {
        label: "Connections",
        hint: "How many creators you're connected with, with a few of their photos.",
      },
      stats: {
        label: "Hiring stats",
        hint: "Jobs posted and creators hired.",
      },
    },
    alwaysShown:
      "Your rating and reviews from creators are always shown, so creators can trust who they work with.",
    on: "Shown",
    off: "Hidden",
    error: "Couldn't update visibility. Please try again.",
  },

  preview: {
    label: "Live preview",
    hint: "Updates as you type. Unsaved changes are shown too.",
    verified: "Verified",
    namePlaceholder: "Your business name",
    taglinePlaceholder: "Add a tagline so creators know what you do.",
    hidden: (sections: string) => `Hidden: ${sections}`,
  },
};
