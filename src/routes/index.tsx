import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, ChartColumn, Layers, Lock, Shield, Sparkles, UserRound, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { AiSignalEqualizer, InteractiveAreaChart, type ChartDatum } from "@/components/desk/ai-visuals";
import { FeatureRow, Mark } from "@/components/tradebot/chrome";
import { cn } from "@/lib/utils";
import { DEFAULT_LEVELS, rangeLabel, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/")({
  component: Landing,
});

const STEPS = [
  { num: "01", icon: UserRound, title: "Create an Account", text: "Sign up and configure your automated trading desk in seconds." },
  { num: "02", icon: Layers, title: "Claim or Fund a Level", text: "Start with the welcome bonus or unlock higher trading levels." },
  { num: "03", icon: Bot, title: "Let the Bot Execute", text: "AI-driven cycle automation runs 24/7 with transparent daily yield." },
  { num: "04", icon: Zap, title: "Track & Withdraw", text: "Inspect live returns in your ledger and withdraw effortlessly." },
];

const DEMO_SERIES: Record<"24H" | "7D" | "30D", { gain: string; balance: string; points: ChartDatum[] }> = {
  "24H": {
    gain: "+2.50%",
    balance: "$1,271.00",
    points: [
      { label: "00:00", valueCents: 1840 },
      { label: "04:00", valueCents: 2150 },
      { label: "08:00", valueCents: 2010 },
      { label: "12:00", valueCents: 2680 },
      { label: "16:00", valueCents: 2940 },
      { label: "20:00", valueCents: 3100 },
    ],
  },
  "7D": {
    gain: "+17.50%",
    balance: "$1,457.00",
    points: [
      { label: "Mon", valueCents: 2400 },
      { label: "Tue", valueCents: 3100 },
      { label: "Wed", valueCents: 2890 },
      { label: "Thu", valueCents: 4200 },
      { label: "Fri", valueCents: 4850 },
      { label: "Sat", valueCents: 5300 },
      { label: "Sun", valueCents: 6150 },
    ],
  },
  "30D": {
    gain: "+75.00%",
    balance: "$2,170.00",
    points: [
      { label: "Wk 1", valueCents: 12400 },
      { label: "Wk 2", valueCents: 18900 },
      { label: "Wk 3", valueCents: 24600 },
      { label: "Wk 4", valueCents: 31200 },
      { label: "Now", valueCents: 38400 },
    ],
  },
};

