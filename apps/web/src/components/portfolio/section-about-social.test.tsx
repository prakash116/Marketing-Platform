import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AboutSection } from "./section-about";
import { SocialSection } from "./section-social";

import type { PublicCreatorProfile } from "@aurevia/shared";

const base = {
  bio: "Line one\nLine two",
  types: [{ slug: "chef", name: "Chef" }],
  categories: [{ slug: "food", name: "Food" }],
  languages: [{ code: "hi", label: "Hindi" }],
  workModes: ["REMOTE", "TRAVEL"],
  audience: { topCities: ["Delhi"], ageRange: "18–24", genderSplit: { female: 60, male: 40 } },
  platforms: [
    {
      platform: "INSTAGRAM",
      handle: "riya",
      url: "https://instagram.com/riya",
      followers: 12_400,
      isPrimary: true,
    },
    {
      platform: "YOUTUBE",
      handle: "riyatv",
      url: "https://youtube.com/@riyatv",
      followers: 900,
      isPrimary: false,
    },
  ],
  settings: { showFollowerCounts: true, themeAccent: "primary" },
} as unknown as PublicCreatorProfile;

describe("AboutSection", () => {
  it("keeps bio line breaks, shows chips, work modes and the audience snapshot", () => {
    render(<AboutSection profile={base} />);
    expect(screen.getByText(/Line one/)).toHaveClass("whitespace-pre-line");
    expect(screen.getByText("Chef")).toBeInTheDocument();
    expect(screen.getByText("Will travel")).toBeInTheDocument();
    expect(screen.getByText("Delhi")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Women 60%, Men 40%" })).toBeInTheDocument();
    expect(screen.getByText("Self-reported by the creator")).toBeInTheDocument();
  });

  it("omits the audience aside when there is nothing self-reported", () => {
    render(<AboutSection profile={{ ...base, audience: null }} />);
    expect(screen.queryByText("Audience snapshot")).not.toBeInTheDocument();
  });
});

describe("SocialSection", () => {
  it("links out safely, marks the primary platform and shows followers", () => {
    render(<SocialSection profile={base} />);
    const ig = screen.getByRole("link", { name: "Open Instagram (@riya)" });
    expect(ig).toHaveAttribute("rel", "noopener noreferrer nofollow");
    expect(ig).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Primary")).toBeInTheDocument();
    expect(screen.getByText("12.4K")).toBeInTheDocument();
  });

  it("hides follower counts when the creator turned them off", () => {
    render(
      <SocialSection
        profile={{ ...base, settings: { showFollowerCounts: false, themeAccent: "primary" } }}
      />,
    );
    expect(screen.queryByText("12.4K")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open YouTube (@riyatv)" })).toBeInTheDocument();
  });
});
