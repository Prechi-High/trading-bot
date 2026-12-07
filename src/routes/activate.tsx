import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, Calendar, Check, Layers, Shield, Wallet, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { DEFAULT_LEVELS, dailyIncome, levelById, money, rangeLabel, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activate")({
  validateSearch: (search: Record<string, unknown>) => ({
    level: Number(search.level ?? 1),
  }),
  component: ActivatePage,
});

const BLURB: Record<number, string> = {
  0: "Welcome bonus starter automation.",
  1: "Entry level automated growth.",
  2: "Higher returns with balanced risk.",
  3: "Accelerated AI cycle growth.",
  4: "High-yield AI strategy tier.",
  5: "Maximum unlimited earning potential.",
};

function ActivatePage() {
  const { level: levelId } = Route.useSearch();
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const level = levelById(levelId, levels);
  const trading = useDesk((s) => s.tradingCents);
  const available = useDesk((s) => s.withdrawableCents);
  const activate = useDesk((s) => s.activate);
  const navigate = useNavigate();
  const chips = chipsFor(level.minCents, level.maxCents);
  const [dollars, setDollars] = useState(
    String(level.id === 0 ? Math.max(1, Math.round(Number(level.bonusGiftCents ?? 0) / 100)) : (chips[1] ?? chips[0])),
  );
  const cents = Math.round(Number(dollars || 0) * 100);
  const expected = Number.isFinite(cents) ? dailyIncome(cents, level.rateBps) : 0;
  const inRange = Number.isFinite(cents) && cents >= level.minCents && (level.maxCents == null || cents <= level.maxCents);
  const covered = cents <= trading;

  async function submit() {
    const result = await activate(level.id, cents);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`${level.name} is active`);
    void navigate({ to: "/auto-trade" });
  }

  return (
    <Shell>
      <div className="activation-page w-full min-w-0 max-w-full overflow-x-hidden">

      <Link to="/auto-trade" className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Auto Trade Plans</Link>
      <h1 className="mt-1 page-title font-display font-semibold tracking-tight sm:mt-2 sm:text-4xl">Plan Activation</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Fund your chosen plan and activate automated trading.</p>

      <div className="mt-3 grid grid-cols-2 gap-2.5 xl:hidden">
        <article className="card-surface rounded-2xl border border-line bg-surface p-3.5">
          <p className="flex items-center gap-1.5 text-xs text-slate"><Wallet className="size-3.5 text-success" /> Available</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{money(available)}</p>
        </article>
        <article className="card-surface rounded-2xl border border-line bg-surface p-3.5">
          <p className="flex items-center gap-1.5 text-xs text-slate"><Layers className="size-3.5 text-brand" /> Trading Balance</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{money(trading)}</p>
        </article>
      </div>

      <div className="activate-layout mt-3 grid min-w-0 grid-cols-1 items-start gap-4 sm:mt-5 xl:grid-cols-[minmax(0,0.7fr)_minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <article className="card-surface live-panel activate-hero min-w-0 w-full self-start rounded-[1.65rem] p-5 text-surface sm:p-6 xl:block">
            <span className="live-orb" aria-hidden="true" />
          <Bot className="size-9 sm:size-10" />
          <h2 className="mt-5 text-2xl font-semibold leading-tight sm:mt-8 sm:text-3xl">Activate Your Trading Plan</h2>
          <p className="mt-2.5 text-sm leading-6 text-white/80 sm:mt-3">Fund the plan from your trading balance to start your cycle.</p>
          <ul className="mt-4 space-y-2 text-sm sm:mt-6">
            {["Automated trading cycle", "Daily income credited to your account", "Tracked in your ledger"].map((item) => (
              <li key={item} className="flex items-center gap-2"><Check className="size-4" /> {item}</li>
            ))}
          </ul>
        </article>

        <article className="card-surface surface-panel min-w-0 w-full rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-lg font-semibold sm:text-xl">Activate Trading Plan</h2>
          <p className="text-xs text-slate sm:text-sm">Review your plan, enter a funding amount, and confirm.</p>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-line p-3.5 sm:mt-4 sm:p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl icon-tile"><Layers className="size-5" /></span>
              <div className="min-w-0">
                <p className="font-semibold">{level.name}</p>
                <p className="truncate text-xs text-slate sm:text-sm">{BLURB[level.id] ?? BLURB[0]}</p>
              </div>
            </div>
            <span className="shrink-0 text-xs font-semibold text-brand">Eligible</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl surface-soft p-3 text-center text-xs sm:mt-4 sm:text-sm">
            <p><span className="block font-mono text-base font-semibold tabular-nums text-success sm:text-lg">{rateLabel(level.rateBps)}</span><span className="text-[11px] text-slate sm:text-xs">Daily Rate</span></p>
            <p><span className="block font-mono text-base font-semibold tabular-nums sm:text-lg">{level.durationDays} Days</span><span className="text-[11px] text-slate sm:text-xs">Duration</span></p>
            <p><span className="block font-mono text-base font-semibold tabular-nums sm:text-lg">{rangeLabel(level)}</span><span className="text-[11px] text-slate sm:text-xs">Range</span></p>
          </div>
          <label className="mt-4 block text-sm font-semibold">
            Funding Amount
            <input
              value={dollars}
              onChange={(event) => setDollars(event.target.value)}
              inputMode="decimal"
              className="mt-2 h-13 w-full rounded-2xl border border-line px-4 font-mono text-xl font-semibold tabular-nums transition-all outline-none focus:border-brand focus:ring-3 focus:ring-brand/12 sm:h-14 sm:text-2xl"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setDollars(String(chip))}
                className={cn(
                  "btn-tactile min-h-11 rounded-xl border px-3.5 font-mono text-sm font-medium tabular-nums sm:px-4",
                  dollars === String(chip) ? "border-brand icon-tile" : "border-line hover:border-brand/40",
                )}
              >
                ${chip.toLocaleString("en-US")}
              </button>
            ))}
          </div>
          <p className={cn("mt-3 rounded-xl px-3 py-2 text-xs sm:text-sm", inRange ? "bg-success/10 text-success" : "bg-danger/10 text-danger")}>
            {inRange ? "Amount is within the allowed range for this plan." : "Amount is outside this plan’s range."}
            {covered ? "" : " Trading balance does not cover it."}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:gap-3 sm:text-sm">
            <p className="rounded-2xl border border-line p-3"><span className="block text-slate">Expected Daily</span><span className="font-mono text-base font-semibold tabular-nums text-success sm:text-lg">{money(expected)}</span></p>
            <p className="rounded-2xl border border-line p-3"><span className="flex items-center gap-1 text-slate"><Calendar className="size-3" /> Total ({level.durationDays}d)</span><span className="font-mono text-base font-semibold tabular-nums sm:text-lg">{money(expected * level.durationDays)}</span></p>
          </div>
          <button
            type="button"
            onClick={submit}
            className="btn-tactile group mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold whitespace-nowrap text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20"
          >
            <Zap className="size-4" /> Confirm Activation <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </article>

        <div className="space-y-4">
          <article className="card-surface hidden space-y-3 rounded-3xl border border-line bg-surface p-4 xl:block">
            <p className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-slate"><Wallet className="size-4 text-success" /> Available Balance</span><span className="text-slate">›</span></p>
            <p className="font-mono text-2xl font-semibold tabular-nums">{money(available)}</p>
            <p className="flex items-center gap-2 text-sm text-slate"><Layers className="size-4 text-brand" /> Trading Balance</p>
            <p className="font-mono text-2xl font-semibold tabular-nums">{money(trading)}</p>
          </article>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Plan Activation Rules</h2>
            <ul className="mt-3 space-y-2 text-xs text-slate sm:text-sm">
              {["Amount must be within the plan’s deposit range.", "The cycle starts immediately when you confirm.", "Daily income credits directly to your withdrawable balance."].map((rule) => (
                <li key={rule} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" /> {rule}</li>
              ))}
            </ul>
          </article>
          <article className="card-surface hidden rounded-3xl border border-line bg-surface p-5 md:block">
            <h2 className="font-semibold">What Happens Next?</h2>
            <ol className="mt-4 grid grid-cols-3 text-center text-xs text-slate">
              {["Confirm Activation", "Trading Active", "Earn Daily Income"].map((step, index) => (
                <li key={step} className={index === 0 ? "font-semibold text-brand" : ""}>{step}</li>
              ))}
            </ol>
          </article>
        </div>
      </div>

      </div>
    </Shell>
  );
}

function chipsFor(minCents: number, maxCents: number | null) {
  const min = Math.max(1, minCents / 100);
  const max = (maxCents ?? Math.max(1000, minCents) * 4) / 100;
  const mid = Math.round((min + max) / 2 / 100) * 100 || Math.round((min + max) / 2);
  const low = Math.max(min, Math.round(min));
  const high = Math.max(low, Math.floor(max));
  const upperMid = Math.round((mid + high) / 2);
  return Array.from(new Set([low, mid, upperMid, high].map((value) => Math.round(value))));
}
