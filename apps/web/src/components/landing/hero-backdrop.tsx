/**
 * Backdrop of the hero. CSS only. From top to bottom the surface runs from deep indigo into
 * the page background, so the copy and search sit on a dark field while the creator cards
 * land on a light one. Over that: a fine noise texture, a dot grid that fades out towards the
 * bottom, thin diagonal light streaks and two drifting glows (`blob-drift`, 48�64 s; the
 * global reduce-motion rule freezes them). The dark theme keeps the same shape with its
 * own darker stops.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Dark-to-light wash. */}
      <div className="absolute inset-0 bg-linear-to-b from-[#161436] from-0% via-[#2b2a6e] via-38% to-card to-82% dark:from-[#07061a] dark:via-[#1b1d44]" />
      {/* Soft texture. */}
      <div className="absolute inset-0 bg-noise opacity-[0.16] mix-blend-soft-light" />
      {/* Dot grid, strongest at the top, gone by the lower third. */}
      <div className="absolute inset-0 bg-dot-grid mask-[linear-gradient(to_bottom,black_0%,black_35%,transparent_72%)] text-white/[0.16]" />
      {/* Diagonal light streaks. */}
      <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_38%,rgb(255_255_255/0.05)_45%,transparent_52%,transparent_60%,rgb(255_255_255/0.035)_67%,transparent_74%)]" />
      {/* Glows. */}
      <div className="absolute -top-[30%] -left-[12%] size-[58%] rounded-full bg-accent-500/45 blur-3xl motion-safe:animate-blob-drift dark:bg-accent-500/35" />
      <div className="absolute top-[8%] -right-[18%] size-[56%] rounded-full bg-coral-500/35 blur-3xl motion-safe:animate-blob-drift-slow dark:bg-coral-500/25" />
      <div className="absolute top-[38%] left-[28%] h-[42%] w-[60%] rounded-full bg-tint-peach/40 blur-3xl dark:bg-tint-peach/15" />
      {/* Hairline along the top edge. */}
      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/35 to-transparent" />
    </div>
  );
}
