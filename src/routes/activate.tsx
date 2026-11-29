import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, Calendar, Check, Layers, Shield, Wallet, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { dailyIncome, levelById, money, rangeLabel, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activate")({
  validateSearch: (search: Record<string, unknown>) => ({
    level: Number(search.level ?? 1),
  }),
  component: ActivatePage,
});

const BLURB: Record<number, string> = {
  0: "Get started with automated trading.",
  1: "Higher returns with balanced risk.",
  2: "Higher returns, more growth.",
  3: "Maximum earning potential.",
};

function ActivatePage() {
  const { level: levelId } = Route.useSearch();
  const level = levelById(levelId);
  const trading = useDesk((s) => s.tradingCents);
  const available = useDesk((s) => s.withdrawableCents);
  const activate = useDesk((s) => s.activate);
  const navigate = useNavigate();
  const chips = chipsFor(level.minCents, level.maxCents);
  const [dollars, setDollars] = useState(String(chips[1] ?? chips[0]));
  const cents = Math.round(Number(dollars || 0) * 100);
  const expected = Number.isFinite(cents) ? dailyIncome(cents, level.rateBps) : 0;
  const inRange = Number.isFinite(cents) && cents >= level.minCents && (level.maxCents == null || cents <= level.maxCents);
  const covered = cents <= trading;

  function submit() {
    const result = activate(level.id, cents);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`${level.name} is active`);
    void navigate({ to: "/auto-trade" });
  }

  return (
    <Shell>
      <Link to="/auto-trade" className="text-sm font-semibold text-brand">← Auto Trade Plans</Link>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Plan Activation</h1>
      <p className="mt-1 text-sm text-slate">Fund your chosen plan and activate automated trading.</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.7fr_1.2fr_0.8fr]">
        <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
          <Bot className="size-10" />
          <h2 className="mt-8 text-3xl font-semibold">Activate Your Trading Plan</h2>
          <p className="mt-3 text-sm text-white/80">Fund the plan from your trading balance. The cycle is simulated.</p>
          <ul className="mt-6 space-y-2 text-sm">
            {["AI-style simulated trading", "Daily income inside the desk", "Play funds only"].map((item) => (
              <li key={item} className="flex items-center gap-2"><Check className="size-4" /> {item}</li>
            ))}
          </ul>
        </article>

        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="text-xl font-semibold">Activate Trading Plan</h2>
          <p className="text-sm text-slate">Review your plan, enter a funding amount, and confirm.</p>
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-line p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand"><Layers className="size-5" /></span>
              <div>
                <p className="font-semibold">{level.name}</p>
                <p className="text-sm text-slate">{BLURB[level.id] ?? BLURB[0]}</p>
              </div>
            </div>
            <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">Eligible</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-brand-mist p-3 text-center text-sm">
            <p><span className="block text-lg font-semibold text-success">{rateLabel(level.rateBps)}</span><span className="text-xs text-slate">Daily Rate</span></p>
            <p><span className="block text-lg font-semibold">{level.durationDays} Days</span><span className="text-xs text-slate">Cycle Duration</span></p>
            <p><span className="block text-lg font-semibold">{rangeLabel(level)}</span><span className="text-xs text-slate">Deposit Range</span></p>
          </div>
          <label className="mt-4 block text-sm font-semibold">
            Funding Amount
            <input value={dollars} onChange={(event) => setDollars(event.target.value)} inputMode="decimal" className="mt-2 h-14 w-full rounded-2xl border border-line px-4 text-2xl font-semibold outline-none focus:border-brand" />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button key={chip} type="button" onClick={() => setDollars(String(chip))} className={cn("h-10 rounded-xl border px-4 text-sm font-medium", dollars === String(chip) ? "border-brand text-brand" : "border-line")}>
                ${chip.toLocaleString("en-US")}
              </button>
            ))}
          </div>
          <p className={cn("mt-3 rounded-xl px-3 py-2 text-sm", inRange ? "bg-success/10 text-success" : "bg-danger/10 text-danger")}>
            {inRange ? "Amount is within the allowed range for this plan." : "Amount is outside this plan’s range."}
            {covered ? "" : " Trading balance does not cover it."}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <p className="rounded-2xl border border-line p-3"><span className="block text-slate">Expected Daily Income</span><span className="text-lg font-semibold text-success">{money(expected)}</span></p>
            <p className="rounded-2xl border border-line p-3"><span className="flex items-center gap-1 text-slate"><Calendar className="size-3" /> Total ({level.durationDays} Days)</span><span className="text-lg font-semibold">{money(expected * level.durationDays)}</span></p>
          </div>
          <button type="button" onClick={submit} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-surface">
            <Zap className="size-4" /> Confirm Activation <ArrowRight className="size-4" />
          </button>
        </article>

        <div className="space-y-4">
          <article className="space-y-3 rounded-3xl border border-line bg-surface p-4">
            <p className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-slate"><Wallet className="size-4 text-success" /> Available Balance</span><span className="text-slate">›</span></p>
            <p className="text-2xl font-semibold">{money(available)}</p>
            <p className="flex items-center gap-2 text-sm text-slate"><Layers className="size-4 text-brand" /> Trading Balance</p>
            <p className="text-2xl font-semibold">{money(trading)}</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Plan Activation Rules</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate">
              {["Amount must be within the plan’s deposit range.", "The simulated cycle starts when you confirm.", "Daily income is credited inside this desk.", "Play funds are not sent anywhere. They stay in the simulation for the cycle."].map((rule) => (
                <li key={rule} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" /> {rule}</li>
              ))}
            </ul>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">What Happens Next?</h2>
            <ol className="mt-4 grid grid-cols-3 text-center text-xs text-slate">
              {["Confirm Activation", "Trading Active", "Earn Daily Income"].map((step, index) => (
                <li key={step} className={index === 0 ? "font-semibold text-brand" : ""}>{step}</li>
              ))}
            </ol>
          </article>
        </div>
      </div>
    </Shell>
  );
}

function chipsFor(minCents: number, maxCents: number | null) {
  const min = minCents / 100;
  const max = (maxCents ?? minCents * 4) / 100;
  const mid = Math.round((min + max) / 2 / 100) * 100 || Math.round((min + max) / 2);
  const low = Math.max(min, Math.round(min / 100) * 100);
  const high = Math.floor(max);
  const upperMid = Math.round((mid + high) / 2);
  return Array.from(new Set([low, mid, upperMid, high].map((value) => Math.round(value))));
}
