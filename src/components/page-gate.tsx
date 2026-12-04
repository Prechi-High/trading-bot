import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Full-page gate: shows a layout-matching skeleton until the document,
 * fonts, and images are ready, then reveals the real page in one step.
 * Prevents progressive/broken first paint on every route.
 */
export function PageGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    let cancelled = false;
    setReady(false);

    async function waitUntilReady() {
      const minDelay = new Promise((r) => window.setTimeout(r, 220));
      const fonts = document.fonts?.ready ?? Promise.resolve();
      const load = new Promise<void>((resolve) => {
        if (document.readyState === "complete") resolve();
        else window.addEventListener("load", () => resolve(), { once: true });
      });

      await Promise.all([minDelay, fonts, load]);
      await new Promise((r) => window.setTimeout(r, 60));

      if (!cancelled) setReady(true);
    }

    void waitUntilReady();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <>
      {!ready ? <AppSkeleton /> : null}
      <div
        style={{
          visibility: ready ? "visible" : "hidden",
          opacity: ready ? 1 : 0,
          transition: "opacity 180ms ease",
        }}
        aria-hidden={!ready}
      >
        {children}
      </div>
    </>
  );
}

function AppSkeleton() {
  return (
    <div className="fixed inset-0 z-[100] flex bg-paper" aria-busy="true" aria-label="Loading">
      {/* Sidebar skeleton */}
      <aside className="hidden w-[240px] shrink-0 flex-col border-r border-line bg-surface p-4 sm:flex">
        <div className="flex items-center gap-3">
          <div className="skeleton size-10 rounded-xl" />
          <div className="space-y-2">
            <div className="skeleton h-4 w-24 rounded-md" />
            <div className="skeleton h-3 w-16 rounded-md" />
          </div>
        </div>
        <div className="mt-8 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl px-2 py-2">
              <div className="skeleton size-5 rounded-md" />
              <div className="skeleton h-3.5 rounded-md" style={{ width: `${70 + (i % 3) * 16}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-auto space-y-2">
          <div className="skeleton h-10 w-full rounded-xl" />
          <div className="skeleton h-8 w-28 rounded-lg" />
        </div>
      </aside>

      {/* Main skeleton */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="skeleton size-9 rounded-xl sm:hidden" />
            <div className="space-y-1.5">
              <div className="skeleton h-3 w-20 rounded-md" />
              <div className="skeleton h-5 w-40 rounded-md sm:w-52" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="skeleton size-9 rounded-full" />
            <div className="skeleton size-9 rounded-full" />
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-hidden p-4 sm:p-6">
          {/* Greeting / title */}
          <div className="space-y-2">
            <div className="skeleton h-3 w-32 rounded-md" />
            <div className="skeleton h-7 w-56 rounded-lg sm:w-72" />
            <div className="skeleton h-3 w-40 rounded-md" />
          </div>

          {/* Balance cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-3xl border border-line bg-surface p-4">
                <div className="flex items-center gap-2">
                  <div className="skeleton size-8 rounded-xl" />
                  <div className="skeleton h-3 w-24 rounded-md" />
                </div>
                <div className="skeleton mt-3 h-7 w-28 rounded-md" />
                <div className="skeleton mt-2 h-3 w-20 rounded-md" />
              </div>
            ))}
          </div>

          {/* Hero / chart panel */}
          <div className="rounded-[1.65rem] border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="skeleton size-11 rounded-2xl" />
                <div className="space-y-2">
                  <div className="skeleton h-3 w-24 rounded-md" />
                  <div className="skeleton h-5 w-36 rounded-md" />
                </div>
              </div>
              <div className="skeleton h-7 w-20 rounded-full" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-2xl bg-brand-mist p-3.5">
                  <div className="skeleton h-3 w-16 rounded-md" />
                  <div className="skeleton mt-2 h-6 w-20 rounded-md" />
                </div>
              ))}
            </div>
            <div className="skeleton mt-5 h-32 w-full rounded-2xl" />
          </div>

          {/* Secondary row */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl border border-line bg-surface p-4">
              <div className="skeleton h-4 w-32 rounded-md" />
              <div className="skeleton mt-3 h-2 w-full rounded-full" />
              <div className="skeleton mt-2 h-3 w-40 rounded-md" />
            </div>
            <div className="rounded-3xl border border-line bg-surface p-4">
              <div className="skeleton h-4 w-28 rounded-md" />
              <div className="skeleton mt-3 h-16 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
