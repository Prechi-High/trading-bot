import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Bell, Bot, ChartColumn, Headphones, Home, Layers, LogOut, Search, UserRound, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useDeskReady } from "@/lib/desk/use-desk";
import { useDesk } from "@/lib/desk/store";

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/income", label: "Income", icon: ChartColumn },
  { to: "/auto-trade", label: "Trade", icon: Layers },
  { to: "/referral", label: "Referral", icon: Users },
  { to: "/account", label: "Profile", icon: UserRound },
] as const;

const QUICK_ROUTES = [
  { to: "/home", label: "Dashboard Home", hint: "Balances & AI cycle status" },
  { to: "/auto-trade", label: "Auto Trade Plans", hint: "Levels 0–5 & yield rates" },
  { to: "/income", label: "Income Overview", hint: "Analytics & daily payouts" },
  { to: "/referral", label: "Referral Hub", hint: "Invite link & milestones" },
  { to: "/deposit", label: "Deposit Funds", hint: "Add to trading balance" },
  { to: "/withdrawal", label: "Withdraw Earnings", hint: "Request available payout" },
  { to: "/transactions", label: "Transactions Ledger", hint: "Full account history & CSV" },
  { to: "/tasks", label: "Bonus Task Center", hint: "Earn account rewards" },
  { to: "/account", label: "Profile & Security", hint: "Account status & settings" },
  { to: "/support", label: "Support Desk", hint: "Contact our team" },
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
  const isHome = path === "/home";
  const name = useDesk((s) => s.profile.name) || "Trader";
  const ledgerCount = useDesk((s) => s.ledger.length);
  const deskHydrated = useDesk((s) => s.hydrated);
  const logout = useDesk((s) => s.logout);
  const first = name.split(" ")[0] ?? name;
  const initials = `${first.slice(0, 1)}${name.split(" ")[1]?.slice(0, 1) ?? ""}`.toUpperCase() || "T";
  const isTelegram = typeof window !== "undefined" && Boolean(
    (window as Window & { Telegram?: { WebApp?: unknown } }).Telegram?.WebApp,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const normalized = searchQuery.trim().toLowerCase();
  const matches = normalized
    ? QUICK_ROUTES.filter(
        (item) =>
          item.label.toLowerCase().includes(normalized) ||
          item.hint.toLowerCase().includes(normalized),
      ).slice(0, 5)
    : QUICK_ROUTES.slice(0, 4);

  function handleLogout() {
    if (isTelegram) return;
    logout();
    void navigate({ to: "/login" });
  }

  function goQuickRoute(to: (typeof QUICK_ROUTES)[number]["to"]) {
    setSearchQuery("");
    setSearchFocused(false);
    void navigate({ to });
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className={cn("fixed inset-y-0 left-0 z-30 w-[228px] flex-col border-r border-line bg-white/90 px-4 py-5 backdrop-blur-xl", isHome ? "hidden" : "hidden lg:flex")}>
        <Link to="/home" className="group flex items-center px-1">
          <img
            src="/ally-invest/ally-invest-logo-new-upload.webp"
            alt="Ally Invest"
            onError={(event) => { event.currentTarget.src = "/assets/aistudio/Ally_Invest_Gradient_Logo_31e36206.png"; }}
            className="h-auto w-[143px] max-w-[143px] object-contain transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </Link>
        <nav className="mt-8 flex flex-col gap-1.5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(path, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "btn-tactile relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  active ? "bg-brand text-ink font-semibold shadow-sm" : "text-slate hover:bg-brand-mist hover:text-ink",
                )}
              >
                {active ? <span className="absolute left-1.5 h-6 w-1 rounded-full bg-ink" aria-hidden="true" /> : null}
                <Icon className="size-5" strokeWidth={active ? 2.1 : 1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="card-surface mt-auto rounded-2xl border border-line bg-brand-mist p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Headphones className="size-4 text-brand" /> Need Help?
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate">Get support or talk to our team anytime.</p>
          <Link to="/support" className="btn-tactile mt-3 inline-flex h-9 items-center rounded-full bg-brand px-3 text-xs font-semibold text-ink hover:bg-brand-deep">
            Contact Support →
          </Link>
          <div className="mt-3 flex gap-2 text-brand/80">
            <Bot className="size-4" />
            <Users className="size-4" />
            <Headphones className="size-4" />
          </div>
        </div>
      </aside>

      <div className={cn("min-w-0", !isHome && "lg:pl-[220px]")}>
        {!isHome ? <header className={cn(
          "sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-4 backdrop-blur-md md:h-auto md:gap-3 md:px-6 md:py-3",
          "border-line bg-white/92",
        )}>
          <Link to="/home" className="group flex shrink-0 items-center lg:hidden">
            <img
              src="/ally-invest/ally-invest-logo-new-upload.webp"
              alt="Ally Invest"
              onError={(event) => { event.currentTarget.src = "/assets/aistudio/Ally_Invest_Gradient_Logo_31e36206.png"; }}
              className="h-auto w-[143px] max-w-[143px] object-contain"
            />
          </Link>

          <div className="relative ml-auto hidden md:block">
            <label className="flex h-11 w-72 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm text-slate transition-all focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/12">
              <Search className="size-4 shrink-0" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matches[0]) {
                    e.preventDefault();
                    goQuickRoute(matches[0].to);
                  } else if (e.key === "Escape") {
                    setSearchFocused(false);
                  }
                }}
                placeholder="Jump to page (Trade, Deposit...)"
                className="w-full bg-transparent text-ink outline-none placeholder:text-slate"
              />
            </label>
            {searchFocused ? (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-surface/95 p-1.5 shadow-xl backdrop-blur-md">
                {matches.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-slate">No matching section found.</p>
                ) : (
                  matches.map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        goQuickRoute(item.to);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:bg-brand-mist"
                    >
                      <span>
                        <span className="block text-sm font-medium text-ink">{item.label}</span>
                        <span className="block text-xs text-slate">{item.hint}</span>
                      </span>
                      <ArrowRight className="size-3.5 text-brand" />
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
          <Link
            to="/transactions"
            className={cn(
              "btn-tactile relative ml-auto flex size-10 shrink-0 items-center justify-center rounded-2xl border md:ml-0",
              isHome ? "border-white/10 bg-white/10 text-white hover:bg-white/15" : "border-line bg-surface hover:border-brand/50",
            )}
            aria-label="Activity"
          >
            <Bell className="size-4" />
            {ledgerCount > 0 ? <span className="absolute top-2 right-2 size-2 rounded-full bg-brand" /> : null}
          </Link>
          <Link
            to="/account"
            className={cn(
            "btn-tactile flex shrink-0 items-center gap-2 rounded-full border p-1 sm:pr-3",
            isHome ? "border-white/10 bg-white/10 hover:bg-white/15" : "border-line bg-surface hover:border-brand/50",
          )}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-ink">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm leading-tight font-semibold">{name}</span>
              <span className={cn("block text-xs", isHome ? "text-white/60" : "text-slate")}>Member</span>
            </span>
          </Link>
          {!isTelegram ? (
            <button
              type="button"
              onClick={handleLogout}
              className={cn(
                "btn-tactile flex size-10 shrink-0 items-center justify-center rounded-2xl border",
                isHome ? "border-white/10 bg-white/10 text-white hover:bg-white/15" : "border-line bg-surface text-slate hover:border-danger/30 hover:text-ink",
              )}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="size-4" />
            </button>
          ) : null}
        </header> : null}
        <main className={isHome ? "overflow-x-hidden bg-transparent p-0 pb-24" : "app-main overflow-x-hidden px-4 py-5 pb-32 md:px-6 md:py-7 lg:pb-10"}>{children}</main>
      </div>

      {deskHydrated ? (
      <nav className="pb-safe fixed inset-x-3 bottom-3 z-30 flex items-end justify-around rounded-3xl border border-line bg-white/95 px-2 pt-2 pb-2 shadow-[0_14px_40px_rgba(15,23,42,0.16)] backdrop-blur-xl lg:hidden">
        {NAV.map((item, i) => {
          const Icon = item.icon;
          const active = isActive(path, item.to);
          const isCenter = i === 2;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
                active ? "text-ink" : "text-slate",
              )}
            >
              {isCenter ? (
                <span className="flex size-12 -translate-y-3 items-center justify-center rounded-2xl bg-brand text-surface shadow-lg">
                  <Icon className="size-6" strokeWidth={2.2} />
                </span>
              ) : (
                <Icon className={cn("size-5", active && "text-brand")} strokeWidth={active ? 2.2 : 1.75} />
              )}
              <span className={isCenter ? "-mt-2" : ""}>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      ) : null}
    </div>
  );
}
