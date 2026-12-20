import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingCopy } from "@/app/(marketing)/copy";

import { HeroSearch } from "./hero-search";

const copy = landingCopy.hero.search;

describe("HeroSearch", () => {
  it("is a GET form to the creator directory with a platform select and a query field", () => {
    render(<HeroSearch />);
    const form = screen.getByRole("search", { name: copy.label });
    expect(form).toHaveAttribute("action", "/creators");
    expect(form).toHaveAttribute("method", "get");
    const platform = screen.getByRole("combobox", { name: copy.platformLabel });
    expect(platform).toHaveTextContent(copy.platforms.any);
    expect(screen.getByRole("searchbox", { name: copy.label })).toHaveAttribute("name", "q");
    expect(screen.getByRole("button", { name: copy.submit })).toHaveAttribute("type", "submit");
  });

  it("will not submit an empty or whitespace-only query", () => {
    render(<HeroSearch />);
    const q = screen.getByRole<HTMLInputElement>("searchbox", { name: copy.label });
    expect(q).toBeRequired();
    expect(q.checkValidity()).toBe(false);
    q.value = "   ";
    expect(q.checkValidity()).toBe(false);
    q.value = "food";
    expect(q.checkValidity()).toBe(true);
  });
});
