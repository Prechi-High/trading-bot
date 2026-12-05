import { createFileRoute, Link } from "@tanstack/react-router";
import { Headphones, Shield } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/tasks/$id")({
  component: TaskDetail,
});

function TaskDetail() {
  const { id } = Route.useParams();
  const trading = useDesk((s) => s.tradingCents);
  const depositTaskCents = useDesk((s) => s.depositTaskCents);
  const referrals = useDesk((s) => s.referrals.length);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const completedTaskIds = useDesk((s) => s.completedTaskIds);
  const joinedAt = useDesk((s) => s.joinedAt);
  const claimTask = useDesk((s) => s.claimTask);

  const hasActivated = Boolean(cycle) || ledger.some((e) => e.kind === "activation");

  const config =
    id === "volume"
      ? {
          title: "Trading Plan Activation Task",
          description: "Activate any Auto Trade plan to earn a $20.00 bonus.",
          targetLabel: "1 Plan",
          progressLabel: hasActivated ? "1 Plan" : "0 Plans",
          remainingLabel: hasActivated ? "0 Plans" : "1 Plan",
          pct: hasActivated ? 100 : 0,
          eligible: hasActivated,
          rewardCents: 2000,
          source: "Task Bonus: Trading Activation",
          actionTo: "/auto-trade" as const,
          actionLabel: "Go to Auto Trade",
        }
      : id === "referral"
        ? {
            title: "Referral Task",
            description: "Invite 3 friends using your referral code to earn a $15.00 bonus.",
            targetLabel: "3 Referrals",
            progressLabel: `${Math.min(referrals, 3)} Referrals`,
            remainingLabel: `${Math.max(0, 3 - referrals)} left`,
            pct: Math.min(100, Math.round((referrals / 3) * 100)),
            eligible: referrals >= 3,
            rewardCents: 1500,
            source: "Task Bonus: 3 Referrals",
            actionTo: "/referral" as const,
            actionLabel: "Open Referral Hub",
          }
        : {
            title: "Deposit Task – Level Up Bonus",
            description: "Deposit $500.00 into your trading balance to claim a $25.00 bonus.",
            targetLabel: "$500.00",
            progressLabel: money(Math.min(depositTaskCents, 50000)),
            remainingLabel: money(Math.max(0, 50000 - depositTaskCents)),
            pct: Math.min(100, Math.round((depositTaskCents / 50000) * 100)),
            eligible: depositTaskCents >= 50000,
            rewardCents: 2500,
            source: "Task Bonus: Deposit Level Up",
            actionTo: "/deposit" as const,
            actionLabel: "Deposit Funds",
          };

  const claimed = completedTaskIds.includes(id);

  async function claim() {
    if (claimed) return;
    if (!config.eligible) {
      toast.error("Complete the task target first before claiming.");
      return;
    }
    const res = await claimTask(id, config.rewardCents, config.source);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`${money(config.rewardCents)} bonus added to your trading balance.`);
  }

  const assignedDate = joinedAt
    ? new Date(joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "Today";

  return (
    <Shell>
      <Link to="/tasks" className="inline-flex items-center py-1 text-sm font-semibold text-brand">← Back to Bonus Task Center</Link>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">{config.title}</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">{config.description}</p>

      <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 lg:grid-cols-[1fr_1fr]">
        <article className="hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface lg:block">
          <p className="text-xs font-semibold uppercase">Assigned task</p>
          <h2 className="mt-3 text-3xl font-semibold">{config.title}</h2>
          <p className="mt-2 text-sm text-white/80">{config.description}</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="grid grid-cols-3 gap-2 text-xs sm:gap-3 sm:text-sm">
            <p><span className="block text-slate">Target</span><span className="font-semibold tabular-nums">{config.targetLabel}</span></p>
            <p><span className="block text-slate">Progress</span><span className="font-semibold tabular-nums">{config.progressLabel}</span></p>
            <p><span className="block text-slate">Remaining</span><span className="font-semibold tabular-nums text-success">{config.remainingLabel}</span></p>
          </div>
          <p className="mt-3 text-xs text-slate sm:mt-4 sm:text-sm">Trading balance <span className="font-semibold tabular-nums text-ink">{money(trading)}</span></p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link to={config.actionTo} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-line text-sm font-semibold whitespace-nowrap">{config.actionLabel}</Link>
            <button
              type="button"
              onClick={claim}
              disabled={claimed || !config.eligible}
              className="h-11 flex-1 rounded-xl bg-brand px-4 text-sm font-semibold whitespace-nowrap text-surface disabled:opacity-40"
            >
              {claimed ? "Bonus Claimed" : `Claim ${money(config.rewardCents)} Bonus`}
            </button>
          </div>
        </article>
      </div>

      <article className="mt-3 rounded-3xl border border-line bg-surface p-4 sm:mt-4 sm:p-5">
        <div className="flex items-center justify-between text-sm">
          <h2 className="font-semibold">Task Progress</h2>
          <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold tabular-nums text-brand">{config.pct}% complete</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-brand-soft"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${config.pct}%` }} /></div>
        <p className="mt-2 text-xs text-slate sm:text-sm">
          {claimed
            ? "You have completed this task and received the bonus."
            : config.eligible
              ? "Target reached! You can claim your bonus now."
              : `${config.progressLabel} completed (${config.remainingLabel} remaining).`}
        </p>
      </article>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-4 text-xs sm:p-5 sm:text-sm">
          <h2 className="text-sm font-semibold sm:text-base">Rules</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-slate">
            <li>Progress updates automatically from your real account actions.</li>
            <li>Each task reward can be claimed once after reaching the target.</li>
            <li>Claimed rewards are credited to your trading balance and saved to your ledger.</li>
          </ol>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 text-xs sm:p-5 sm:text-sm">
          <h2 className="text-sm font-semibold sm:text-base">Task Details</h2>
          <dl className="mt-3 space-y-2">
            <div className="flex justify-between gap-3"><dt className="text-slate">Name</dt><dd className="text-right font-medium">{config.title}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate">Reward</dt><dd className="font-semibold tabular-nums text-success">{money(config.rewardCents)} bonus</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate">Assigned</dt><dd>{assignedDate}</dd></div>
          </dl>
        </article>
      </div>
      <article className="mt-4 hidden flex-col gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm"><Shield className="size-4 text-brand" /> Rewards are synced directly to your Ally Invest account.</p>
        <Link to="/support" className="inline-flex h-10 items-center gap-2 rounded-full border border-brand px-3 text-sm font-semibold text-brand"><Headphones className="size-4" /> Contact Support →</Link>
      </article>
    </Shell>
  );
}
