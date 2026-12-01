import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, Layers, Shield, UserRound, Zap } from "lucide-react";
import { FeatureRow, Mark, Pill } from "@/components/tradebot/chrome";

export const Route = createFileRoute("/")({
  component: Landing,
});

const STEPS = [
  { icon: UserRound, title: "Create an Account", text: "Sign up and set up your trading profile." },
  { icon: Layers, title: "Activate a Trading Plan", text: "Choose a plan that fits your goals." },
  { icon: Bot, title: "Let the Bot Trade", text: "Our automated system executes trades for you." },
  { icon: Zap, title: "Track & Withdraw", text: "Monitor your income and withdraw when ready." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
        <Mark />
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate md:flex">
          <a href="#home" className="text-brand">Home</a>
          <a href="#how">How It Works</a>
          <a href="#features">Features</a>
          <a href="#plans">Plans</a>
          <a href="#support">Support</a>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/support" className="hidden items-center gap-1 text-sm font-medium whitespace-nowrap sm:inline-flex">
            <HeadphonesIcon /> Support
          </Link>
          <Link to="/login" className="inline-flex h-10 items-center rounded-xl border border-line px-3.5 text-sm font-semibold whitespace-nowrap sm:px-4">
            Log In
          </Link>
          <Link to="/signup" className="inline-flex h-10 items-center rounded-xl bg-brand px-3.5 text-sm font-semibold whitespace-nowrap text-surface sm:px-4">
            Sign Up
          </Link>
        </div>
      </header>

      <section id="home" className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:gap-10 sm:px-5 sm:py-12 lg:grid-cols-2">
        <div>
          <Pill>
            <Bot className="size-4" /> AI Trading Automation
          </Pill>
          <h1 className="mt-4 font-display text-3xl leading-[1.12] font-semibold tracking-tight text-balance sm:mt-5 sm:text-5xl">
            Automated Trading Built for Everyone
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate sm:mt-4 sm:text-base">
            A smart, simple and secure way to participate in automated trading. Activate a plan, let the bot operate, and track your real-time returns.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link to="/signup" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold whitespace-nowrap text-surface">
              Sign Up – Get Started <ArrowRight className="size-4" />
            </Link>
            <Link to="/login" className="inline-flex h-12 items-center justify-center rounded-xl border border-line px-5 text-sm font-semibold whitespace-nowrap">
              Log In
            </Link>
          </div>
          <div className="hidden md:block">
            <FeatureRow
              items={[
                { icon: "shield", title: "Secure & Reliable", text: "Your account and funds are protected" },
                { icon: "zap", title: "Automated Trading", text: "AI-powered market operations" },
                { icon: "bars", title: "Track & Withdraw", text: "Monitor your progress and access your funds" },
              ]}
            />
          </div>
        </div>
        <div className="hidden md:block">
          <PreviewCard />
        </div>
      </section>

      <section id="how" className="bg-brand-mist px-4 py-10 sm:px-5 sm:py-16">
        <div className="mx-auto max-w-6xl text-center">
          <Pill>HOW IT WORKS</Pill>
          <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight sm:text-4xl">A Simple, Automated Trading Process</h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-slate sm:mt-3 sm:text-base">
            Get started in a few easy steps and let the trading bot handle the market operations for you.
          </p>
          <div className="mt-7 grid gap-3 sm:mt-10 sm:gap-4 md:grid-cols-4">
            {STEPS.map((step) => (
              <article key={step.title} className="rounded-2xl border border-line bg-surface p-4 text-left sm:p-5">
                <step.icon className="size-5 text-brand" />
                <h3 className="mt-2.5 font-semibold sm:mt-3">{step.title}</h3>
                <p className="mt-1 text-sm text-slate">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto grid max-w-6xl gap-3 px-4 py-10 sm:gap-4 sm:px-5 sm:py-16 md:grid-cols-3">
        {[
          ["Secure & Private", "Your account and funds are protected."],
          ["Automated Trading", "AI-powered market operations."],
          ["Real-Time Tracking", "Monitor your income and performance."],
        ].map(([title, text]) => (
          <article key={title} className="rounded-2xl border border-line p-4 sm:p-5">
            <Shield className="size-5 text-brand" />
            <h3 className="mt-2.5 font-semibold sm:mt-3">{title}</h3>
            <p className="mt-1 text-sm text-slate">{text}</p>
          </article>
        ))}
      </section>

      <section id="plans" className="bg-brand-mist px-4 py-10 sm:px-5 sm:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Plans inside the desk</h2>
          <p className="mt-2 text-sm text-slate sm:text-base">Starter through higher levels, activated from your trading balance.</p>
          <Link to="/signup" className="mt-5 inline-flex h-12 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-surface sm:mt-6">
            Create an account
          </Link>
        </div>
      </section>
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
  return (
    <div className="relative">
      <div className="absolute -top-6 right-0 h-48 w-48 rounded-full bg-brand/20 blur-2xl" />
      <div className="relative overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-[9rem_1fr]">
          <aside className="hidden border-r border-line p-4 text-xs sm:block">
            <p className="font-semibold">TradeBot</p>
            <ul className="mt-4 space-y-2 text-slate">
              {["Home", "Income", "Plans", "Referral", "Deposit", "Withdrawal", "Transactions", "Account"].map((item) => (
                <li key={item} className={item === "Home" ? "rounded-lg bg-brand-soft px-2 py-1 font-medium text-brand" : "px-2"}>
                  {item}
                </li>
              ))}
            </ul>
          </aside>
          <div className="p-4">
            <p className="font-semibold">Welcome back</p>
            <p className="text-xs text-slate">Your trading account is active</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line p-3">
                <p className="text-xs text-slate">Wallet Balance</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">$1,240.00</p>
              </div>
              <div className="rounded-2xl border border-line p-3">
                <p className="text-xs text-slate">Active Trading Level</p>
                <p className="mt-1 font-semibold">Starter Plan</p>
              </div>
              <div className="rounded-2xl border border-line p-3">
                <p className="text-xs text-slate">Trading Performance</p>
                <svg viewBox="0 0 120 36" className="mt-2 h-8 w-full text-brand">
                  <path d="M2 28 C 18 26, 24 12, 40 16 S 70 30, 88 18 112 8, 118 6" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
              <div className="rounded-2xl border border-line p-3">
                <p className="text-xs text-slate">Next Income / Reset</p>
                <p className="mt-2 font-mono text-lg font-semibold tabular-nums">12 : 34 : 56</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
