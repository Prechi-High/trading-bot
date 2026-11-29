import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, Headphones, Shield, Target, Users } from "lucide-react";
import { Shell } from "@/components/desk/shell";
import { money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/tasks/")({
  component: TasksPage,
});

function TasksPage() {
  const trading = useDesk((s) => s.tradingCents);
  const referrals = useDesk((s) => s.referrals.length);
  const depositDone = Math.min(trading, 50000);
  const depositLeft = Math.max(0, 50000 - depositDone);
  const depositPct = Math.round((depositDone / 50000) * 100);

  return (
    <Shell>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Bonus Task Center</h1>
      <p className="mt-1 text-sm text-slate">Play-money tasks inside this desk. Completing one adds a simulated bonus. It does not unlock a real payout.</p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
          <h2 className="text-3xl font-semibold">Complete Your Task & Earn a Bonus</h2>
          <p className="mt-3 text-sm text-white/80">Bonuses stay in the trading balance. Nothing is deposited from a bank or a wallet.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Deposit Task – Level Up Bonus</h2>
            <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">{depositLeft === 0 ? "Complete" : "In Progress"}</span>
          </div>
          <p className="mt-1 text-sm text-slate">Reach $500 of play funds in the trading balance to add a $25 play bonus.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <p><span className="block text-slate">Target</span><span className="font-semibold">$500.00</span></p>
            <p><span className="block text-slate">Current</span><span className="font-semibold">{money(depositDone)}</span></p>
            <p><span className="block text-slate">Bonus</span><span className="font-semibold text-success">$25.00</span></p>
            <p><span className="block text-slate">Remaining</span><span className="text-xl font-semibold">{money(depositLeft)}</span></p>
          </div>
          <div className="mt-3 h-2 rounded-full bg-brand-soft"><div className="h-full rounded-full bg-brand" style={{ width: `${depositPct}%` }} /></div>
          <Link to="/tasks/$id" params={{ id: "deposit" }} className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Open task</Link>
        </article>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Assigned Tasks</h2>
          <ul className="mt-3 space-y-2">
            <TaskRow to="deposit" title="Deposit Task – Level Up Bonus" text="Reach $500 in play funds for a $25 bonus." status={depositLeft === 0 ? "Complete" : "In Progress"} extra={`${depositPct}%`} />
            <TaskRow to="volume" title="Trading Volume Task" text="A simulated volume goal. It does not place market orders." status="Not Started" extra="0%" />
            <TaskRow to="referral" title="Referral Task" text="Refer 3 people inside this preview for a $15 play bonus." status={referrals >= 3 ? "In Progress" : "Not Started"} extra={`${Math.min(referrals, 3)}/3`} />
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Task History</h2>
          <ul className="mt-3 space-y-3 text-sm">
            <li className="flex items-start justify-between gap-3"><span><Check className="mr-1 inline size-4 text-success" /> Deposit Task – Starter Bonus<br /><span className="text-xs text-slate">Play funds only</span></span><span className="text-success">+$10.00</span></li>
            <li className="flex items-start justify-between gap-3"><span><Users className="mr-1 inline size-4 text-brand" /> Referral Task<br /><span className="text-xs text-slate">Sample history</span></span><span className="text-success">+$15.00</span></li>
            <li className="flex items-start justify-between gap-3"><span><Target className="mr-1 inline size-4 text-slate" /> Trading Volume Task<br /><span className="text-xs text-slate">Did not reach target</span></span><span className="text-slate">Expired</span></li>
          </ul>
        </article>
      </div>
      <article className="mt-4 flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm"><Shield className="mt-0.5 size-4 text-brand" /> Rewards on this page are play money credited in the desk.</p>
        <Link to="/support" className="inline-flex h-10 items-center gap-2 rounded-full border border-brand px-3 text-sm font-semibold text-brand"><Headphones className="size-4" /> Contact Support →</Link>
      </article>
    </Shell>
  );
}

function TaskRow({ to, title, text, status, extra }: { to: string; title: string; text: string; status: string; extra: string }) {
  return (
    <li>
      <Link to="/tasks/$id" params={{ id: to }} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3">
        <span>
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-slate">{text}</span>
        </span>
        <span className="shrink-0 text-right text-xs font-semibold text-brand">{status}<br />{extra}</span>
      </Link>
    </li>
  );
}
