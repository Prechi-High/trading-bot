import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, ChartColumn, CirclePlay, Clock, Info, Layers, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { Countdown } from "@/components/desk/simulation";
import { levelById, money, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/income")({
  component: IncomePage,
});

function IncomePage() {
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const creditDay = useDesk((s) => s.creditDay);
  const endCycle = useDesk((s) => s.endCycle);
  const active = cycle?.status === "active";
  const plan = cycle ? levelById(cycle.level).name : "No active plan";
  const [range, setRange] = useState<"7" | "30" | "90">("7");

  const {
    totalIncome,
    todayIncome,
    weekIncome,
    monthIncome,
    cycleIncome,
    historyRows,
    chartPoints,
    maxChartCents,
    axisLabels,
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
    const labels = Array.from({ length: bucketCount }, (_, idx) => {
      const d = new Date(now - (bucketCount - 1 - idx) * stepMs);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    });

    for (const item of filtered) {
      const ageMs = Math.max(0, now - new Date(item.createdAt).getTime());
      const bucketIdx = Math.max(0, Math.min(bucketCount - 1, bucketCount - 1 - Math.floor(ageMs / stepMs)));
      buckets[bucketIdx] += item.amountCents;
    }

    const maxCents = Math.max(100, ...buckets);
    const pts = buckets.map((val, idx) => ({
      x: 56 + idx * 90,
      y: val === 0 ? 196 : Math.round(196 - (val / maxCents) * 150),
      val,
    }));

    return {
      totalIncome: total,
      todayIncome: today,
      weekIncome: week,
      monthIncome: month,
      cycleIncome: cyc,
      historyRows: filtered,
      chartPoints: pts,
      maxChartCents: maxCents,
      axisLabels: labels,
    };
  }, [cycle, ledger, range]);

  const cycleProgressPct = cycle
    ? Math.min(100, Math.max(0, Math.round(((levelById(cycle.level).durationDays - cycle.daysLeft) / levelById(cycle.level).durationDays) * 100)))
    : 0;

  function handleCollect() {
    const res = creditDay();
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

  function handleEnd() {
    const res = endCycle();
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
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Income</h1>
          <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Track your trading income and daily cycle activity.</p>
        </div>
        <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs font-medium whitespace-nowrap sm:h-10 sm:text-sm">
          <Calendar className="size-4 text-slate" /> Last {range} Days
        </span>
      </div>

      <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
        <article className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3d2ed4] p-4 text-surface sm:p-5">
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:size-12">
              <ChartColumn className="size-5 sm:size-6" />
            </span>
            <div>
              <p className="flex items-center gap-1 text-xs text-white/80 sm:text-sm">
                Total Income <Info className="size-3.5" />
              </p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums sm:text-4xl">{money(totalIncome)}</p>
              <p className="mt-2.5 flex flex-wrap items-center gap-2 text-xs sm:mt-3 sm:text-sm">
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold tabular-nums text-surface">
                  {active ? `+${rateLabel(cycle.rateBps)} / day` : "0.00% / day"}
                </span>
                <span className="text-white/80">{historyRows.length} payout{historyRows.length === 1 ? "" : "s"} in range</span>
              </p>
            </div>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-brand-soft text-brand sm:size-11">
              <Layers className="size-5" />
            </span>
            <span className={active ? "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success" : "rounded-full bg-paper px-2 py-1 text-xs font-semibold text-slate"}>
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
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <p className="flex items-center gap-2 text-xs text-slate sm:text-sm">
            <Clock className="size-4 text-brand" /> Next Income / Reset
          </p>
          <Countdown className="mt-2 font-display text-2xl font-semibold tracking-widest tabular-nums sm:mt-3 sm:text-3xl" />
          <p className="mt-1 text-xs text-slate">Hrs · Min · Sec</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-soft">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${cycleProgressPct}%` }} />
          </div>
          {active ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={handleCollect} className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-semibold whitespace-nowrap text-surface">
                <Zap className="size-3.5" /> Collect Daily Income
              </button>
              <button type="button" onClick={handleEnd} className="inline-flex h-11 items-center rounded-xl border border-line px-3.5 text-xs font-semibold whitespace-nowrap">
                End Cycle
              </button>
            </div>
          ) : null}
        </article>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold sm:text-lg">Income Overview</h2>
              <p className="text-xs text-slate sm:text-sm">Your trading income over time.</p>
            </div>
            <div className="flex rounded-full bg-brand-mist p-1 text-xs sm:text-sm">
              {(["7", "30", "90"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRange(item)}
                  className={item === range ? "min-h-9 rounded-full bg-brand px-3 py-1 font-medium whitespace-nowrap text-surface" : "min-h-9 px-3 py-1 whitespace-nowrap text-slate"}
                >
                  {item} Days
                </button>
              ))}
            </div>
          </div>
          <IncomeChart points={chartPoints} maxCents={maxChartCents} labels={axisLabels} />
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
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
            <div className="mt-4 rounded-2xl bg-brand-mist p-4 text-sm text-slate">
              <p>No active or previous cycle yet.</p>
              <Link to="/auto-trade" className="mt-2 inline-block font-semibold text-brand">Activate a trading plan →</Link>
            </div>
          )}
        </article>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
            <div>
              <h2 className="text-base font-semibold sm:text-lg">Daily Income History</h2>
              <p className="text-xs text-slate sm:text-sm">A record of your daily trading income.</p>
            </div>
            <Link to="/transactions" className="shrink-0 text-xs font-semibold whitespace-nowrap text-brand sm:text-sm">
              View All →
            </Link>
          </div>
          {historyRows.length === 0 ? (
            <p className="p-4 text-sm text-slate sm:p-5">No trading income recorded in the last {range} days.</p>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line md:hidden">
                {historyRows.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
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
                      <p className="font-semibold tabular-nums text-success">{money(row.amountCents)}</p>
                      <span className="inline-block rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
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
                      <tr key={row.id} className="border-t border-line">
                        <td className="px-5 py-3">
                          {new Date(row.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-3 py-3 font-semibold tabular-nums text-success">{money(row.amountCents)}</td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">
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
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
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
      <span className={good ? "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success" : strong ? "font-semibold tabular-nums" : "text-right font-medium"}>{value}</span>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line pb-3 last:border-0">
      <span className="flex items-center gap-2 text-slate">
        <Calendar className="size-4 shrink-0" /> {label}
      </span>
      <span className="font-semibold tabular-nums text-success">{value}</span>
    </div>
  );
}

function IncomeChart({
  points,
  maxCents,
  labels,
}: {
  points: Array<{ x: number; y: number; val: number }>;
  maxCents: number;
  labels: string[];
}) {
  const poly = points.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `56,196 ${poly} ${points[points.length - 1]?.x ?? 596},196`;
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => `$${Math.round((maxCents * ratio) / 100)}`);
  const last = points[points.length - 1];

  return (
    <svg viewBox="0 0 640 240" className="mt-3 h-44 w-full sm:mt-4 sm:h-56">
      {[46, 84, 121, 158, 196].map((y, idx) => (
        <g key={y}>
          <line x1="56" x2="620" y1={y} y2={y} stroke="#eceaf3" />
          <text x="4" y={y + 4} className="fill-slate text-[13px] sm:text-[11px]">
            {ticks[idx]}
          </text>
        </g>
      ))}
      <polygon points={area} fill="#5646f6" opacity="0.12" />
      <polyline fill="none" stroke="#5646f6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={poly} />
      {points.map((pt) => (
        <circle key={pt.x} cx={pt.x} cy={pt.y} r={pt.val > 0 ? 4 : 2.5} fill="#5646f6" />
      ))}
      {last ? <circle cx={last.x} cy={last.y} r="5" fill="#5646f6" /> : null}
      {labels.map((label, index) => (
        <text key={`${label}-${index}`} x={40 + index * 90} y="226" className="fill-slate text-[12px] sm:text-[11px]">
          {label}
        </text>
      ))}
    </svg>
  );
}
