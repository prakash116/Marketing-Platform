import * as Sentry from "@sentry/nextjs";
import { serveTunnelIntegration } from "@sentry/nextjs";

/**
 * Server-side error reporting (Node runtime and the proxy/edge runtime).
 *
 * `register` runs once per server instance before the first request. The DSN is
 * read from the public variable so the browser and server report to the same
 * project; when it is unset nothing is initialised.
 */
export function register(): void {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_APP_ENV ?? "development",
    tracesSampleRate: process.env.NEXT_PUBLIC_APP_ENV === "production" ? 0.1 : 1.0,

    // Answers the browser's tunnelled events (see tunnel: true in
    // instrumentation-client.ts) and forwards them to Sentry server-side.
    integrations: [serveTunnelIntegration()],
    // The server sees auth cookies and bearer tokens; never ship them. v11
    // does not attach them by default, and beforeSend enforces it regardless.
    beforeSend(event) {
      if (event.request) {
        delete event.request.cookies;
        delete event.request.headers;
        delete event.request.data;
      }
      return event;
    },
  });
}

/** Reports errors thrown while rendering a route or running a route handler. */
export const onRequestError = Sentry.captureRequestError;
