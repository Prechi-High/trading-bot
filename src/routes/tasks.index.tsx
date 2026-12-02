import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronRight, Clock, Headphones, Shield } from "lucide-react";
import { Shell } from "@/components/desk/shell";
import { money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/tasks/")({
  component: TasksPage,
});

function TasksPage() {
  const depositDone = useDesk((s) => s.depositTaskCents);
  const referrals = useDesk((s) => s.referrals.length);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const completedTaskIds = useDesk((s) => s.completedTaskIds);

  const depositLeft = Math.max(0, 50000 - depositDone);
  const depositPct = Math.min(100, Math.round((depositDone / 50000) * 100));
  const hasActivated = Boolean(cycle) || ledger.some((e) => e.kind === "activation");

  const depositClaimed = completedTaskIds.includes("deposit");
  const volumeClaimed = completedTaskIds.includes("volume");
  const referralClaimed = completedTaskIds.includes("referral");

  const taskHistory = ledger.filter(
    (entry) =>
      entry.source.includes("Bonus") ||
      entry.source.includes("Task") ||
      entry.source.includes("Referral milestone"),
  );

  return (
    <Shell>
      <h1 className="page-title font-display font-semibold tracking-tight sm:text-4xl">Bonus Task Center</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Complete account goals to earn bonus rewards credited to your trading balance.</p>

      <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-[0.8fr_1.2fr]">
        <article className="card-surface hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface lg:block">
          <h2 className="text-3xl font-semibold">Complete Your Task & Earn a Bonus</h2>
          <p className="mt-3 text-sm text-white/80">Claimed task bonuses are credited directly to your trading balance and recorded in your ledger.</p>
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold sm:text-xl">Deposit Task – Level Up Bonus</h2>
            <span className="text-xs font-semibold text-success">
              {depositClaimed ? "Claimed" : depositLeft === 0 ? "Ready to Claim" : "In Progress"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate sm:text-sm">Deposit at least $500.00 into your trading balance to claim a $25.00 bonus.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 sm:text-sm">
            <p><span className="block text-slate">Target</span><span className="font-mono font-semibold tabular-nums">$500.00</span></p>
            <p><span className="block text-slate">Current</span><span className="font-mono font-semibold tabular-nums">{money(depositDone)}</span></p>
            <p><span className="block text-slate">Bonus</span><span className="font-mono font-semibold tabular-nums text-success">$25.00</span></p>
            <p><span className="block text-slate">Remaining</span><span className="font-mono text-lg font-semibold tabular-nums sm:text-xl">{money(depositLeft)}</span></p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-soft"><div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${depositPct}%` }} /></div>
          <Link to="/tasks/$id" params={{ id: "deposit" }} className="btn-tactile mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-surface shadow-xs hover:bg-brand-deep sm:w-auto">Open task</Link>
        </article>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-2">
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Assigned Tasks</h2>
          <ul className="mt-3 space-y-2.5">
            <TaskRow
              to="deposit"
              title="Deposit Task – Level Up Bonus"
              text="Deposit $500.00 total to earn a $25.00 bonus."
              status={depositClaimed ? "Claimed" : depositLeft === 0 ? "Ready" : "In Progress"}
              extra={`${depositPct}%`}
            />
            <TaskRow
              to="volume"
              title="Trading Plan Activation Task"
              text="Activate any Auto Trade plan to earn a $20.00 bonus."
              status={volumeClaimed ? "Claimed" : hasActivated ? "Ready" : "Not Started"}
              extra={hasActivated ? "1/1" : "0/1"}
            />
            <TaskRow
              to="referral"
              title="Referral Task"
              text="Refer 3 friends with your code for a $15.00 bonus."
              status={referralClaimed ? "Claimed" : referrals >= 3 ? "Ready" : referrals > 0 ? "In Progress" : "Not Started"}
              extra={`${Math.min(referrals, 3)}/3`}
            />
          </ul>
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Task History</h2>
          {taskHistory.length === 0 ? (
            <p className="mt-3 text-sm text-slate">No task bonuses claimed yet. Complete a task to see your reward history here.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {taskHistory.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3">
                  <span>
                    <Check className="mr-1 inline size-4 text-success" /> {item.source}
                    <br />
                    <span className="text-xs text-slate">
                      {new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-success">+{money(item.amountCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
      <article className="card-surface mt-4 hidden flex-col gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm"><Shield className="mt-0.5 size-4 text-brand" /> Completed task rewards are saved to your account ledger.</p>
        <Link to="/support" className="btn-tactile inline-flex h-10 items-center gap-2 rounded-full border border-brand px-3 text-sm font-semibold text-brand hover:bg-brand-soft"><Headphones className="size-4" /> Contact Support →</Link>
      </article>
    </Shell>
  );
}

function TaskRow({ to, title, text, status, extra }: { to: string; title: string; text: string; status: string; extra: string }) {
  return (
    <li>
      <Link to="/tasks/$id" params={{ id: to }} className="card-surface card-interactive group flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5">
        <span>
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-slate">{text}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-right font-mono text-xs font-semibold text-brand">
          <span>
            {status}<br />{extra}
          </span>
          <ChevronRight className="size-4 text-slate transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand" />
        </span>
      </Link>
    </li>
  );
}
