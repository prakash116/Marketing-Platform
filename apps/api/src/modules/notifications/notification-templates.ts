/** Rendered output ready for `MailService.send`. */
export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface NotificationEmailInput {
  title: string;
  body: string;
  /** App-relative path, e.g. "/creator/jobs/abc123". Absent = no button. */
  link: string | null;
  /** Origin to prefix `link` with, e.g. "https://aurevia.in". */
  appUrl: string;
}

/** `title`/`body` can contain user-controlled text (a job title, revision feedback, ...). */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * One small branded template for every notification type. The spec asks for "simple branded
 * templates", not a template-per-event system — `title`/`body` already carry the per-event copy
 * (built by `NotificationsService`'s callers), so this just wraps them consistently.
 */
export function renderNotificationEmail(input: NotificationEmailInput): RenderedEmail {
  const url = input.link ? `${input.appUrl}${input.link}` : input.appUrl;
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <p style="margin:0 0 16px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#16a34a;">Aurevia</p>
      <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">${escapeHtml(input.title)}</h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">${escapeHtml(input.body)}</p>
      ${
        input.link
          ? `<a href="${url}" style="display:inline-block;padding:10px 20px;border-radius:8px;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;">Open in Aurevia</a>`
          : ""
      }
      <p style="margin:32px 0 0;font-size:12px;color:#94a3b8;">You're receiving this because you have an Aurevia account. Turn off email for this type of update in Settings &gt; Notifications.</p>
    </div>
  </body>
</html>`;
  const text = `${input.title}\n\n${input.body}${input.link ? `\n\n${url}` : ""}`;
  return { subject: input.title, html, text };
}
