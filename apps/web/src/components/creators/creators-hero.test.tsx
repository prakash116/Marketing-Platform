import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { CreatorsHero } from "./creators-hero";

import type { PublicCreatorListItem } from "@aurevia/shared";

function creator(
  username: string,
  extra: Partial<PublicCreatorListItem> = {},
): PublicCreatorListItem {
  return {
    username,
    displayName: username,
    bio: null,
    avatarUrl: `https://cdn.example/${username}.webp`,
    coverUrl: null,
    city: "Delhi",
    types: ["Chef"],
    categories: [],
    totalFollowers: 12_400,
    platforms: ["INSTAGRAM"],
    startingPricePaise: null,
    isVerified: false,
    ...extra,
  };
}

const three = [creator("asha"), creator("bala", { city: null, types: [] }), creator("chitra")];

let reduced = false;
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce") ? reduced : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  vi.useRealTimers();
  reduced = false;
});

describe("CreatorsHero", () => {
  it("links the spotlight to the first creator and lists the total", () => {
    render(<CreatorsHero spotlight={three} total={30} />);

    expect(screen.getByRole("link", { name: "View asha's profile" })).toHaveAttribute(
      "href",
      "/c/asha",
    );
    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it("rotates to the next creator after the interval", () => {
    vi.useFakeTimers();
    render(<CreatorsHero spotlight={three} total={3} />);
    expect(screen.getByRole("tab", { name: "asha" })).toHaveAttribute("aria-selected", "true");

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByRole("tab", { name: "bala" })).toHaveAttribute("aria-selected", "true");
  });

  it("a dot jumps straight to that creator", async () => {
    const user = userEvent.setup();
    render(<CreatorsHero spotlight={three} total={3} />);

    await user.click(screen.getByRole("tab", { name: "chitra" }));
    expect(screen.getByRole("tab", { name: "chitra" })).toHaveAttribute("aria-selected", "true");
  });

  it("pause stops the rotation", async () => {
    const user = userEvent.setup();
    render(<CreatorsHero spotlight={three} total={3} />);
    await user.click(screen.getByRole("button", { name: "Pause spotlight" }));

    vi.useFakeTimers();
    act(() => {
      vi.advanceTimersByTime(12_000);
    });
    expect(screen.getByRole("tab", { name: "asha" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Play spotlight" })).toBeInTheDocument();
  });

  it("never rotates and hides the pause button under reduced motion", () => {
    reduced = true;
    vi.useFakeTimers();
    render(<CreatorsHero spotlight={three} total={3} />);

    act(() => {
      vi.advanceTimersByTime(12_000);
    });
    expect(screen.getByRole("tab", { name: "asha" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /spotlight/ })).not.toBeInTheDocument();
  });

  it("renders the copy without a spotlight when nobody has a photo", () => {
    render(<CreatorsHero spotlight={[]} total={0} />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });
});
