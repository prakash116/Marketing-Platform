import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ExperienceSection, TrainingSection } from "./section-experience";

import type { PublicCreatorProfile } from "@aurevia/shared";

const profile = {
  experience: [
    {
      title: "Campaign face",
      organisation: "Chai Point",
      type: "BRAND_COLLAB",
      startDate: "2024-03-01",
      endDate: null,
      isCurrent: true,
      location: "Delhi",
      description: "Monthly reels.",
      logoUrl: null,
    },
    {
      title: "Host",
      organisation: "Food Fest",
      type: "EVENT",
      startDate: "2023-11-10",
      endDate: "2023-11-12",
      isCurrent: false,
      location: null,
      description: null,
      logoUrl: null,
    },
  ],
  training: [
    {
      name: "Food photography",
      institute: "Pixel Kitchen",
      year: 2022,
      credentialUrl: "https://verify.example/1",
      certificateThumbUrl: null,
    },
  ],
} as unknown as PublicCreatorProfile;

describe("ExperienceSection", () => {
  it("renders the timeline with type labels, Present for current roles, and date ranges", () => {
    render(<ExperienceSection profile={profile} />);
    expect(screen.getByText("Brand collaboration")).toBeInTheDocument();
    expect(screen.getByText(/Mar 2024 – Present/)).toBeInTheDocument();
    expect(screen.getByText(/Nov 2023 – Nov 2023/)).toBeInTheDocument();
    expect(screen.getByText("Monthly reels.")).toBeInTheDocument();
  });
});

describe("TrainingSection", () => {
  it("shows institute, year and a safe credential link", () => {
    render(<TrainingSection profile={profile} />);
    expect(screen.getByText("Pixel Kitchen · 2022")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /View credential/ });
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
  });
});
