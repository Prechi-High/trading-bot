import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ClipboardList,
  Home,
  Layers,
  Menu,
  Settings,
  Target,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: Home, exact: true },
  { to: "/admin/users", label: "Users", icon: Users, exact: false },
  { to: "/admin/trading", label: "Trading", icon: Layers, exact: false },
  { to: "/admin/audit", label: "Transactions", icon: ArrowLeftRight, exact: false },
  { to: "/admin/withdrawals", label: "Withdrawals", icon: Wallet, exact: false },
  { to: "/admin/deposits", label: "Deposits", icon: ArrowDownToLine, exact: false },
  { to: "/admin/tasks", label: "Tasks", icon: ClipboardList, exact: false },
  { to: "/admin/assign", label: "Assign Task", icon: Target, exact: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f6f5ff] text-ink">
      <div className="lg:grid lg:grid-cols-[240px_1fr]">
        <aside className={cn("border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-screen lg:border-r", open ? "fixed inset-y-0 z-40 w-72 border-r shadow-xl" : "hidden")}>
          <div className="flex items-center justify-between px-4 py-4">
            <Link to="/" className="font-display text-lg font-semibold">TradeBot</Link>
            <button type="button" className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
          </div>
          <p className="mx-4 mb-3 inline-flex rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">Admin Portal</p>
          <nav className="space-y-1 px-3">
            {NAV.map((item) => {
              const active = item.exact ? path === item.to : path.startsWith(item.to);
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className={cn("flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium", active ? "bg-brand-soft text-brand" : "text-slate")}>
                  <Icon className="size-4" /> {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mx-3 mt-6 rounded-2xl bg-brand-mist p-4 text-sm">
            <p className="font-semibold">Preview only</p>
            <p className="mt-1 text-xs text-slate">Approvals change this admin preview. Nothing is sent to a wallet.</p>
          </div>
        </aside>
        {open ? <button type="button" className="fixed inset-0 z-30 bg-black/30 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
        <div className="min-w-0">
          <header className="flex items-center gap-3 border-b border-line bg-surface/80 px-4 py-3">
            <button type="button" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
            <p className="hidden flex-1 rounded-full border border-line px-3 py-2 text-sm text-slate sm:block">Search this preview</p>
            <div className="ml-auto text-right text-sm">
              <p className="font-semibold">Admin</p>
              <p className="text-xs text-slate">Super Admin</p>
            </div>
          </header>
          <main className="min-w-0 px-4 py-5 sm:px-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
