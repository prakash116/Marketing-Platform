import { skeletonCopy } from "./copy";
import { Block, Lines, ListSkeleton, PageTitleSkeleton, StatRowSkeleton } from "./primitives";

/** What the content area of an app page looks like while nothing is known yet. */
export function AppPageBodySkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <PageTitleSkeleton />
      <StatRowSkeleton />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <Block className="h-5 w-40 rounded-md" />
            <Block className="h-3.5 w-16 rounded-full" />
          </div>
          <ListSkeleton rows={4} thumb="square" />
        </div>
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
          <Block className="h-5 w-32 rounded-md" />
          <Lines count={3} />
          <div className="flex gap-2 pt-1">
            <Block className="h-7 w-20 rounded-pill" />
            <Block className="h-7 w-24 rounded-pill" />
          </div>
          <Block className="mt-auto h-10 w-full rounded-pill" />
        </div>
      </div>
    </div>
  );
}

/**
 * The sidebar + header + bottom-nav frame, drawn in placeholder blocks. Shown
 * by the business and creator shells before the session is known, so the
 * first paint is the app's shape instead of a blank screen.
 */
export function AppShellSkeleton({ navItems = 7 }: { navItems?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex min-h-dvh bg-background">
      <span className="sr-only">{skeletonCopy.loading}</span>
      <div aria-hidden="true" className="contents">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
          <div className="flex h-16 items-center gap-2.5 px-4">
            <Block className="size-7 rounded-lg" />
            <Block className="h-4 w-24 rounded-md" />
          </div>
          <div className="flex flex-col gap-1 px-3">
            {Array.from({ length: navItems }, (_, i) => (
              <div key={i} className="flex h-10 items-center gap-3 px-3">
                <Block className="size-[18px] rounded-md" />
                <Block
                  className="h-3.5 rounded-full"
                  style={{ width: `${56 + ((i * 23) % 40)}%` }}
                />
              </div>
            ))}
          </div>
        </aside>
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:h-16 lg:px-6">
            <Block className="size-7 rounded-lg lg:hidden" />
            <div className="flex-1" />
            <Block className="size-10 rounded-full" />
            <Block className="size-9 rounded-full" />
          </header>
          <main className="flex-1 px-4 py-5 lg:px-8 lg:py-8">
            <AppPageBodySkeleton />
          </main>
        </div>
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border bg-card px-2 lg:hidden">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <Block className="size-5.5 rounded-md" />
              <Block className="h-2 w-9 rounded-full" />
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** Header-only frame for the admin side. */
export function AdminShellSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-dvh flex-col bg-background"
    >
      <span className="sr-only">{skeletonCopy.loading}</span>
      <div aria-hidden="true" className="contents">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b border-border bg-card px-4 lg:h-16 lg:px-6">
          <Block className="size-7 rounded-lg" />
          <Block className="h-3.5 w-20 rounded-full" />
          <Block className="h-3.5 w-24 rounded-full" />
          <div className="flex-1" />
          <Block className="size-9 rounded-full" />
        </header>
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-8">
          <AppPageBodySkeleton />
        </main>
      </div>
    </div>
  );
}
