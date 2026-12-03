import { renderNotificationEmail } from "./notification-templates";

describe("renderNotificationEmail", () => {
  it("includes a button linking to appUrl + link", () => {
    const result = renderNotificationEmail({
      title: "You've been hired!",
      body: "A business hired you for Summer Collection Reel.",
      link: "/creator/work/abc123",
      appUrl: "https://aurevia.in",
    });
    expect(result.subject).toBe("You've been hired!");
    expect(result.html).toContain("https://aurevia.in/creator/work/abc123");
    expect(result.text).toContain("https://aurevia.in/creator/work/abc123");
  });

  it("omits the button when there is no link", () => {
    const result = renderNotificationEmail({
      title: "Verification approved",
      body: "Your creator profile is now verified.",
      link: null,
      appUrl: "https://aurevia.in",
    });
    expect(result.html).not.toContain("Open in Aurevia");
    expect(result.text).not.toContain("https://aurevia.in");
  });

  // title/body can carry user-controlled text (a job title, revision feedback), so the
  // template must never let it inject markup into the email HTML.
  it("escapes HTML in title and body", () => {
    const result = renderNotificationEmail({
      title: "<script>alert(1)</script>",
      body: 'Feedback: "too dark" & needs a <b>redo</b>',
      link: null,
      appUrl: "https://aurevia.in",
    });
    expect(result.html).not.toContain("<script>");
    expect(result.html).toContain("&lt;script&gt;");
    expect(result.html).not.toContain("<b>redo</b>");
    expect(result.html).toContain("&amp;");
    expect(result.html).toContain("&quot;");
  });

  it("the plain-text alternative is not HTML-escaped", () => {
    const result = renderNotificationEmail({
      title: "Hired & ready",
      body: "Go say hi!",
      link: null,
      appUrl: "https://aurevia.in",
    });
    expect(result.text).toContain("Hired & ready");
  });
});
