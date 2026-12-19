import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Without this, components rendered in one test remain mounted in the next,
// and queries like getByRole start seeing duplicate elements.
afterEach(() => {
  cleanup();
});

// jsdom has no IntersectionObserver; `motion`'s whileInView needs one. Nothing is ever
// reported as intersecting, so viewport-triggered animation stays in its initial state.
class NoopIntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}
if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = NoopIntersectionObserver;
}

// jsdom has no layout, so scrollIntoView (used by the workflow step bar) is a no-op stub.
Element.prototype.scrollIntoView = () => {};
Element.prototype.scrollTo = () => {};
