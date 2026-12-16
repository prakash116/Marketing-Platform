import { ImageResponse } from "next/og";

import { landingCopy } from "@/app/(marketing)/copy";
import { BRAND_NAME } from "@/config/brand";

export const runtime = "nodejs";

/**
 * 1200×630 Open Graph card for `/`: dark surface, brand gradient title phrase. Colours are
 * the landing tokens (`surface-dark`, `accent-400/600`, `coral-500`) written out because
 * `next/og` renders outside the stylesheet.
 */
export function GET() {
  const { hero } = landingCopy;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#1c1f2a",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -160,
          right: -120,
          width: 520,
          height: 520,
          borderRadius: 9999,
          background: "radial-gradient(circle, rgba(128,137,255,0.45), transparent 70%)",
        }}
      />
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, fontWeight: 700 }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: "linear-gradient(135deg, #8089ff, #4f46e5, #ff7a59)",
          }}
        />
        {BRAND_NAME}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          <span>{hero.titleStart}&nbsp;</span>
          <span
            style={{
              backgroundImage: "linear-gradient(90deg, #8089ff, #6366f1, #ff7a59)",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {hero.titleHighlight}
          </span>
        </div>
        <div style={{ fontSize: 30, color: "rgba(255,255,255,0.8)", maxWidth: 900 }}>
          {hero.subtitle}
        </div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
