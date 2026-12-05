import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SectionNav } from "./section-nav";
import { sectionId } from "./sections";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
const observers: { cb: Callback; targets: Element[] }[] = [];

beforeEach(() => {
  observers.length = 0;
  class FakeObserver {
    targets: Element[] = [];
    constructor(private readonly cb: Callback) {
      observers.push({ cb, targets: this.targets });
    }
    observe(el: Element) {
      this.targets.push(el);
    }
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function mountPage() {
  return render(
    <>
      <div id="portfolio-nav-sentinel" />
      <SectionNav sections={["about", "work", "rates"]} />
      <section id={sectionId("about")} />
      <section id={sectionId("work")} />
      <section id={sectionId("rates")} />
    </>,
  );
}

describe("SectionNav", () => {
  it("renders a link per rendered section and starts hidden", () => {
    mountPage();
    const nav = screen.getByRole("navigation", { name: "On this page" });
    expect(nav).toHaveAttribute("data-visible", "false");
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "#section-about",
      "#section-work",
      "#section-rates",
    ]);
  });

  it("appears once the sentinel scrolls out, and highlights the section that passed the top", () => {
    mountPage();
    const [sentinelObserver, spyObserver] = observers;
    act(() => {
      sentinelObserver!.cb([{ isIntersecting: false }]);
    });
    expect(screen.getByRole("navigation")).toHaveAttribute("data-visible", "true");

    act(() => {
      spyObserver!.cb([
        {
          target: document.getElementById(sectionId("about"))!,
          boundingClientRect: { top: -400 } as DOMRect,
        },
        {
          target: document.getElementById(sectionId("work"))!,
          boundingClientRect: { top: 20 } as DOMRect,
        },
        {
          target: document.getElementById(sectionId("rates"))!,
          boundingClientRect: { top: 900 } as DOMRect,
        },
      ]);
    });
    expect(screen.getByRole("link", { name: "Work" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "About" })).not.toHaveAttribute("aria-current");
  });

  it("renders nothing with no sections", () => {
    const { container } = render(<SectionNav sections={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
