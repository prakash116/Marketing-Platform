import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PreviewCard } from "./preview-card";
import { draftFromProfile } from "./profile-draft";

import type { BusinessProfileMe } from "@aurevia/shared";

const profile = {
  id: "b1",
  slug: "spice-route",
  slugChangeAllowedAt: null,
  businessName: "Spice Route",
  accountType: "BUSINESS",
  category: null,
  city: null,
  state: "Delhi",
  addressLine: "12 Private Lane",
  logoUrl: null,
  coverUrl: null,
  tagline: "Saved tagline",
  about: null,
  website: null,
  socials: null,
  foundedYear: null,
  teamSize: null,
  languages: [],
  verificationStatus: "VERIFIED",
  status: "ACTIVE",
  onboardingStep: 5,
  onboardingCompleted: true,
  completionPercent: 60,
  visibility: { openJobs: true, collaborations: false, connections: true, stats: false },
} as BusinessProfileMe;

describe("PreviewCard", () => {
  it("shows the unsaved draft, public fields only, and what is hidden", () => {
    const draft = {
      ...draftFromProfile(profile),
      businessName: "Spice Route Kitchen",
      accountType: "AGENCY" as const,
      tagline: "Draft tagline",
      website: "https://spice.example.in/",
      socials: { ...draftFromProfile(profile).socials, instagram: "@spice" },
    };
    render(<PreviewCard profile={profile} draft={draft} categoryName="Food" cityName="Delhi" />);

    expect(screen.getByRole("figure", { name: "Live preview" })).toBeInTheDocument();
    expect(screen.getByText("Spice Route Kitchen")).toBeInTheDocument();
    expect(screen.getByText("Draft tagline")).toBeInTheDocument();
    expect(screen.queryByText("Saved tagline")).not.toBeInTheDocument();
    expect(screen.getByText("Agency")).toBeInTheDocument();
    expect(screen.getByLabelText("Verified")).toBeInTheDocument();
    expect(screen.getByText("spice.example.in")).toBeInTheDocument();
    expect(screen.getByText("Instagram")).toBeInTheDocument();
    expect(screen.getByText("Hidden: Past collaborations, Hiring stats")).toBeInTheDocument();
    expect(screen.queryByText(/Private Lane/)).not.toBeInTheDocument();
  });

  it("falls back to placeholders for an empty draft", () => {
    const draft = { ...draftFromProfile(profile), businessName: "", tagline: "" };
    render(
      <PreviewCard
        profile={{ ...profile, verificationStatus: "NONE" }}
        draft={draft}
        categoryName={null}
        cityName={null}
        caption={false}
      />,
    );
    expect(screen.getByText("Your business name")).toBeInTheDocument();
    expect(screen.getByText("Add a tagline so creators know what you do.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Verified")).not.toBeInTheDocument();
  });
});
