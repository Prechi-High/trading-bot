import { createFileRoute, Link } from "@tanstack/react-router";
import { Headphones, Shield } from "lucide-react";
import { useState } from "react";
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
  const done = useDesk((s) => Math.min(s.depositTaskCents, 50000));
  const addFunds = useDesk((s) => s.addFunds);
  const [claimed, setClaimed] = useState(false);
  const target = 50000;
  const left = Math.max(0, target - done);
  const pct = Math.round((done / target) * 100);

  function claim() {
    if (claimed) return;
    if (id !== "deposit") {
      toast.message("This task is a preview only.");
      return;
    }
    if (left > 0) {
      const result = addFunds(left);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
    }
    const bonus = addFunds(2500);
    if (!bonus.ok) {
      toast.error(bonus.error);
      return;
    }
    setClaimed(true);
    toast.success("$25.00 play bonus added");
  }

  const title = id === "volume" ? "Trading Volume Task" : id === "referral" ? "Referral Task" : "Deposit Task – Level Up Bonus";

  return (
    <Shell>
      <Link to="/tasks" className="text-sm font-semibold text-brand">← Back to Bonus Task Center</Link>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Task Detail</h1>
      <p className="mt-1 text-sm text-slate">Play-money progress only. No external deposit is required.</p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
          <p className="text-xs font-semibold uppercase">Assigned task</p>
          <h2 className="mt-3 text-3xl font-semibold">{title}</h2>
          <p className="mt-2 text-sm text-white/80">
            {id === "deposit" ? "Reach $500 in the simulated trading balance to add a $25 play bonus." : "This task is shown for the layout. It does not move real money."}
          </p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <p><span className="block text-slate">Target</span><span className="font-semibold">$500.00</span></p>
            <p><span className="block text-slate">Progress</span><span className="font-semibold">{money(done)}</span></p>
            <p><span className="block text-slate">Remaining</span><span className="font-semibold text-success">{money(left)}</span></p>
          </div>
          <p className="mt-4 text-sm text-slate">Trading balance {money(trading)}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link to="/deposit" className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-line text-sm font-semibold">Add play funds</Link>
            <button type="button" onClick={claim} disabled={claimed} className="h-11 flex-1 rounded-xl bg-brand text-sm font-semibold text-surface disabled:opacity-40">{claimed ? "Bonus added" : "Add the $25 play bonus"}</button>
          </div>
        </article>
      </div>

      <article className="mt-4 rounded-3xl border border-line bg-surface p-5">
        <div className="flex items-center justify-between text-sm">
          <h2 className="font-semibold">Task Progress</h2>
          <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">{pct}% of $500</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-brand-soft"><div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} /></div>
        <p className="mt-2 text-sm text-slate">{money(done)} of the $500 target is already in the trading balance. {money(left)} still to go.</p>
      </article>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-5 text-sm">
          <h2 className="font-semibold">Rules</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-slate">
            <li>Use play funds only. Do not send crypto or pay a fee.</li>
            <li>The trading balance is the target, not an external wallet.</li>
            <li>The $25 bonus is added inside this simulation.</li>
            <li>It does not raise a real withdrawal limit.</li>
          </ol>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5 text-sm">
          <h2 className="font-semibold">Task Details</h2>
          <dl className="mt-3 space-y-2">
            <div className="flex justify-between gap-3"><dt className="text-slate">Name</dt><dd className="text-right">{title}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate">Reward</dt><dd className="font-semibold text-success">$25.00 play bonus</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate">Assigned</dt><dd>Nov 29, 2026</dd></div>
          </dl>
        </article>
      </div>
      <article className="mt-4 flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm"><Shield className="size-4 text-brand" /> Rewards are credited only as play money.</p>
        <Link to="/support" className="inline-flex h-10 items-center gap-2 rounded-full border border-brand px-3 text-sm font-semibold text-brand"><Headphones className="size-4" /> Contact Support →</Link>
      </article>
    </Shell>
  );
}
