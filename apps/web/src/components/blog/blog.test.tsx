import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  BlogArticle,
  BlogIndex,
  POSTS_BY_DATE,
  blogIndexJsonLd,
  formatPostDate,
  postJsonLd,
  sectionId,
} from "./blog";
import { POST_SLUGS, blogCopy as copy, isPostSlug } from "./copy";

describe("blog", () => {
  it("orders newest first and formats dates for India", () => {
    const dates = POSTS_BY_DATE.map((s) => copy.posts[s].date);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(formatPostDate("2026-12-15")).toBe("15 December 2026");
    expect(isPostSlug("not-a-post")).toBe(false);
  });

  it("the index shows one featured guide and lists the rest", () => {
    render(<BlogIndex />);
    const links = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(links).toEqual(POSTS_BY_DATE.map((s) => `/blog/${s}`));
  });

  it.each(POST_SLUGS)(
    "%s renders every section with a contents link and ends with things to do",
    (slug) => {
      const p = copy.posts[slug];
      render(<BlogArticle slug={slug} />);
      const toc = screen.getByRole("navigation", { name: copy.article.tocLabel });
      const tocLinks = within(toc).getAllByRole("link");
      expect(tocLinks).toHaveLength(p.sections.length);
      p.sections.forEach((s, i) => {
        expect(tocLinks[i]).toHaveAttribute("href", `#${sectionId(slug, i)}`);
        expect(screen.getByRole("heading", { level: 2, name: s.heading })).toHaveAttribute(
          "id",
          sectionId(slug, i),
        );
      });
      const aside = screen.getByRole("complementary", { name: copy.article.doTodayLabel });
      expect(within(aside).getAllByRole("listitem").length).toBeGreaterThanOrEqual(3);
    },
  );

  it("ships BlogPosting and Blog structured data", () => {
    const slug = POST_SLUGS[0];
    expect(postJsonLd(slug, "https://x.test")).toMatchObject({
      "@type": "BlogPosting",
      datePublished: copy.posts[slug].date,
    });
    expect(blogIndexJsonLd("https://x.test").blogPost).toHaveLength(4);
  });

  it("gives every guide a cover named after its slug, on the index and on the article", () => {
    const index = render(<BlogIndex />);
    const [featured] = POSTS_BY_DATE;
    expect(
      decodeURIComponent(
        screen.getByRole("img", { name: copy.posts[featured!].coverAlt }).getAttribute("src") ?? "",
      ),
    ).toContain(`/images/blog/${featured}.webp`);
    index.unmount();
    for (const slug of POST_SLUGS) {
      const { unmount } = render(<BlogArticle slug={slug} />);
      expect(
        decodeURIComponent(
          screen.getByRole("img", { name: copy.posts[slug].coverAlt }).getAttribute("src") ?? "",
        ),
      ).toContain(`/images/blog/${slug}.webp`);
      unmount();
    }
  });
});
