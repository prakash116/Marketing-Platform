import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { skeletonCopy } from "./copy";
import { CardGridSectionSkeleton, Lines, PageSkeleton, TableSkeleton } from "./primitives";
import { AdminShellSkeleton, AppShellSkeleton } from "./shell-skeleton";

describe("PageSkeleton", () => {
  it("announces once and hides the blocks from assistive tech", () => {
    render(
      <PageSkeleton>
        <Lines count={3} />
      </PageSkeleton>,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent(skeletonCopy.loading);
    expect(status.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe("Lines", () => {
  it("draws the asked number of lines with the last one short", () => {
    const { container } = render(<Lines count={4} />);
    const lines = container.querySelectorAll(".animate-pulse-soft");
    expect(lines).toHaveLength(4);
    expect(lines[3]?.className).toContain("w-1/2");
  });
});

describe("TableSkeleton", () => {
  it("renders a header row plus the asked body rows", () => {
    const { container } = render(<TableSkeleton rows={3} cols={4} />);
    const rows = container.querySelectorAll(".grid");
    expect(rows).toHaveLength(4);
    expect(rows[0]?.querySelectorAll(".animate-pulse-soft")).toHaveLength(4);
  });
});

describe("CardGridSectionSkeleton", () => {
  it("lays out four cards when asked", () => {
    const { container } = render(<CardGridSectionSkeleton cards={4} />);
    expect(container.querySelectorAll(".rounded-2xl.border")).toHaveLength(4);
  });
});

describe("shell skeletons", () => {
  it("draws one nav placeholder per sidebar item", () => {
    const { container } = render(<AppShellSkeleton navItems={9} />);
    expect(container.querySelectorAll("aside .h-10")).toHaveLength(9);
    expect(screen.getByRole("status")).toHaveTextContent(skeletonCopy.loading);
  });

  it("has no sidebar on the admin side", () => {
    const { container } = render(<AdminShellSkeleton />);
    expect(container.querySelector("aside")).toBeNull();
    expect(container.querySelector("header")).not.toBeNull();
  });
});

describe("IndustryHeroSkeleton", () => {
  it("leaves a round square where the 3D scene will draw", async () => {
    const { IndustryHeroSkeleton } = await import("./primitives");
    const { container } = render(<IndustryHeroSkeleton />);
    expect(container.querySelector(".aspect-square.rounded-full")).not.toBeNull();
  });
});

describe("TimelineSectionSkeleton", () => {
  it("draws the asked number of timeline rows", async () => {
    const { TimelineSectionSkeleton } = await import("./primitives");
    const { container } = render(<TimelineSectionSkeleton rows={4} />);
    expect(container.querySelectorAll(".size-10")).toHaveLength(4);
  });
});
