// Must be imported before anything else in main.ts so Sentry can instrument modules.
import "./load-env";
import * as Sentry from "@sentry/nestjs";

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV ?? "development",
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  });
}
