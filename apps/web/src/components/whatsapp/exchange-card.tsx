import { CheckCheck } from "lucide-react";

type Exchange = {
  readonly title: string;
  readonly text: string;
  readonly incoming: string | null;
  readonly outgoing: string;
  readonly chips: readonly string[] | null;
};

/**
 * One automation, shown as the conversation it produces rather than as an icon
 * and a paragraph. Some start with the customer writing in; the rest are
 * messages the business sends on its own, so `incoming` may be absent.
 */
export function ExchangeCard({ item }: { item: Exchange }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[0_18px_40px_-30px_rgb(15_23_42/0.45)]">
      <div className="border-b border-border px-5 pt-5 pb-4">
        <h3 className="font-display text-[19px] leading-7 font-extrabold tracking-tight text-foreground">
          {item.title}
        </h3>
        <p className="mt-2 text-[14.5px] leading-6 text-text-secondary">{item.text}</p>
      </div>

      {/* The chat itself, on the faint paper every messaging app uses. */}
      <div className="relative flex-1 bg-[#efe7dd] px-4 py-4 dark:bg-[#0f1a16]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(rgb(15_23_42/0.06)_1px,transparent_1px)] bg-size-[14px_14px] dark:bg-[radial-gradient(rgb(255_255_255/0.05)_1px,transparent_1px)]"
        />
        <div className="relative flex flex-col gap-2">
          {item.incoming ? (
            <p className="max-w-[88%] self-start rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-[13.5px] leading-5 text-slate-800 shadow-sm dark:bg-[#1f2c28] dark:text-slate-100">
              {item.incoming}
            </p>
          ) : null}

          <div className="max-w-[92%] self-end rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 shadow-sm dark:bg-[#144d37]">
            <p className="text-[13.5px] leading-5 text-slate-800 dark:text-slate-50">
              {item.outgoing}
            </p>
            {item.chips ? (
              <ul className="mt-2 flex flex-wrap gap-1.5 border-t border-emerald-900/10 pt-2 dark:border-white/10">
                {item.chips.map((chip) => (
                  <li
                    key={chip}
                    className="rounded-pill bg-white/80 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-900 dark:bg-white/10 dark:text-emerald-100"
                  >
                    {chip}
                  </li>
                ))}
              </ul>
            ) : null}
            <span className="mt-1 flex items-center justify-end gap-1 text-emerald-700/80 dark:text-emerald-200/70">
              <CheckCheck aria-hidden="true" className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
