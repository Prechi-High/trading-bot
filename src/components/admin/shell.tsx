import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  ClipboardList,
  Crown,
  Home,
  Layers,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { signOutAdmin } from "@/lib/admin/session";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: Home, exact: true },
  { to: "/admin/users", label: "Users", icon: Users, exact: false },
  { to: "/admin/trading", label: "Trading", icon: Layers, exact: false },
  { to: "/admin/referral", label: "Referral & Milestones", icon: Users, exact: false },
  { to: "/admin/audit", label: "Transactions", icon: ArrowLeftRight, exact: false },
  { to: "/admin/withdrawals", label: "Withdrawals", icon: Wallet, exact: false, badge: true },
  { to: "/admin/tasks", label: "Tasks & Bonuses", icon: ClipboardList, exact: false },
  { to: "/admin/trading", label: "VIP / Levels", icon: Crown, exact: false },
  { to: "/admin/audit", label: "Reports", icon: BarChart3, exact: false },
  { to: "/admin/settings", label: "System", icon: Settings, exact: false },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pending = useAdmin((s) => s.withdrawals.filter((row) => row.status === "Pending review").length);

  useEffect(() => {
    void useAdmin.getState().hydrateFromServer();
  }, []);

  function search(event: FormEvent) {
    event.preventDefault();
    navigate({ to: "/admin/users", search: { q: query } });
    setOpen(false);
  }

  function signOut() {
    signOutAdmin();
    navigate({ to: "/admin/login" });
  }

  return (
    <div className="min-h-screen bg-[#f6f5ff] text-ink">
      <div className="lg:grid lg:grid-cols-[220px_1fr]">
        <aside className={cn("border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r", open ? "fixed inset-y-0 z-40 flex w-72 flex-col border-r shadow-xl" : "hidden")}>
          <div className="flex items-center justify-between px-4 py-3.5">
            <Link to="/" className="inline-flex items-center">
              <img
                src="/assets/aistudio/Ally_Invest_Ribbon_Logo__1__6c4a3d16.png"
                alt="Ally Invest"
                className="h-14 w-auto object-contain"
              />
            </Link>
            <button type="button" className="flex size-10 items-center justify-center rounded-xl text-slate hover:bg-brand-mist lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
          </div>
          <p className="mx-4 mb-3 inline-flex w-fit rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">Admin Portal</p>
          <form onSubmit={search} className="mx-3 mb-3 flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-base sm:hidden">
            <Search className="size-4 shrink-0 text-slate" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users" className="w-full bg-transparent outline-none" />
          </form>
          <nav className="space-y-1 overflow-y-auto px-3">
            {NAV.map((item) => {
              const active = item.exact ? path === item.to : path.startsWith(item.to);
              const Icon = item.icon;
              return (
                <Link key={item.label} to={item.to} onClick={() => setOpen(false)} className={cn("flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium", active ? "bg-brand-soft text-brand" : "text-slate")}>
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {"badge" in item && pending > 0 ? <span className="rounded-full bg-danger px-1.5 text-[10px] font-semibold text-white tabular-nums">{pending}</span> : null}
                </Link>
              );
            })}
          </nav>
          <div className="mx-3 mt-auto mb-4 rounded-2xl bg-brand-mist p-4 text-sm">
            <p className="font-semibold">Database Sync</p>
            <p className="mt-1 text-xs text-slate">Connected to live member accounts and ledger states.</p>
          </div>
        </aside>
        {open ? <button type="button" className="fixed inset-0 z-30 bg-black/30 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
        <div className="min-w-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface/95 px-4 backdrop-blur-md sm:gap-3">
            <button type="button" className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
            <Link to="/" className="inline-flex shrink-0 items-center lg:hidden">
              <img
                src="/assets/aistudio/Ally_Invest_Gradient_Logo_31e36206.png"
                alt="Ally Invest"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand lg:hidden">Admin</span>
            <form onSubmit={search} className="hidden min-w-0 flex-1 items-center gap-2 rounded-full border border-line px-3 py-2 text-sm sm:flex">
              <Search className="size-4 text-slate" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users" className="w-full bg-transparent outline-none" />
            </form>
            <Bell className="ml-auto size-5 shrink-0 text-slate sm:ml-0" />
            <div className="hidden text-right text-sm sm:block">
              <p className="font-semibold leading-tight">Admin</p>
              <p className="text-xs text-slate">Super Admin</p>
            </div>
            <button type="button" onClick={signOut} className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-slate hover:bg-brand-mist" aria-label="Sign out">
              <LogOut className="size-4" />
            </button>
          </header>
          <main className="min-w-0 overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5">{children}</main>
        </div>
      </div>
    </div>
  );
}
