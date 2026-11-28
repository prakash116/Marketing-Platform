"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary: catches errors thrown by the root layout itself, which
 * `error.tsx` cannot. It replaces the whole document, so it must render its own
 * <html> and <body> and cannot use the app's providers, fonts or Tailwind
 * layers — hence the inline styles.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          background: "#f8fafc",
          color: "#0f172a",
        }}
      >
        <main style={{ maxWidth: "32rem", textAlign: "center" }}>
          <p
            style={{
              margin: "0 0 0.5rem",
              fontSize: "0.75rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#b42318",
            }}
          >
            Something went wrong
          </p>
          <h1 style={{ margin: "0 0 0.75rem", fontSize: "1.5rem", lineHeight: 1.3 }}>
            We could not load the application
          </h1>
          <p style={{ margin: "0 0 1.5rem", color: "#475467", lineHeight: 1.6 }}>
            The error has been logged. Reloading usually fixes it; contact support if it keeps
            happening.
          </p>
          {error.digest ? (
            <p style={{ margin: "0 0 1.5rem", fontSize: "0.75rem", color: "#667085" }}>
              Reference: <code>{error.digest}</code>
            </p>
          ) : null}
          {/* next/link cannot be used here: global-error replaces the whole
              document and renders outside the router, so a plain anchor (a full
              page load) is the only thing that can work. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            style={{
              display: "inline-block",
              padding: "0.625rem 1.25rem",
              borderRadius: "0.5rem",
              background: "#0f172a",
              color: "#fff",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Reload
          </a>
        </main>
      </body>
    </html>
  );
}
