import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Bot, ChartColumn, Headphones, Home, Layers, LogOut, Search, UserRound, Users } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useDeskReady } from "@/lib/desk/use-desk";
import { useDesk } from "@/lib/desk/store";

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/auto-trade", label: "Trade", icon: Layers },
  { to: "/income", label: "Income", icon: ChartColumn },
  { to: "/referral", label: "Referral", icon: Users },
  { to: "/account", label: "Profile", icon: UserRound },
] as const;

function isActive(path: string, to: string) {
  if (to === "/home") return path === "/home";
  if (to === "/auto-trade") return path === "/auto-trade" || path.startsWith("/activate");
  if (to === "/account") return path === "/account" || path === "/deposit" || path === "/withdrawal" || path === "/transactions" || path.startsWith("/tasks");
  return path === to;
}

export function Shell({ children }: { children: ReactNode }) {
  useDeskReady();
  const navigate = useNavigate();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const name = useDesk((s) => s.profile.name) || "Trader";
  const ledgerCount = useDesk((s) => s.ledger.length);
  const logout = useDesk((s) => s.logout);
  const first = name.split(" ")[0] ?? name;
  const initials = `${first.slice(0, 1)}${name.split(" ")[1]?.slice(0, 1) ?? ""}`.toUpperCase() || "T";

  function handleLogout() {
    logout();
    void navigate({ to: "/login" });
  }

  return (
    <div className="min-h-screen bg-[#f6f5fb] text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
        <Link to="/home" className="flex items-center gap-2 px-2 text-lg font-semibold tracking-tight">
          <Bars />
          TradeBot
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(path, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                  active ? "bg-brand-soft text-brand" : "text-slate hover:bg-brand-mist",
                )}
              >
                <Icon className="size-5" strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-line p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Headphones className="size-4 text-brand" /> Need Help?
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate">Get support or talk to our team anytime.</p>
          <Link to="/support" className="mt-3 inline-flex h-9 items-center rounded-full border border-brand px-3 text-xs font-semibold text-brand">
            Contact Support →
          </Link>
          <div className="mt-3 flex gap-2 text-brand">
            <Bot className="size-4" />
            <Users className="size-4" />
            <Headphones className="size-4" />
          </div>
        </div>
      </aside>

      <div className="lg:pl-[220px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-[#f6f5fb]/90 px-4 backdrop-blur md:h-auto md:gap-3 md:px-6 md:py-3">
          <Link to="/home" className="flex items-center gap-2 text-base font-semibold tracking-tight lg:hidden">
            <Bars /> TradeBot
          </Link>
          <label className="ml-auto hidden h-11 min-w-72 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm text-slate md:flex">
            <Search className="size-4" />
            <input placeholder="Search anything..." className="w-full bg-transparent outline-none" />
          </label>
          <Link
            to="/transactions"
            className="relative ml-auto flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface md:ml-0"
            aria-label="Activity"
          >
            <Bell className="size-4" />
            {ledgerCount > 0 ? <span className="absolute top-2 right-2 size-2 rounded-full bg-brand" /> : null}
          </Link>
          <div className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface p-1 sm:pr-3">
            <span className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-semibold leading-tight">{name}</span>
              <span className="block text-xs text-slate">Member</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-slate hover:text-ink"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </header>
        <main className="overflow-x-hidden px-4 py-4 pb-24 md:px-6 md:py-6 lg:pb-10">{children}</main>
      </div>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(path, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative flex h-14 flex-col items-center justify-center gap-1 px-0.5 text-[10px] leading-none font-medium whitespace-nowrap transition-colors",
                active ? "font-semibold text-brand" : "text-slate",
              )}
            >
              <Icon className="size-5" strokeWidth={active ? 2.2 : 1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function Bars() {
  return (
    <span className="flex h-5 items-end gap-0.5" aria-hidden="true">
      <span className="h-2 w-1 rounded-sm bg-brand" />
      <span className="h-3 w-1 rounded-sm bg-brand" />
      <span className="h-4 w-1 rounded-sm bg-brand" />
      <span className="h-5 w-1 rounded-sm bg-brand" />
    </span>
  );
}
