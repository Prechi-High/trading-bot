import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Calendar, Check, CreditCard, Headphones, KeyRound, List, Lock, Settings, Shield, Sparkles, Wallet } from "lucide-react";
import { Shell } from "@/components/desk/shell";
import { levelById, money, signedMoney } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/account")({
  component: AccountPage,
});

function AccountPage() {
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const initials = profile.name.split(" ").map((part) => part[0]).join("").slice(0, 2);
  const plan = cycle ? levelById(cycle.level).name : "No plan";

  return (
    <Shell>
      <p className="text-sm font-semibold text-brand">Account</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Your Account</h1>
      <p className="mt-1 text-sm text-slate">Manage your profile, wallet, and account settings.</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center gap-4">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-lg font-semibold text-brand">{initials}</span>
            <div>
              <h2 className="text-xl font-semibold">{profile.name}</h2>
              <p className="text-sm text-slate">{profile.email}</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">
                <span className="size-1.5 rounded-full bg-success" /> Simulation member <Check className="size-3" />
              </span>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-3">
            <Meta icon={Calendar} label="Member Since" value="Nov 27, 2026" />
            <Meta icon={Shield} label="Account Status" value="Active" good />
            <Meta icon={Sparkles} label="Trading Level" value={plan} />
          </div>
        </article>
        <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
          <h2 className="text-2xl font-semibold">Your Account is in this preview</h2>
          <p className="mt-2 max-w-xs text-sm text-white/80">Balances stay on this device. There is no external wallet and no payment to verify.</p>
          <Link to="/support" className="mt-5 inline-flex h-10 items-center rounded-full border border-white/30 px-4 text-sm font-semibold">
            Security notes →
          </Link>
        </article>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <p className="flex items-center gap-2 text-sm text-slate"><Wallet className="size-4 text-brand" /> Withdrawable Balance</p>
          <p className="mt-2 text-3xl font-semibold">{money(withdrawable)}</p>
          <p className="text-sm text-slate">Available inside the simulation</p>
          <Link to="/withdrawal" className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-surface">
            <ArrowUpFromLine className="size-4" /> Withdraw
          </Link>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <p className="flex items-center gap-2 text-sm text-slate"><LayersIcon /> Deposit / Trading Balance</p>
          <p className="mt-2 text-3xl font-semibold">{money(trading)}</p>
          <p className="text-sm text-slate">For trading and plans</p>
          <Link to="/deposit" className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-surface">
            <CreditCard className="size-4" /> Deposit
          </Link>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-brand" /> Quick Actions</h2>
          <div className="mt-3 divide-y divide-line text-sm">
            <Action to="/transactions" icon={List} title="View Transactions" text="Check the simulated history" />
            <Action to="/tasks" icon={List} title="Bonus tasks" text="Play-money goals inside the desk" />
            <Action to="/withdrawal" icon={Wallet} title="Withdrawal desk" text="Move play funds only" />
            <Action to="/forgot" icon={KeyRound} title="Change Password" text="Reset the password stored on this device" />
            <Action to="/admin" icon={List} title="Admin portal" text="Review tasks, deposits, and withdrawals in the preview" />
            <Action to="/support" icon={Headphones} title="Contact Support" text="Get help from our team" />
          </div>
        </article>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <article className="overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="flex items-center gap-2 font-semibold"><List className="size-4 text-brand" /> Transactions</h2>
            <Link to="/transactions" className="text-sm font-semibold text-brand">View All →</Link>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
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
                    <td className={entry.amountCents < 0 ? "px-3 py-3 font-semibold text-danger" : "px-3 py-3 font-semibold text-success"}>{signedMoney(entry.amountCents)}</td>
                    <td className="px-5 py-3"><span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">Completed</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Settings className="size-4 text-brand" /> Wallet & Security</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span><Lock className="mr-2 inline size-4 text-brand" /> Networks</span>
              <span className="text-slate">None connected</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span><Shield className="mr-2 inline size-4 text-brand" /> Security</span>
              <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">On this device</span>
            </li>
            <li>
              <Link to="/support" className="flex items-center justify-between">
                <span><Settings className="mr-2 inline size-4 text-brand" /> Account preferences</span>
                <span className="text-slate">→</span>
              </Link>
            </li>
          </ul>
          <p className="mt-4 text-xs text-slate">No crypto wallet is linked. Deposits and withdrawals only change the simulated balances.</p>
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
