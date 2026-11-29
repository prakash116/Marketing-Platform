/**
 * Lighthouse CI.
 *
 * Non-blocking for now: every assertion is a `warn`, so CI publishes the report
 * as an artifact without failing the build. To make it blocking, change
 * `assertions` levels from "warn" to "error" (see docs/testing.md) — do that
 * once the numbers have been stable for a few runs, or the first slow CI runner
 * will block an unrelated PR.
 *
 * Mobile preset: the emulated slow 4G + mid-tier CPU is the honest number for an
 * India-first product, and it is always worse than the desktop score.
 */
module.exports = {
  ci: {
    collect: {
      // The production standalone server, the same one e2e uses.
      startServerCommand: "pnpm start",
      startServerReadyPattern: "Ready in",
      startServerReadyTimeout: 120000,
      url: [
        "http://localhost:3000/",
        "http://localhost:3000/login",
        "http://localhost:3000/design-system",
      ],
      numberOfRuns: 3,
      settings: {
        preset: "desktop",
        emulatedFormFactor: "mobile",
        throttlingMethod: "simulate",
        // The report is about our code, not about an uninstalled analytics key.
        skipAudits: ["uses-http2", "canonical"],
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 0.85 }],
        "categories:accessibility": ["warn", { minScore: 0.95 }],
        "categories:best-practices": ["warn", { minScore: 0.95 }],
        "categories:seo": ["warn", { minScore: 0.95 }],
      },
    },
    upload: {
      // No LHCI server: the HTML reports are uploaded as a CI artifact instead.
      target: "filesystem",
      outputDir: "./.lighthouseci",
      reportFilenamePattern: "%%PATHNAME%%-report.%%EXTENSION%%",
    },
  },
};
