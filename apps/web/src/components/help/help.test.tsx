import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { helpCopy as copy } from "./copy";
import { helpJsonLd, helpWhatsappHref } from "./help-page";
import { HelpSearch } from "./help-search";

const total = copy.topics.reduce((n, t) => n + t.items.length, 0);

describe("help centre", () => {
  it("has five topics with distinct questions and no rates in the answers", () => {
    expect(copy.topics).toHaveLength(5);
    const qs = copy.topics.flatMap((t) => t.items.map((i) => i.q));
    expect(new Set(qs).size).toBe(qs.length);
    for (const t of copy.topics) for (const i of t.items) expect(i.a).not.toMatch(/\d+\s?%|₹\s?\d/);
  });

  it("shows every question until the visitor types, then narrows", () => {
    const { container } = render(<HelpSearch />);
    expect(container.querySelectorAll("details")).toHaveLength(total);
    fireEvent.change(screen.getByLabelText(copy.hero.searchLabel), {
      target: { value: "gst invoice" },
    });
    const open = container.querySelectorAll("details");
    expect(open.length).toBeGreaterThan(0);
    expect(open.length).toBeLessThan(total);
    open.forEach((d) => expect(d).toHaveAttribute("open"));
    fireEvent.change(screen.getByLabelText(copy.hero.searchLabel), { target: { value: "zzqx" } });
    expect(screen.getByRole("status")).toHaveTextContent(copy.hero.noResults);
  });

  it("the topic rail filters to one topic", () => {
    const { container } = render(<HelpSearch />);
    fireEvent.click(screen.getByRole("button", { name: copy.topics[3].title }));
    expect(container.querySelectorAll("details")).toHaveLength(copy.topics[3].items.length);
    expect(screen.getByRole("button", { name: copy.topics[3].title })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("ships one FAQPage over all the questions", () => {
    expect(helpJsonLd("https://x.test").mainEntity).toHaveLength(total);
    expect(helpWhatsappHref(undefined)).toBeNull();
  });
});
