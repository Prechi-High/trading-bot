import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, ChartColumn, Check, ChevronRight, Crown, Gem, Layers, Lock, RefreshCw, Shield, TrendingUp, Wallet, Zap } from "lucide-react";
import { AiSignalEqualizer } from "@/components/desk/ai-visuals";
import { useEffect } from "react";
import { Shell } from "@/components/desk/shell";
import { DEFAULT_LEVELS, dailyIncome, money, rangeLabel, rateLabel, type Level } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auto-trade")({
  component: AutoTradePage,
});

const BLURB: Record<number, string> = {
  0: "Welcome bonus starter automation.",
  1: "Entry level automated growth.",
  2: "Boost your daily earnings.",
  3: "Higher returns, accelerated growth.",
  4: "High-yield AI strategy tier.",
  5: "Maximum unlimited earning potential.",
};

const ICONS = [Layers, ChartColumn, Zap, Crown, TrendingUp, Gem];

function expectedRange(level: Level) {
  const baseMin = level.id === 0 ? (level.bonusGiftCents ?? level.maxCents ?? 1000) : level.minCents;
  const minDaily = dailyIncome(baseMin, level.rateBps);
  if (level.maxCents == null) {
    return `${money(minDaily)}+`;
  }
  const maxDaily = dailyIncome(level.maxCents, level.rateBps);
  if (minDaily === maxDaily) return money(minDaily);
  return `${money(minDaily)} – ${money(maxDaily)}`;
}

