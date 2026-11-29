import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, ChartColumn, Check, Crown, Layers, Lock, RefreshCw, Shield, Wallet, Zap } from "lucide-react";
import { Shell } from "@/components/desk/shell";
import { LEVELS, money, rangeLabel, rateLabel, type Level } from "@/lib/desk/model";
import { planAvailability, useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auto-trade")({
  component: AutoTradePage,
});

const BLURB: Record<number, string> = {
  0: "Get started with automated trading.",
  1: "Boost your earnings.",
  2: "Higher returns, more growth.",
  3: "Maximum earning potential.",
};

const EXPECTED: Record<number, string> = {
  0: "$1.24 – $12.39",
  1: "$16.00 – $63.96",
  2: "$84.00 – $209.96",
  3: "$250.00+",
};

const ICONS = [Layers, ChartColumn, Zap, Crown];

function AutoTradePage() {
  const navigate = useNavigate();
  const cycle = useDesk((s) => s.cycle);
  const unlocked = useDesk((s) => s.unlockedThrough);
  const available = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);

  return (
    <Shell>
      <p className="text-xs font-semibold tracking-[0.18em] text-brand">AUTO TRADE</p>
      <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">Auto Trade Plans</h1>
      <p className="mt-1 text-sm text-slate">Choose a trading level, fund it, and let our AI automate trades for you.</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.4fr_0.8fr_1fr]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-white/15">
            <Bot className="size-6" />
          </div>
          <h2 className="mt-4 text-2xl font-semibold">Automated Trading Made Simple</h2>
          <p className="mt-2 max-w-sm text-sm text-white/80">
            Our AI analyzes the market, executes trades, and generates daily income based on your chosen plan.
          </p>
        </article>
        <div className="grid gap-4">
          <Balance label="Available Balance" cents={available} icon={Wallet} to="/withdrawal" />
          <Balance label="Trading Balance" cents={trading} icon={Layers} to="/deposit" />
        </div>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <Zap className="size-4 text-brand" /> How Auto Trade Works
          </h2>
          <ol className="mt-4 space-y-3 text-sm text-slate">
            {["Choose a trading plan that fits your budget.", "Fund (deposit) the required amount.", "Our AI trades automatically and credits your daily income."].map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-surface">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </article>
      </div>

      <h2 className="mt-8 text-xl font-semibold">Available Trading Plans</h2>
      <p className="text-sm text-slate">Upgrade your trading level to earn higher daily returns.</p>
      <div className="mt-4 grid gap-4 xl:grid-cols-4">
        {LEVELS.map((level) => {
          const state = planAvailability(level.id, cycle, unlocked);
          const Icon = ICONS[level.id] ?? Layers;
          return (
            <article key={level.id} className={cn("flex flex-col rounded-3xl border bg-surface p-4", state === "active" ? "border-success" : "border-line")}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{level.name}</h3>
                    <p className="text-xs text-slate">{BLURB[level.id]}</p>
                  </div>
                </div>
                <Status state={state} />
              </div>
              <div className="mt-4 grid grid-cols-2 rounded-2xl bg-brand-mist py-3 text-center">
                <div>
                  <p className="text-2xl font-semibold text-success">{rateLabel(level.rateBps)}</p>
                  <p className="text-xs text-slate">Daily Rate</p>
                </div>
                <div className="border-l border-line">
                  <p className="text-2xl font-semibold">{level.durationDays} Days</p>
                  <p className="text-xs text-slate">Duration</p>
                </div>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate">Deposit Range</span><span className="font-medium">{rangeLabel(level)}</span></div>
                <div className="flex justify-between"><span className="text-slate">Expected Daily Income</span><span className="font-medium">{EXPECTED[level.id]}</span></div>
              </dl>
              <PlanButton state={state} level={level} onActivate={() => navigate({ to: "/activate", search: { level: level.id } })} />
            </article>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 rounded-3xl bg-brand-mist p-4 md:grid-cols-4">
        {[
          [Shield, "Secure & Controlled", "Your funds are protected with enterprise-grade security."],
          [Zap, "AI-Powered Trading", "Smart market analysis and automated execution."],
          [Layers, "Multiple Levels", "Choose a plan that fits your goals and risk appetite."],
          [RefreshCw, "Daily Income", "Get consistent returns based on your active plan."],
        ].map(([Icon, title, text]) => (
          <div key={title as string} className="flex gap-3 p-2">
            <Icon className="size-5 shrink-0 text-brand" />
            <div>
              <p className="text-sm font-semibold">{title as string}</p>
              <p className="text-xs text-slate">{text as string}</p>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

function Balance({ label, cents, icon: Icon, to }: { label: string; cents: number; icon: typeof Wallet; to: "/deposit" | "/withdrawal" }) {
  return (
    <Link to={to} className="flex items-center justify-between rounded-3xl border border-line bg-surface p-4">
      <div>
        <p className="flex items-center gap-2 text-sm text-slate"><Icon className="size-4 text-brand" /> {label}</p>
        <p className="mt-1 text-2xl font-semibold">{money(cents)}</p>
      </div>
      <ArrowRight className="size-4 text-slate" />
    </Link>
  );
}

function Status({ state }: { state: "active" | "available" | "locked" }) {
  if (state === "active") return <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">● Active</span>;
  if (state === "locked") return <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-1 text-xs font-semibold text-slate"><Lock className="size-3" /> Locked</span>;
  return <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">Eligible</span>;
}

function PlanButton({ state, onActivate }: { state: "active" | "available" | "locked"; level: Level; onActivate: () => void }) {
  if (state === "active") {
    return <button type="button" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-success/15 font-semibold text-success" disabled><Check className="size-4" /> Active Plan</button>;
  }
  if (state === "locked") {
    return <button type="button" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-paper font-medium text-slate" disabled><Lock className="size-4" /> Unlock with higher deposit</button>;
  }
  return (
    <button type="button" onClick={onActivate} className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-surface">
      Activate Plan <ArrowRight className="size-4" />
    </button>
  );
}
