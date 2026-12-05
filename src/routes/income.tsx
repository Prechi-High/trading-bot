import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, ChartColumn, CirclePlay, Clock, Info, Layers, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AiSignalEqualizer, InteractiveAreaChart, type ChartDatum } from "@/components/desk/ai-visuals";
import { Shell } from "@/components/desk/shell";
import { Countdown } from "@/components/desk/simulation";
import { DEFAULT_LEVELS, levelById, money, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/income")({
  component: IncomePage,
});

function IncomePage() {
  const cycle = useDesk((s) => s.cycle);
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const ledger = useDesk((s) => s.ledger);
  const creditDay = useDesk((s) => s.creditDay);
  const endCycle = useDesk((s) => s.endCycle);
  const active = cycle?.status === "active";
  const currentLevel = cycle ? levelById(cycle.level, levels) : null;
  const plan = currentLevel ? currentLevel.name : "No active plan";
  const [range, setRange] = useState<"7" | "30" | "90">("7");

  const {
    totalIncome,
    todayIncome,
    weekIncome,
    monthIncome,
    cycleIncome,
    historyRows,
    chartData,
  } = useMemo(() => {
    const days = Number(range);
    const now = Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);
    const weekAgo = now - 7 * 86_400_000;
    const monthAgo = now - 30 * 86_400_000;
    const rangeAgo = now - days * 86_400_000;
    const cycleStartMs = cycle ? new Date(cycle.startedAt).getTime() : Infinity;

    const incomes = ledger.filter((e) => e.kind === "income" && e.status === "completed");
    let total = 0;
    let today = 0;
    let week = 0;
    let month = 0;
    let cyc = 0;

    for (const item of incomes) {
      total += item.amountCents;
      const ms = new Date(item.createdAt).getTime();
      if (item.createdAt.slice(0, 10) === todayStr) today += item.amountCents;
      if (ms >= weekAgo) week += item.amountCents;
      if (ms >= monthAgo) month += item.amountCents;
      if (ms >= cycleStartMs) cyc += item.amountCents;
    }

    const filtered = incomes.filter((item) => new Date(item.createdAt).getTime() >= rangeAgo);

    const bucketCount = 7;
    const stepMs = (days * 86_400_000) / bucketCount;
    const buckets = Array.from({ length: bucketCount }, () => 0);

    for (const item of filtered) {
      const ageMs = Math.max(0, now - new Date(item.createdAt).getTime());
      const bucketIdx = Math.max(0, Math.min(bucketCount - 1, bucketCount - 1 - Math.floor(ageMs / stepMs)));
      buckets[bucketIdx] += item.amountCents;
    }

    const data: ChartDatum[] = buckets.map((val, idx) => {
      const d = new Date(now - (bucketCount - 1 - idx) * stepMs);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return { label, sublabel: `${label} · ${range}d window`, valueCents: val };
    });

    return {
      totalIncome: total,
      todayIncome: today,
      weekIncome: week,
      monthIncome: month,
      cycleIncome: cyc,
      historyRows: filtered,
      chartData: data,
    };
  }, [cycle, ledger, range]);

  const cycleProgressPct =
    cycle && currentLevel
      ? Math.min(100, Math.max(0, Math.round(((currentLevel.durationDays - cycle.daysLeft) / Math.max(1, currentLevel.durationDays)) * 100)))
      : 0;

  async function handleCollect() {
    const res = await creditDay();
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      res.expired
        ? `Credited ${money(res.income)}. Cycle completed!`
        : `Credited ${money(res.income)} daily income.`,
    );
  }

  async function handleEnd() {
    const res = await endCycle();
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.message("Trading cycle closed.");
  }

  return (
    <Shell>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
        <div>
          <h1 className="page-title font-display font-semibold tracking-tight sm:text-3xl">Income</h1>
          <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Track your trading income and daily cycle activity.</p>
        </div>
        <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs font-medium whitespace-nowrap sm:h-10 sm:text-sm">
          <Calendar className="size-4 text-brand" /> Last {range} Days
        </span>
      </div>

      <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
        <article className="card-surface live-panel rounded-[1.65rem] p-4 text-surface sm:p-5">
            <span className="live-orb" aria-hidden="true" />
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:size-12">
              <ChartColumn className="size-5 sm:size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1 text-xs text-white/80 sm:text-sm">
                  Total Income <Info className="size-3.5" />
                </p>
                <AiSignalEqualizer active={active} tone="light" className="h-3.5" />
              </div>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums sm:text-4xl">{money(totalIncome)}</p>
              <p className="mt-2.5 flex flex-wrap items-center gap-2 text-xs sm:mt-3 sm:text-sm">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-surface">
                  {active ? `+${rateLabel(cycle.rateBps)} / day` : "0.00% / day"}
                </span>
                <span className="text-white/80">{historyRows.length} payout{historyRows.length === 1 ? "" : "s"} in range</span>
              </p>
            </div>
          </div>
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-2xl icon-tile sm:size-11">
              <Layers className="size-5" />
            </span>
            <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", active ? "text-success" : "text-slate")}>
              {active ? <AiSignalEqualizer active tone="brand" className="h-3.5" /> : null}
              {active ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="mt-3 text-xs text-slate sm:mt-4 sm:text-sm">Active Trading Level</p>
          <p className="text-lg font-semibold sm:text-xl">{plan}</p>
          <p className="mt-1 text-xs text-slate sm:text-sm">
            {active
              ? `${cycle.daysLeft} day${cycle.daysLeft === 1 ? "" : "s"} remaining on ${money(cycle.amountCents)}.`
              : "Activate a plan in Auto Trade to start earning daily returns."}
          </p>
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <p className="flex items-center gap-2 text-xs text-slate sm:text-sm">
            <Clock className="size-4 text-brand" /> Next Income / Reset
          </p>
          <Countdown className="mt-2 font-mono text-2xl font-semibold tracking-widest tabular-nums sm:mt-3 sm:text-3xl" />
          <p className="mt-1 text-xs text-slate">Hrs · Min · Sec</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-soft">
            <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${cycleProgressPct}%` }} />
          </div>
          {active ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCollect}
                className="btn-tactile inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-semibold whitespace-nowrap text-surface shadow-xs hover:bg-brand-deep"
              >
                <Zap className="size-3.5" /> Collect Daily Income
              </button>
              <button
                type="button"
                onClick={handleEnd}
                className="btn-tactile inline-flex h-11 items-center rounded-xl border border-line px-3.5 text-xs font-semibold whitespace-nowrap hover:border-brand/40"
              >
                End Cycle
              </button>
            </div>
          ) : null}
        </article>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold sm:text-lg">Income Overview</h2>
              <p className="text-xs text-slate sm:text-sm">Hover or tap any point to inspect period earnings.</p>
            </div>
            <div className="flex rounded-full surface-soft p-1 text-xs sm:text-sm">
              {(["7", "30", "90"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRange(item)}
                  className={cn(
                    "min-h-9 rounded-full px-3 py-1 font-medium whitespace-nowrap transition-all duration-150",
                    item === range ? "bg-brand text-ink shadow-xs" : "text-slate hover:text-ink",
                  )}
                >
                  {item} Days
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <InteractiveAreaChart data={chartData} showAxes heightClass="h-44 sm:h-56" />
          </div>
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
            <Layers className="size-5 text-brand" /> Cycle Details
          </h2>
          <p className="text-xs text-slate sm:text-sm">Current trading cycle information.</p>
          {cycle ? (
            <dl className="mt-4 space-y-3 text-sm">
              <Row icon={Calendar} label="Cycle Start" value={new Date(cycle.startedAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })} />
              <Row icon={Calendar} label="Cycle End" value={new Date(cycle.endsAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })} />
              <Row icon={CirclePlay} label="Status" value={cycle.status === "active" ? "In Progress" : "Completed"} good={cycle.status === "active"} />
              <Row icon={ChartColumn} label="Cycle Income (So Far)" value={money(cycleIncome)} strong />
            </dl>
          ) : (
            <div className="mt-4 rounded-2xl surface-soft p-4 text-sm text-slate">
              <p>No active or previous cycle yet.</p>
              <Link to="/auto-trade" className="mt-2 inline-block font-semibold text-brand hover:underline">Activate a trading plan →</Link>
            </div>
          )}
        </article>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="card-surface overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
            <div>
              <h2 className="text-base font-semibold sm:text-lg">Daily Income History</h2>
              <p className="text-xs text-slate sm:text-sm">A record of your daily trading income.</p>
            </div>
            <Link to="/transactions" className="shrink-0 text-xs font-semibold whitespace-nowrap text-brand hover:underline sm:text-sm">
              View All →
            </Link>
          </div>
          {historyRows.length === 0 ? (
            <p className="p-4 text-sm text-slate sm:p-5">No trading income recorded in the last {range} days.</p>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line md:hidden">
                {historyRows.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-brand-mist/40">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.source}</p>
                      <p className="text-xs text-slate">
                        {new Date(row.createdAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono font-semibold tabular-nums text-success">{money(row.amountCents)}</p>
                      <span className="text-[11px] font-semibold text-success">
                        Credited
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-brand-mist text-slate">
                    <tr>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-3 py-3 font-medium">Income</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Source / Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRows.map((row) => (
                      <tr key={row.id} className="border-t border-line transition-colors hover:bg-brand-mist/35">
                        <td className="px-5 py-3">
                          {new Date(row.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-3 py-3 font-mono font-semibold tabular-nums text-success">{money(row.amountCents)}</td>
                        <td className="px-3 py-3">
                          <span className="text-xs font-semibold text-success">
                            Credited
                          </span>
                        </td>
                        <td className="px-5 py-3">{row.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
            <ChartColumn className="size-5 text-brand" /> Income Summary
          </h2>
          <p className="text-xs text-slate sm:text-sm">A quick view of your trading income.</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Summary label="Today’s Income" value={money(todayIncome)} />
            <Summary label="This Week (7 Days)" value={money(weekIncome)} />
            <Summary label="This Month (30 Days)" value={money(monthIncome)} />
          </dl>
        </article>
      </div>
    </Shell>
  );
}

function Row({ icon: Icon, label, value, good, strong }: { icon: typeof Calendar; label: string; value: string; good?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0">
      <span className="flex items-center gap-2 text-slate">
        <Icon className="size-4 shrink-0" /> {label}
      </span>
      <span className={good ? "text-xs font-semibold text-success" : strong ? "font-mono font-semibold tabular-nums" : "text-right font-medium"}>{value}</span>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line pb-3 last:border-0">
      <span className="flex items-center gap-2 text-slate">
        <Calendar className="size-4 shrink-0" /> {label}
      </span>
      <span className="font-mono font-semibold tabular-nums text-success">{value}</span>
    </div>
  );
}
