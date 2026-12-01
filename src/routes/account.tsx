import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Calendar, Check, CreditCard, Headphones, KeyRound, List, Lock, LogOut, Settings, Shield, Sparkles, Wallet } from "lucide-react";
import { Shell } from "@/components/desk/shell";
import { levelById, money, signedMoney } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/account")({
  component: AccountPage,
});

function AccountPage() {
  const navigate = useNavigate();
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const joinedAt = useDesk((s) => s.joinedAt);
  const status = useDesk((s) => s.status);
  const logout = useDesk((s) => s.logout);

  const initials =
    profile.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "TR";
  const plan = cycle ? levelById(cycle.level).name : "No plan";
  const joinedLabel = joinedAt
    ? new Date(joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—";

  function handleLogout() {
    logout();
    void navigate({ to: "/login" });
  }

  return (
    <Shell>
      <p className="text-xs font-semibold text-brand sm:text-sm">Account</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Your Account</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Manage your profile, wallet, and account settings.</p>

      <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.2fr_1fr]">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-base font-semibold text-brand sm:size-16 sm:text-lg">{initials}</span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold sm:text-xl">{profile.name || "Trader"}</h2>
                <p className="truncate text-xs text-slate sm:text-sm">{profile.email}</p>
                <span className={status === "Blocked" ? "mt-1.5 inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger" : "mt-1.5 inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success"}>
                  <span className={status === "Blocked" ? "size-1.5 rounded-full bg-danger" : "size-1.5 rounded-full bg-success"} /> {status} member <Check className="size-3" />
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-line px-3 text-xs font-semibold whitespace-nowrap text-slate hover:text-ink sm:text-sm"
            >
              <LogOut className="size-4" /> Log Out
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm sm:mt-5 sm:grid-cols-3">
            <Meta icon={Calendar} label="Member Since" value={joinedLabel} />
            <Meta icon={Shield} label="Account Status" value={status} good={status === "Active"} />
            <div className="col-span-2 sm:col-span-1">
              <Meta icon={Sparkles} label="Trading Level" value={plan} />
            </div>
          </div>
        </article>
        <article className="hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface lg:block">
          <h2 className="text-2xl font-semibold">Your Account is Synced</h2>
          <p className="mt-2 max-w-xs text-sm text-white/80">Your profile, balances, active plans, and ledger history are stored directly in your database.</p>
          <Link to="/support" className="mt-5 inline-flex h-10 items-center rounded-full border border-white/30 px-4 text-sm font-semibold">
            Security & support →
          </Link>
        </article>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-4 xl:grid-cols-3">
        <article className="rounded-3xl border border-line bg-surface p-3.5 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs text-slate sm:text-sm"><Wallet className="size-4 shrink-0 text-brand" /> <span className="truncate">Withdrawable</span></p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums sm:mt-2 sm:text-3xl">{money(withdrawable)}</p>
          <p className="hidden text-sm text-slate sm:block">Available to withdraw</p>
          <Link to="/withdrawal" className="mt-3 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand text-xs font-semibold whitespace-nowrap text-surface sm:mt-4 sm:text-sm">
            <ArrowUpFromLine className="size-4" /> Withdraw
          </Link>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-3.5 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs text-slate sm:text-sm"><LayersIcon /> <span className="truncate">Trading Balance</span></p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums sm:mt-2 sm:text-3xl">{money(trading)}</p>
          <p className="hidden text-sm text-slate sm:block">For trading and plans</p>
          <Link to="/deposit" className="mt-3 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand text-xs font-semibold whitespace-nowrap text-surface sm:mt-4 sm:text-sm">
            <CreditCard className="size-4" /> Deposit
          </Link>
        </article>
        <article className="col-span-2 rounded-3xl border border-line bg-surface p-4 sm:p-5 xl:col-span-1">
          <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-brand" /> Quick Actions</h2>
          <div className="mt-2 divide-y divide-line text-sm sm:mt-3">
            <Action to="/transactions" icon={List} title="View Transactions" text="Review your complete ledger history" />
            <Action to="/tasks" icon={List} title="Bonus tasks" text="Track milestones and claim bonuses" />
            <Action to="/withdrawal" icon={Wallet} title="Withdrawal desk" text="Withdraw available earnings" />
            <Action to="/forgot" icon={KeyRound} title="Change Password" text="Update your account password" />
            <Action to="/admin" icon={List} title="Admin portal" text="Manage users, deposits, and withdrawals" />
            <Action to="/support" icon={Headphones} title="Contact Support" text="Get help from our team" />
          </div>
        </article>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-2">
        <article className="overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="flex items-center justify-between px-4 pt-4 sm:px-5 sm:pt-5">
            <h2 className="flex items-center gap-2 font-semibold"><List className="size-4 text-brand" /> Transactions</h2>
            <Link to="/transactions" className="text-xs font-semibold whitespace-nowrap text-brand sm:text-sm">View All →</Link>
          </div>
          {ledger.length === 0 ? (
            <p className="p-4 text-sm text-slate sm:p-5">No transactions yet. Deposits, trading income, and withdrawals will appear here.</p>
          ) : (
            <>
              <ul className="mt-2 divide-y divide-line md:hidden">
                {ledger.slice(0, 4).map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium capitalize">{entry.kind}</p>
                      <p className="text-xs text-slate">
                        {new Date(entry.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={entry.amountCents < 0 ? "font-semibold tabular-nums text-danger" : "font-semibold tabular-nums text-success"}>
                        {signedMoney(entry.amountCents)}
                      </p>
                      <span className={entry.status === "rejected" ? "inline-block rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-semibold text-danger" : entry.status === "pending" ? "inline-block rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning" : "inline-block rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success"}>
                        {entry.status === "rejected" ? "Rejected" : entry.status === "pending" ? "Pending" : "Completed"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate">
                    <tr>
                      <th className="px-5 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Amount</th>
                      <th className="px-5 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.slice(0, 4).map((entry) => (
                      <tr key={entry.id} className="border-t border-line">
                        <td className="px-5 py-3">{new Date(entry.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                        <td className="px-3 py-3 capitalize">{entry.kind}</td>
                        <td className={entry.amountCents < 0 ? "px-3 py-3 font-semibold tabular-nums text-danger" : "px-3 py-3 font-semibold tabular-nums text-success"}>{signedMoney(entry.amountCents)}</td>
                        <td className="px-5 py-3">
                          <span className={entry.status === "rejected" ? "rounded-full bg-danger/10 px-2 py-1 text-xs font-semibold text-danger" : entry.status === "pending" ? "rounded-full bg-warning/15 px-2 py-1 text-xs font-semibold text-warning" : "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success"}>
                            {entry.status === "rejected" ? "Rejected" : entry.status === "pending" ? "Pending" : "Completed"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Settings className="size-4 text-brand" /> Wallet & Security</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span><Lock className="mr-2 inline size-4 text-brand" /> Referral Code</span>
              <span className="font-semibold">{profile.code || "—"}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span><Shield className="mr-2 inline size-4 text-brand" /> Storage</span>
              <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">Cloud Database</span>
            </li>
            <li>
              <Link to="/support" className="flex min-h-10 items-center justify-between">
                <span><Settings className="mr-2 inline size-4 text-brand" /> Account preferences</span>
                <span className="text-slate">→</span>
              </Link>
            </li>
          </ul>
          <p className="mt-4 text-xs text-slate">All account transactions and balances are persisted per account.</p>
        </article>
      </div>
    </Shell>
  );
}

function LayersIcon() {
  return <ArrowDownToLine className="size-4 text-brand" />;
}

function Meta({ icon: Icon, label, value, good }: { icon: typeof Shield; label: string; value: string; good?: boolean }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-xs text-slate"><Icon className="size-3" /> {label}</p>
      <p className={good ? "font-semibold text-success" : "font-semibold"}>{value}</p>
    </div>
  );
}

function Action({ to, icon: Icon, title, text }: { to: "/transactions" | "/withdrawal" | "/forgot" | "/support" | "/tasks" | "/admin"; icon: typeof List; title: string; text: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 py-3">
      <span className="flex size-9 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-xs text-slate">{text}</span>
      </span>
      <span className="text-slate">›</span>
    </Link>
  );
}
