/**
 * A phone, drawn in CSS, to hold the hero's chat.
 *
 * WhatsApp is the one product on this site that lives entirely inside a phone,
 * so the hero shows one instead of the floating white card the other feature
 * pages use.
 */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[310px]">
      <div className="relative rounded-[2.5rem] bg-slate-900 p-2.5 shadow-[0_40px_80px_-30px_rgb(2_6_23/0.8)] ring-1 ring-white/10">
        {/* the speaker slot, so the shape reads as a phone and not a rounded box */}
        <span
          aria-hidden="true"
          className="absolute top-4 left-1/2 z-20 h-1.5 w-16 -translate-x-1/2 rounded-full bg-white/20"
        />
        <div className="overflow-hidden rounded-[2rem] bg-white dark:bg-[#0f1a16]">{children}</div>
      </div>
      {/* the side buttons */}
      <span
        aria-hidden="true"
        className="absolute top-28 -left-0.5 h-12 w-1 rounded-l-sm bg-slate-700"
      />
      <span
        aria-hidden="true"
        className="absolute top-24 -right-0.5 h-8 w-1 rounded-r-sm bg-slate-700"
      />
    </div>
  );
}
