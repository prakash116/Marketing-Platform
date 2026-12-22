import { cn } from "@/lib/utils";

/*
 * Renders a heading's text with one phrase set in the italic serif accent face
 * (Fraunces). The rest keeps the display font, so headings stay bold and plain
 * with a single flourish. The accessible name is unchanged: it is the same text.
 */

export interface AccentTitleProps {
  text: string;
  /** The phrase inside `text` to set in the accent face. Ignored when not found. */
  accent?: string;
  /** "brand" paints the phrase with the brand gradient; "light" suits dark panels. */
  tone?: "brand" | "light";
}

export function AccentTitle({ text, accent, tone = "brand" }: AccentTitleProps) {
  const at = accent ? text.indexOf(accent) : -1;
  if (!accent || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span
        className={cn(
          "pr-[0.08em] font-serif-accent font-semibold tracking-normal italic",
          tone === "brand"
            ? "text-gradient-brand"
            : "bg-linear-to-r from-[#c7d2fe] via-[#f9a8d4] to-[#fdba74] bg-clip-text text-transparent",
        )}
      >
        {accent}
      </span>
      {text.slice(at + accent.length)}
    </>
  );
}