function Landing() {
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const loadLevels = useDesk((s) => s.loadLevels);
  const level0 = levels.find((level) => level.id === 0);
  useEffect(() => { void loadLevels(); }, [loadLevels]);
  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
          <Mark />
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate md:flex">
            {[
              { href: "#home", label: "Home", active: true },
              { href: "#how", label: "How It Works" },
              { href: "#features", label: "Features" },
              { href: "#plans", label: "Plans" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-1 whitespace-nowrap transition-colors after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-left after:bg-brand after:transition-transform after:duration-200 hover:text-ink hover:after:scale-x-100",
                  item.active ? "text-brand after:scale-x-100" : "after:scale-x-0",
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/support"
              className="hidden items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium whitespace-nowrap text-slate transition-colors hover:bg-brand-mist hover:text-ink sm:inline-flex"
            >
              <HeadphonesIcon /> Support
            </Link>
            <Link
              to="/login"
              className="btn-tactile inline-flex h-10 items-center rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold whitespace-nowrap hover:border-brand/40 sm:px-4"
            >
              Log In
            </Link>
            <Link
              to="/signup"
              className="btn-tactile inline-flex h-10 items-center rounded-xl bg-brand px-3.5 text-sm font-semibold whitespace-nowrap text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20 sm:px-4"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <section id="home" className="bg-brand-deep text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:gap-12 sm:px-5 sm:py-16 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="animate-fade-up">
          <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wider text-brand-soft uppercase">
            <AiSignalEqualizer active tone="brand" />
            <span>AI Trading Automation</span>
          </div>
          <h1 className="mt-4 font-display text-3xl leading-[1.08] font-semibold tracking-tight text-balance sm:mt-5 sm:text-5xl">
            Automated Trading Built for Clarity and Scale
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
            Start with our configured welcome level or unlock higher yield tiers. Activate a plan, let the bot operate, and track every return in real time.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              to="/signup"
              className="btn-tactile group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold whitespace-nowrap text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/25"
            >
              Sign Up – Get Started
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/login"
              className="btn-tactile inline-flex h-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-semibold whitespace-nowrap text-white backdrop-blur-sm hover:border-white/40 hover:bg-white/15"
            >
              Log In
            </Link>
          </div>
          <div className="hidden md:block">
            <FeatureRow
              items={[
                { icon: "shield", title: "Secure & Reliable", text: "Account balances and ledgers isolated per user." },
                { icon: "zap", title: "Automated Cycles", text: "Consistent daily rate execution on active plans." },
                { icon: "bars", title: "Track & Withdraw", text: "Live analytics, referral rewards, and payouts." },
              ]}
            />
          </div>
        </div>
        <div className="animate-fade-up hidden md:block">
          <PreviewCard />
        </div>
        </div>
      </section>

      <section id="how" className="bg-brand-mist px-4 py-12 sm:px-5 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">How It Works</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-4xl">
              A Simple, Automated Trading Process
            </h2>
            <p className="mt-2.5 text-sm text-slate sm:text-base">
              Get started in four clean steps and let the trading desk execute market operations for you.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-4">
            {STEPS.map((step) => (
              <article key={step.title} className="card-surface card-interactive rounded-2xl border border-line bg-surface p-5 text-left">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <step.icon className="size-5" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate tabular-nums">{step.num}</span>
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-12 sm:px-5 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">Architecture</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Engineered for Precision</h2>
          </div>
          <p className="max-w-sm text-sm text-slate">Every deposit, daily credit, and referral milestone is recorded transparently in your ledger.</p>
        </div>
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {[
            { icon: Shield, title: "Protected Ledger", text: "Account balances, cycle terms, and payout history are saved per user session." },
            { icon: ChartColumn, title: "Dynamic Plan Tiers", text: "Admin-configured levels scale daily return rates and deposit capacity seamlessly." },
            { icon: Sparkles, title: "Milestone Rewards", text: "Invite friends and unlock tiered referral bonuses once they fund an account." },
          ].map((feat) => (
            <article key={feat.title} className="card-surface card-interactive rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <feat.icon className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold">{feat.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate">{feat.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="plans" className="bg-brand-mist px-4 py-12 sm:px-5 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-wider text-brand uppercase">Trading Levels</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Plans Inside the Desk</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-slate sm:text-base">
              Begin with the configured starter level and scale through every level available in the desk.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ...levels.map((level, index) => ({ tier: level.name, name: level.tier || level.name, rate: rateLabel(level.rateBps), range: rangeLabel(level), note: `${level.durationDays} day${level.durationDays === 1 ? "" : "s"}`, featured: index === 0 })),
            ].map((plan) => (
              <article
                key={plan.tier}
                className={cn(
                  "card-surface card-interactive rounded-2xl border bg-surface p-5",
                  plan.featured ? "border-brand/50 ring-2 ring-brand/10" : "border-line",
                )}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-brand">{plan.tier}</span>
                  <span className="text-slate">{plan.note}</span>
                </div>
                <h3 className="mt-2 text-lg font-semibold">{plan.name}</h3>
                <p className="mt-3 font-mono text-3xl font-semibold text-success tabular-nums">
                  {plan.rate} <span className="font-sans text-xs font-medium text-slate">/ day</span>
                </p>
                <p className="mt-1 text-sm text-slate tabular-nums">Range: {plan.range}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              to="/signup"
              className="btn-tactile group inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20"
            >
              Create an Account
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-surface px-4 py-8 sm:px-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Mark />
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate sm:text-sm">
            <Link to="/login" className="hover:text-ink">Log In</Link>
            <Link to="/signup" className="hover:text-ink">Sign Up</Link>
            <Link to="/support" className="hover:text-ink">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HeadphonesIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 13a8 8 0 0 1 16 0" />
      <rect x="3" y="13" width="4" height="7" rx="1" />
      <rect x="17" y="13" width="4" height="7" rx="1" />
    </svg>
  );
}

function PreviewCard() {
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const previewLevel = levels.find((level) => level.id === 1) ?? levels[0];
  const [tf, setTf] = useState<"24H" | "7D" | "30D">("7D");
  const current = DEMO_SERIES[tf];

  return (
    <div className="relative">
      <div className="absolute -top-6 right-0 h-52 w-52 rounded-full bg-brand/15 blur-3xl" />
      <div className="card-surface relative overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="grid grid-cols-1 sm:grid-cols-[9rem_1fr]">
          <aside className="hidden border-r border-line bg-brand-mist/40 p-4 text-xs sm:block">
            <p className="flex items-center gap-1.5 font-semibold text-ink">
              <Lock className="size-3 text-brand" /> Desk Live
            </p>
            <ul className="mt-4 space-y-1.5 text-slate">
              {["Home", "Auto Trade", "Income", "Referral", "Deposit", "Withdrawal", "Transactions"].map((item) => (
                <li
                  key={item}
                  className={
                    item === "Home"
                      ? "rounded-lg bg-brand-soft px-2.5 py-1.5 font-semibold text-brand"
                      : "px-2.5 py-1"
                  }
                >
                  {item}
                </li>
              ))}
            </ul>
          </aside>
          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <AiSignalEqualizer active tone="brand" />
                  <p className="text-sm font-semibold">AI Desk Terminal</p>
                </div>
                <p className="mt-0.5 text-xs text-slate">Hover chart to inspect cycle yield</p>
              </div>
              <div className="inline-flex rounded-full bg-brand-mist p-0.5 text-[11px] font-semibold">
                {(["24H", "7D", "30D"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTf(item)}
                    className={cn(
                      "rounded-full px-2.5 py-1 transition-all duration-150",
                      tf === item ? "bg-brand text-surface shadow-xs" : "text-slate hover:text-ink",
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line bg-surface p-3">
                <p className="text-[11px] text-slate">Projected Balance</p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{current.balance}</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-3">
                <p className="text-[11px] text-slate">Period Yield</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-success tabular-nums">{current.gain}</p>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-line bg-brand-mist/35 p-3">
              <InteractiveAreaChart
                data={current.points}
                showAxes={false}
                compact
                heightClass="h-24"
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate">
              <span>{previewLevel?.name ?? "Configured Trading Level"}</span>
              <span className="font-mono font-medium text-ink tabular-nums">Next reset · 12:34:56</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
