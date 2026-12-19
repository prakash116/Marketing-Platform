/**
 * Soft drifting gradient blobs and a faint dot grid behind the hero. CSS only: the blobs run
 * `blob-drift` (48–64 s), and the global reduce-motion rule freezes them.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-dot-grid text-white/[0.06]" />
      <div className="absolute -top-1/4 -left-[10%] size-[60%] rounded-full bg-accent-500/40 blur-3xl motion-safe:animate-blob-drift" />
      <div className="absolute top-1/3 -right-[15%] size-[55%] rounded-full bg-coral-500/30 blur-3xl motion-safe:animate-blob-drift-slow" />
      <div className="absolute -bottom-1/3 left-1/3 size-[50%] rounded-full bg-tint-mint/20 blur-3xl motion-safe:animate-blob-drift" />
    </div>
  );
}