function AutoTradePage() {
  const navigate = useNavigate();
  const cycle = useDesk((s) => s.cycle);
  const unlocked = useDesk((s) => s.unlockedThrough);
  const available = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const loadLevels = useDesk((s) => s.loadLevels);

  useEffect(() => {
    void loadLevels();
  }, [loadLevels]);

  return (
    <Shell>
      <p className="text-xs font-semibold tracking-[0.18em] text-brand uppercase">Auto Trade</p>
      <h1 className="mt-0.5 page-title font-display font-semibold tracking-tight sm:mt-1 sm:text-4xl">Auto Trade Plans</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Choose a trading level, fund it, and let our AI automate trades for you.</p>

      <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.4fr_0.8fr_1fr]">
        <article className="card-surface live-panel rounded-[1.65rem] p-6 text-surface xl:block">
            <span className="live-orb" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/15">
              <Bot className="size-6" />
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-black/20 px-3 py-1.5 text-xs font-semibold">
              <AiSignalEqualizer active={cycle?.status === "active"} tone="light" className="h-3.5" />
              {cycle?.status === "active" ? "Engine Running" : "Ready"}
            </span>
          </div>
          <h2 className="mt-4 text-2xl font-semibold">Automated Trading Made Simple</h2>
          <p className="mt-2 max-w-sm text-sm text-white/80">
            Our AI analyzes the market, executes trades, and generates daily income based on your chosen plan.
          </p>
        </article>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-1">
          <Balance label="Available" fullLabel="Available Balance" cents={available} icon={Wallet} to="/withdrawal" />
          <Balance label="Trading" fullLabel="Trading Balance" cents={trading} icon={Layers} to="/deposit" />
        </div>
        <article className="card-surface hidden rounded-3xl border border-line bg-surface p-5 lg:block">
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

      <h2 className="mt-6 text-lg font-semibold sm:mt-8 sm:text-xl">Available Trading Plans</h2>
      <p className="text-xs text-slate sm:text-sm">Upgrade your trading level to earn higher daily returns.</p>
      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        {levels.filter((level) => level.status !== "Inactive").sort((a, b) => a.id - b.id).map((level, index) => {
          const isRunning = cycle?.status === "active" && cycle.level === level.id;
          const isEligible = level.status !== "Inactive" && (level.id === 0 || level.id <= unlocked || trading >= level.minCents);
          const state = isRunning ? "active" : isEligible ? "available" : "locked";
          const Icon = ICONS[index % ICONS.length] ?? Layers;
          return (
            <article
              key={level.id}
              className={cn(
                "card-surface plan-card card-interactive flex flex-col rounded-3xl border bg-surface p-4 sm:p-5",
                state === "active" ? "border-success/60 ring-2 ring-success/10" : "border-line",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex gap-2.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl icon-tile">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{level.name}</h3>
                    <p className="text-xs text-slate">{level.tier ? `${level.tier} trading tier.` : "Automated trading tier."}</p>
                  </div>
                </div>
                <Status state={state} />
              </div>
              <div className="mt-3 grid grid-cols-2 rounded-2xl bg-brand-mist py-3 text-center sm:mt-4">
                <div>
                  <p className="font-mono text-xl font-semibold tabular-nums text-success sm:text-2xl">{rateLabel(level.rateBps)}</p>
                  <p className="text-xs text-slate">Daily Rate</p>
                </div>
                <div className="border-l border-line">
                  <p className="font-mono text-xl font-semibold tabular-nums sm:text-2xl">{level.durationDays} Days</p>
                  <p className="text-xs text-slate">Duration</p>
                </div>
              </div>
              <dl className="mt-3 space-y-2 text-sm sm:mt-4">
                <div className="flex justify-between gap-2">
                  <span className="text-slate">Deposit Range</span>
                  <span className="font-mono font-medium tabular-nums">{rangeLabel(level)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate">Expected Daily</span>
                  <span className="font-mono font-medium tabular-nums text-success">{expectedRange(level)}</span>
                </div>
              </dl>
              <PlanButton state={state} level={level} onActivate={() => navigate({ to: "/activate", search: { level: level.id } })} />
            </article>
          );
        })}
      </div>

      <div className="mt-4 hidden gap-3 rounded-3xl surface-soft p-4 md:grid md:grid-cols-4">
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

function Balance({ label, fullLabel, cents, icon: Icon, to }: { label: string; fullLabel?: string; cents: number; icon: typeof Wallet; to: "/deposit" | "/withdrawal" }) {
  return (
    <Link to={to} className="card-surface card-interactive group flex min-h-18 items-center justify-between gap-2 rounded-3xl border border-line bg-surface p-3.5 sm:p-4">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs text-slate sm:text-sm">
          <Icon className="size-4 shrink-0 text-brand" />
          {fullLabel ? (
            <>
              <span className="truncate sm:hidden">{label}</span>
              <span className="hidden sm:inline">{fullLabel}</span>
            </>
          ) : (
            label
          )}
        </p>
        <p className="mt-1 truncate font-mono text-lg font-semibold tabular-nums sm:text-2xl">{money(cents)}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-slate transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand" />
    </Link>
  );
}

function Status({ state }: { state: "active" | "available" | "locked" }) {
  if (state === "active") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-success">
        <AiSignalEqualizer active tone="brand" className="h-3.5" /> Active
      </span>
    );
  }
  if (state === "locked") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate">
        <Lock className="size-3" /> Locked
      </span>
    );
  }
  return <span className="shrink-0 text-xs font-semibold text-brand">Eligible</span>;
}

function PlanButton({ state, onActivate }: { state: "active" | "available" | "locked"; level: Level; onActivate: () => void }) {
  if (state === "active") {
    return (
      <button type="button" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-success/15 font-semibold whitespace-nowrap text-success" disabled>
        <Check className="size-4" /> Active Plan
      </button>
    );
  }
  if (state === "locked") {
    return (
      <button type="button" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-paper px-3 text-sm font-medium whitespace-nowrap text-slate" disabled>
        <Lock className="size-4 shrink-0" /> Unlock with higher deposit
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onActivate}
      className="btn-tactile group mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand font-semibold whitespace-nowrap text-surface shadow-xs hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20"
    >
      Activate Plan
      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
    </button>
  );
}
