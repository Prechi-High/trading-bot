import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar, ChartColumn, CirclePlay, Clock, Info, Layers } from "lucide-react";
import { useState } from "react";
import { Shell } from "@/components/desk/shell";
import { Countdown } from "@/components/desk/simulation";
import { levelById, money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/income")({
  component: IncomePage,
});

const HISTORY = [
  { date: "Nov 27, 2026", income: 3152, status: "Credited" },
  { date: "Nov 26, 2026", income: 2940, status: "Credited" },
  { date: "Nov 25, 2026", income: 3080, status: "Credited" },
  { date: "Nov 24, 2026", income: 2816, status: "Credited" },
  { date: "Nov 23, 2026", income: 2790, status: "Pending" },
];

function IncomePage() {
  const cycle = useDesk((s) => s.cycle);
  const plan = levelById(cycle?.level ?? 0).name;
  const [range, setRange] = useState<"7" | "30" | "90">("7");

  return (
    <Shell>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Income</h1>
          <p className="mt-1 text-sm text-slate">Track your trading income and daily cycle activity.</p>
        </div>
        <button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-medium">
          <Calendar className="size-4 text-slate" /> Last {range} Days
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
        <article className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3d2ed4] p-5 text-surface">
          <div className="flex items-start gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15">
              <ChartColumn className="size-6" />
            </span>
            <div>
              <p className="flex items-center gap-1 text-sm text-white/80">
                Total Income <Info className="size-3.5" />
              </p>
              <p className="mt-1 font-display text-4xl font-semibold">$1,284.90</p>
              <p className="mt-3 flex items-center gap-2 text-sm">
                <span className="rounded-full bg-success px-2 py-0.5 text-xs font-semibold text-surface">↑ +2.48%</span>
                <span className="text-white/80">vs previous 7 days</span>
              </p>
            </div>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-start justify-between">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-success/10 text-success">
              <Layers className="size-5" />
            </span>
            <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">Active</span>
          </div>
          <p className="mt-4 text-sm text-slate">Active Trading Level</p>
          <p className="text-xl font-semibold">{plan}</p>
          <p className="mt-1 text-sm text-slate">Automated trading is running on your current plan.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <p className="flex items-center gap-2 text-sm text-slate">
            <Clock className="size-4 text-brand" /> Next Income / Reset
          </p>
          <Countdown className="mt-3 font-display text-3xl font-semibold tracking-widest" />
          <p className="mt-1 text-xs text-slate">Hrs · Min · Sec</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-brand-soft">
            <div className="h-full w-2/3 rounded-full bg-brand" />
          </div>
        </article>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Income Overview</h2>
              <p className="text-sm text-slate">Your trading income over time.</p>
            </div>
            <div className="flex rounded-full bg-brand-mist p-1 text-sm">
              {(["7", "30", "90"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRange(item)}
                  className={item === range ? "rounded-full bg-brand px-3 py-1 font-medium text-surface" : "px-3 py-1 text-slate"}
                >
                  {item} Days
                </button>
              ))}
            </div>
          </div>
          <IncomeChart />
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Layers className="size-5 text-brand" /> Cycle Details
          </h2>
          <p className="text-sm text-slate">Current trading cycle information.</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Row icon={Calendar} label="Cycle Start" value="Nov 21, 2026 · 09:00 AM" />
            <Row icon={Calendar} label="Cycle End" value="Nov 28, 2026 · 09:00 AM" />
            <Row icon={CirclePlay} label="Status" value="In Progress" good />
            <Row icon={ChartColumn} label="Cycle Income (So Far)" value="$219.64" strong />
          </dl>
        </article>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <article className="overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="flex items-center justify-between px-5 pt-5">
            <div>
              <h2 className="text-lg font-semibold">Daily Income History</h2>
              <p className="text-sm text-slate">A record of your daily trading income.</p>
            </div>
            <Link to="/transactions" className="text-sm font-semibold text-brand">
              View All Transactions →
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-brand-mist text-slate">
                <tr>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Income</th>
                  <th className="px-3 py-3 font-medium">Cycle Status</th>
                  <th className="px-5 py-3 font-medium">Source / Level</th>
                </tr>
              </thead>
              <tbody>
                {HISTORY.map((row) => (
                  <tr key={row.date} className="border-t border-line">
                    <td className="px-5 py-3">{row.date}</td>
                    <td className="px-3 py-3 font-semibold text-success">{money(row.income)}</td>
                    <td className="px-3 py-3">
                      <span className={row.status === "Pending" ? "rounded-full bg-warning/15 px-2 py-1 text-xs font-semibold text-warning" : "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success"}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">{plan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ChartColumn className="size-5 text-brand" /> Income Summary
          </h2>
          <p className="text-sm text-slate">A quick view of your trading income.</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Summary label="Today’s Income" value="$31.52" />
            <Summary label="This Week (7 Days)" value="$219.64" />
            <Summary label="This Month (30 Days)" value="$1,284.90" />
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
        <Icon className="size-4" /> {label}
      </span>
      <span className={good ? "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success" : strong ? "font-semibold" : "font-medium"}>{value}</span>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-line pb-3 last:border-0">
      <span className="flex items-center gap-2 text-slate">
        <Calendar className="size-4" /> {label}
      </span>
      <span className="font-semibold text-success">{value}</span>
    </div>
  );
}

function IncomeChart() {
  return (
    <svg viewBox="0 0 640 240" className="mt-4 h-56 w-full">
      {[40, 90, 140, 190].map((y) => (
        <line key={y} x1="48" x2="620" y1={y} y2={y} stroke="#eceaf3" />
      ))}
      {["$300", "$250", "$200", "$150", "$100", "$50", "$0"].map((label, index) => (
        <text key={label} x="4" y={28 + index * 28} className="fill-slate text-[11px]">
          {label}
        </text>
      ))}
      <path d="M48 170 C 100 150, 130 90, 170 80 S 250 110, 300 120 S 390 90, 450 100 S 540 50, 600 40" fill="none" stroke="#5646f6" strokeWidth="3" />
      <path d="M48 170 C 100 150, 130 90, 170 80 S 250 110, 300 120 S 390 90, 450 100 S 540 50, 600 40 V 200 H 48 Z" fill="#5646f6" opacity="0.12" />
      <circle cx="600" cy="40" r="5" fill="#5646f6" />
      {["Nov 21", "Nov 22", "Nov 23", "Nov 24", "Nov 25", "Nov 26", "Nov 27"].map((label, index) => (
        <text key={label} x={70 + index * 85} y="226" className="fill-slate text-[11px]">
          {label}
        </text>
      ))}
    </svg>
  );
}
