import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  Bot,
  ChartColumn,
  Check,
  ChevronRight,
  Crown,
  ExternalLink,
  Layers,
  Sparkles,
  Trophy,
  UserRound,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Shell } from "@/components/desk/shell";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/home")({
  component: HomeConceptImplementationPage,
});

function HomeConceptImplementationPage() {
  const [activeTab, setActiveTab] = useState<"home" | "income" | "trade" | "referral" | "profile">("home");

  return (
    <Shell>
      <div className="min-h-screen bg-[#021B1A] text-white selection:bg-[#62D6C9] selection:text-[#073B3A]">
        {/* Top Header Navigation */}
        <header className="sticky top-0 z-40 border-b border-[#087F7A]/30 bg-[#073B3A]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#62D6C9] to-[#087F7A] text-[#073B3A] shadow-lg shadow-[#62D6C9]/20">
                <span className="font-bold tracking-tighter">A</span>
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-white">Ally Invest</span>
            </div>

            <div className="hidden rounded-full border border-white/15 bg-white/[0.06] px-5 py-2 text-sm font-medium tracking-wide text-[#9ED8D2] lg:block">
              Home Screen — Complete Flow & Key Sections
            </div>

            <nav className="flex items-center gap-6 text-sm font-semibold text-white/90">
              <Link to="/auto-trade" className="flex items-center gap-1.5 rounded-full border border-[#62D6C9]/40 bg-[#62D6C9]/10 px-4 py-2 text-[#62D6C9] transition-all hover:bg-[#62D6C9]/20">
                <Zap className="size-4" /> Trade
              </Link>
              <Link to="/income" className="hidden transition-colors hover:text-[#62D6C9] sm:inline-block">Earn</Link>
              <Link to="/tasks" className="hidden transition-colors hover:text-[#62D6C9] sm:inline-block">Progress</Link>
              <Link to="/withdrawal" className="hidden transition-colors hover:text-[#62D6C9] sm:inline-block">Withdraw</Link>
            </nav>
          </div>
        </header>

        {/* Main Showcase Grid */}
        <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 xl:grid-cols-[repeat(3,338px)_1fr] items-start justify-center">
            
            {/* Phone 1: Home Screen State */}
            <div className="mx-auto w-full max-w-[338px] rounded-[42px] border-[8px] border-[#1C2C2C] bg-[#073B3A] p-3 shadow-[0_25px_60px_rgba(7,59,58,0.5)]">
              {/* Phone Status Bar */}
              <div className="flex items-center justify-between px-3 pt-1 pb-3 text-xs font-semibold text-white/90">
                <span>8:51</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px]">5G</span>
                  <div className="size-2 rounded-full bg-emerald-400" />
                </div>
              </div>

              {/* App Bar */}
              <div className="flex items-center justify-between px-2 pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-xl bg-[#62D6C9] text-[#073B3A]">
                    <span className="text-xs font-bold">A</span>
                  </div>
                  <span className="font-bold text-sm tracking-tight">Ally Invest</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
                    <Bell className="size-4" />
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-[#62D6C9] text-[#073B3A] text-xs font-bold">
                    PO
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
                    <ExternalLink className="size-4" />
                  </div>
                </div>
              </div>

              {/* Greeting & Journey Banner */}
              <div className="px-2">
                <p className="text-xs font-medium text-[#9ED8D2]">Good morning, Precious 👋</p>
                <h1 className="mt-0.5 text-xl font-bold tracking-tight">Your Trading Journey</h1>
                <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                  Grow your capital, complete levels, earn daily and withdraw anytime.
                </p>

                {/* Circular Level Progress Card */}
                <div className="mt-4 flex items-center gap-4 rounded-2xl bg-white/[0.06] p-3 border border-white/10">
                  <div className="relative flex size-20 shrink-0 items-center justify-center rounded-full bg-conic from-[#62D6C9] to-white/15 p-1"
                    style={{ background: "conic-gradient(#62D6C9 70%, rgba(255,255,255,0.15) 0)" }}
                  >
                    <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#073B3A] text-center">
                      <Crown className="size-3 text-[#62D6C9]" />
                      <span className="text-[10px] font-bold">Level 1</span>
                      <span className="text-xs font-extrabold">70%</span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[10px] text-white/60">
                      <span>Next Level</span>
                      <span className="text-[#62D6C9] font-medium">30% to Level 2</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full rounded-full bg-[#62D6C9]" style={{ width: "70%" }} />
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] font-semibold text-white/90">$60.00 / $100.00</p>
                  </div>
                </div>

                {/* Streak & Earn pills */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2 rounded-xl bg-white/[0.06] p-2.5 border border-white/10">
                    <div className="flex size-7 items-center justify-center rounded-lg bg-orange-500/20 text-orange-400">
                      🔥
                    </div>
                    <div>
                      <p className="text-[10px] text-white/60">3 Day Streak</p>
                      <p className="text-xs font-bold">Keep it up!</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/[0.06] p-2.5 border border-white/10">
                    <div className="flex size-7 items-center justify-center rounded-lg bg-[#62D6C9]/20 text-[#62D6C9]">
                      <Trophy className="size-3.5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-white/60">Today's Earn</p>
                      <p className="font-mono text-xs font-bold">$4.20</p>
                    </div>
                  </div>
                </div>

                {/* Total Balance Card */}
                <div className="mt-3 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#087F7A] to-[#073B3A] p-3.5 border border-[#62D6C9]/30">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-[#9ED8D2] font-medium">Total Balance</p>
                    <Sparkles className="size-3.5 text-[#62D6C9]" />
                  </div>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-tight">$320.00</p>
                  
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5">
                    <div>
                      <p className="text-[9px] text-white/60">Trading Balance</p>
                      <p className="font-mono text-xs font-bold">$220.00</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-white/60">Total Deposited</p>
                      <p className="font-mono text-xs font-bold">$100.00</p>
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Link to="/deposit" className="flex flex-col items-center justify-center gap-1 rounded-xl bg-[#62D6C9] py-2.5 text-xs font-bold text-[#073B3A] shadow-sm hover:bg-white">
                    <ArrowDownToLine className="size-4" />
                    Deposit
                  </Link>
                  <Link to="/withdrawal" className="flex flex-col items-center justify-center gap-1 rounded-xl bg-white/10 py-2.5 text-xs font-bold text-white border border-white/15 hover:bg-white/15">
                    <ArrowUpFromLine className="size-4" />
                    Withdraw
                  </Link>
                  <Link to="/auto-trade" className="flex flex-col items-center justify-center gap-1 rounded-xl bg-white/10 py-2.5 text-xs font-bold text-white border border-white/15 hover:bg-white/15">
                    <Layers className="size-4" />
                    Trade
                  </Link>
                </div>

                {/* Your Active Trade Card */}
                <div className="mt-3 rounded-2xl bg-white/[0.06] p-3 border border-white/10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex size-6 items-center justify-center rounded-lg bg-[#62D6C9]/20 text-[#62D6C9]">
                        <Bot className="size-3.5" />
                      </div>
                      <span className="text-xs font-bold">Growth Plan</span>
                    </div>
                    <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[9px] font-black uppercase text-[#073B3A]">
                      LIVE
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-white/70">
                    <span>$100.00</span>
                    <span className="text-emerald-400 font-semibold">+50.00%</span>
                    <span>Day 12/30</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-white/60">Earnings: <strong className="font-mono text-white">$60.00 (60%)</strong></span>
                    <ChevronRight className="size-4 text-[#62D6C9]" />
                  </div>
                </div>
              </div>

              {/* Bottom Tab Bar */}
              <div className="mt-4 flex items-center justify-around border-t border-white/10 pt-2 text-[10px] text-white/60">
                {[
                  { id: "home", label: "Home", icon: UserRound },
                  { id: "income", label: "Income", icon: ChartColumn },
                  { id: "trade", label: "Trade", icon: Layers },
                  { id: "referral", label: "Referral", icon: Trophy },
                  { id: "profile", label: "Profile", icon: UserRound },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 py-1 transition-colors",
                      activeTab === tab.id ? "text-[#62D6C9] font-bold" : "hover:text-white"
                    )}
                  >
                    <tab.icon className="size-4" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Phone 2: Trading Levels & Starter Bonus */}
            <div className="mx-auto w-full max-w-[338px] rounded-[42px] border-[8px] border-[#1C2C2C] bg-[#073B3A] p-3 shadow-[0_25px_60px_rgba(7,59,58,0.5)]">
              {/* Phone Status Bar */}
              <div className="flex items-center justify-between px-3 pt-1 pb-3 text-xs font-semibold text-white/90">
                <span>8:51</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px]">5G</span>
                  <div className="size-2 rounded-full bg-emerald-400" />
                </div>
              </div>

              {/* App Bar */}
              <div className="flex items-center justify-between px-2 pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-xl bg-[#62D6C9] text-[#073B3A]">
                    <span className="text-xs font-bold">A</span>
                  </div>
                  <span className="font-bold text-sm tracking-tight">Ally Invest</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
                    <Bell className="size-4" />
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-[#62D6C9] text-[#073B3A] text-xs font-bold">
                    PO
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
                    <ExternalLink className="size-4" />
                  </div>
                </div>
              </div>

              {/* Trading Levels Header */}
              <div className="px-2 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">Trading Levels</h2>
                  <p className="text-[11px] text-white/65">Choose a plan and grow your earnings.</p>
                </div>
                <Link to="/auto-trade" className="text-xs font-bold text-[#62D6C9] hover:underline">
                  View All →
                </Link>
              </div>

              {/* Level 1 Starter Plan Card */}
              <div className="mt-3 rounded-2xl bg-white/[0.06] p-3.5 border border-[#62D6C9]/40 relative">
                <div className="absolute right-3 top-3 rounded-full bg-lime-300 px-2 py-0.5 text-[9px] font-black uppercase text-[#073B3A]">
                  Popular
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-[#62D6C9] text-[#073B3A]">
                    <Crown className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold">Level 1 Starter Plan</h3>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1 text-center border-y border-white/10 py-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#62D6C9]">50.00%</p>
                    <p className="text-[9px] text-white/60">Daily Rate</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold">30 Days</p>
                    <p className="text-[9px] text-white/60">Duration</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold">$20 - $100</p>
                    <p className="text-[9px] text-white/60">Deposit Range</p>
                  </div>
                </div>
                <Link to="/auto-trade" className="mt-3 flex w-full items-center justify-center rounded-xl bg-[#62D6C9] py-2 text-xs font-bold text-[#073B3A]">
                  Activate Plan →
                </Link>
              </div>

              {/* Level 2 Growth Plan Card */}
              <div className="mt-2.5 rounded-2xl bg-white/[0.06] p-3.5 border border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-white/15 text-white">
                    <ChartColumn className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold">Level 2 Growth Plan</h3>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1 text-center border-y border-white/10 py-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#62D6C9]">50.00%</p>
                    <p className="text-[9px] text-white/60">Daily Rate</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold">30 Days</p>
                    <p className="text-[9px] text-white/60">Duration</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold">$100 - $500</p>
                    <p className="text-[9px] text-white/60">Deposit Range</p>
                  </div>
                </div>
                <Link to="/auto-trade" className="mt-3 flex w-full items-center justify-center rounded-xl bg-white/15 py-2 text-xs font-bold text-white hover:bg-white/20">
                  Activate Plan →
                </Link>
              </div>

              {/* Level 3 Pro Plan Card */}
              <div className="mt-2.5 rounded-2xl bg-white/[0.06] p-3.5 border border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-white/15 text-white">
                    <Zap className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold">Level 3 Pro Plan</h3>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1 text-center border-y border-white/10 py-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#62D6C9]">50.00%</p>
                    <p className="text-[9px] text-white/60">Daily Rate</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold">30 Days</p>
                    <p className="text-[9px] text-white/60">Duration</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold">$500 - $1,000</p>
                    <p className="text-[9px] text-white/60">Deposit Range</p>
                  </div>
                </div>
                <Link to="/auto-trade" className="mt-3 flex w-full items-center justify-center rounded-xl bg-white/15 py-2 text-xs font-bold text-white hover:bg-white/20">
                  Activate Plan →
                </Link>
              </div>

              {/* Starter Bonus Card */}
              <div className="mt-3 rounded-2xl bg-gradient-to-r from-emerald-900/80 to-[#073B3A] p-3.5 border border-emerald-400/30 flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-300 text-xl">
                  🎁
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold">Starter Bonus</h4>
                  <p className="text-[10px] text-white/70 truncate">Activate your first bot trade with a $10.00 bonus.</p>
                  <Link to="/auto-trade" className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#62D6C9] hover:underline">
                    Claim & Trade Now →
                  </Link>
                </div>
              </div>

              {/* Bottom Tab Bar */}
              <div className="mt-4 flex items-center justify-around border-t border-white/10 pt-2 text-[10px] text-white/60">
                {[
                  { id: "home", label: "Home", icon: UserRound },
                  { id: "income", label: "Income", icon: ChartColumn },
                  { id: "trade", label: "Trade", icon: Layers },
                  { id: "referral", label: "Referral", icon: Trophy },
                  { id: "profile", label: "Profile", icon: UserRound },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 py-1 transition-colors",
                      activeTab === tab.id ? "text-[#62D6C9] font-bold" : "hover:text-white"
                    )}
                  >
                    <tab.icon className="size-4" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Phone 3: Performance, Missions, Leaderboard */}
            <div className="mx-auto w-full max-w-[338px] rounded-[42px] border-[8px] border-[#1C2C2C] bg-[#073B3A] p-3 shadow-[0_25px_60px_rgba(7,59,58,0.5)]">
              {/* Phone Status Bar */}
              <div className="flex items-center justify-between px-3 pt-1 pb-3 text-xs font-semibold text-white/90">
                <span>8:51</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px]">5G</span>
                  <div className="size-2 rounded-full bg-emerald-400" />
                </div>
              </div>

              {/* App Bar */}
              <div className="flex items-center justify-between px-2 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-xl bg-[#62D6C9] text-[#073B3A]">
                    <span className="text-xs font-bold">A</span>
                  </div>
                  <span className="font-bold text-sm tracking-tight">Ally Invest</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
                    <Bell className="size-4" />
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-[#62D6C9] text-[#073B3A] text-xs font-bold">
                    PO
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
                    <ExternalLink className="size-4" />
                  </div>
                </div>
              </div>

              {/* Performance Summary Card */}
              <div className="rounded-2xl bg-white/[0.06] p-3 border border-white/10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xs font-bold">Performance Summary</h2>
                    <p className="text-[10px] text-white/65">Track your live earnings and plan progress.</p>
                  </div>
                  <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                    Active Trade
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white/5 p-2">
                    <p className="text-[9px] text-white/60">Total Earnings</p>
                    <p className="font-mono text-xs font-bold text-[#62D6C9]">$60.00</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2">
                    <p className="text-[9px] text-white/60">Return Rate</p>
                    <p className="font-mono text-xs font-bold text-emerald-400">+50.0%</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-2">
                    <p className="text-[9px] text-white/60">Duration</p>
                    <p className="font-mono text-xs font-bold">Day 12/30</p>
                  </div>
                </div>
              </div>

              {/* Today's Missions */}
              <div className="mt-3 rounded-2xl bg-white/[0.06] p-3 border border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold flex items-center gap-1.5">
                    <Trophy className="size-3.5 text-[#62D6C9]" /> Today's Missions
                  </h3>
                  <span className="rounded-full bg-[#62D6C9]/20 px-2 py-0.5 text-[9px] font-semibold text-[#62D6C9]">
                    2/3 Complete
                  </span>
                </div>

                <div className="mt-2.5 space-y-2">
                  <div className="flex items-center justify-between rounded-xl bg-white/5 p-2">
                    <div className="flex items-center gap-2">
                      <div className="flex size-5 items-center justify-center rounded-full bg-emerald-400 text-[#073B3A]">
                        <Check className="size-3" />
                      </div>
                      <span className="text-[11px] font-medium">Daily Check-In</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#62D6C9]">+ $0.50</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/5 p-2">
                    <div className="flex items-center gap-2">
                      <div className="flex size-5 items-center justify-center rounded-full bg-emerald-400 text-[#073B3A]">
                        <Check className="size-3" />
                      </div>
                      <span className="text-[11px] font-medium">Keep an Active Trade</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#62D6C9]">+20 pts</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/5 p-2">
                    <div className="flex items-center gap-2">
                      <div className="flex size-5 items-center justify-center rounded-full border border-white/30" />
                      <span className="text-[11px] font-medium">Refer a Friend</span>
                    </div>
                    <span className="text-[10px] font-bold text-white/60">+50 pts</span>
                  </div>
                </div>
              </div>

              {/* Leaderboard */}
              <div className="mt-3 rounded-2xl bg-gradient-to-b from-teal-950 to-[#073B3A] p-3 border border-[#62D6C9]/30">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold flex items-center gap-1.5 text-[#62D6C9]">
                    <Crown className="size-3.5" /> Leaderboard
                  </h3>
                  <span className="text-[9px] text-white/60">Top Traders</span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {/* Rank 2 */}
                  <div className="rounded-xl bg-white/[0.05] p-2 flex flex-col items-center">
                    <div className="relative">
                      <img src="/ally-invest/avatar2.jpg" alt="" className="size-10 rounded-full object-cover border border-[#62D6C9]" />
                      <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-slate-400 text-[9px] font-bold text-black">2</span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] font-bold">$980.00</p>
                  </div>

                  {/* Rank 1 */}
                  <div className="rounded-xl bg-[#62D6C9]/15 p-2 flex flex-col items-center border border-[#62D6C9]/40 relative">
                    <div className="absolute -top-3">
                      <Crown className="size-4 text-amber-400 fill-amber-400" />
                    </div>
                    <div className="relative mt-1">
                      <img src="/ally-invest/avatar1.jpg" alt="" className="size-12 rounded-full object-cover border-2 border-amber-400" />
                      <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-black">1</span>
                    </div>
                    <p className="mt-1 font-mono text-xs font-extrabold text-[#62D6C9]">$1,240.0</p>
                  </div>

                  {/* Rank 3 */}
                  <div className="rounded-xl bg-white/[0.05] p-2 flex flex-col items-center">
                    <div className="relative">
                      <img src="/ally-invest/avatar3.jpg" alt="" className="size-10 rounded-full object-cover border border-[#62D6C9]" />
                      <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-amber-700 text-[9px] font-bold text-white">3</span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] font-bold">$760.00</p>
                  </div>
                </div>
              </div>

              {/* Bottom Tab Bar */}
              <div className="mt-4 flex items-center justify-around border-t border-white/10 pt-2 text-[10px] text-white/60">
                {[
                  { id: "home", label: "Home", icon: UserRound },
                  { id: "income", label: "Income", icon: ChartColumn },
                  { id: "trade", label: "Trade", icon: Layers },
                  { id: "referral", label: "Referral", icon: Trophy },
                  { id: "profile", label: "Profile", icon: UserRound },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 py-1 transition-colors",
                      activeTab === tab.id ? "text-[#62D6C9] font-bold" : "hover:text-white"
                    )}
                  >
                    <tab.icon className="size-4" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Side Annotation & Flow Cards */}
            <div className="space-y-6 lg:col-span-3 xl:col-span-1">
              
              {/* Section Breakdown & Flow */}
              <div className="rounded-3xl border border-[#087F7A]/40 bg-[#073B3A]/85 p-5 shadow-xl backdrop-blur-md">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#62D6C9]">
                  <Sparkles className="size-4" /> Section Breakdown & Flow
                </h3>
                <div className="mt-4 space-y-3 text-xs">
                  {[
                    "Top Area – Welcome, level, streak & today's earnings",
                    "Balance Area – Total, trading & deposited",
                    "Quick Actions – Deposit, Withdraw, Trade",
                    "Active Trade – Live trade progress & earnings",
                    "Trading Levels – First 3 plans (View All → Trade page)",
                    "Starter Bonus – Claim and start first trade",
                    "Performance – Earnings, return rate & duration (shows after activation)",
                    "Missions & Leaderboard – Keep users engaged and coming back",
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-start gap-3 rounded-xl bg-white/[0.04] p-2.5">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#62D6C9] text-[10px] font-bold text-[#073B3A]">
                        {idx + 1}
                      </span>
                      <span className="text-white/80 leading-relaxed">{text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions (Expanded View) */}
              <div className="rounded-3xl border border-[#087F7A]/40 bg-[#073B3A]/85 p-5 shadow-xl backdrop-blur-md">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#62D6C9]">
                  <Layers className="size-4" /> Quick Actions (Expanded View)
                </h3>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#62D6C9] p-3 text-center text-[#073B3A]">
                    <div className="mx-auto flex size-8 items-center justify-center rounded-xl bg-[#073B3A] text-[#62D6C9] mb-2">
                      <ArrowDownToLine className="size-4" />
                    </div>
                    <p className="font-bold text-xs">Deposit</p>
                    <p className="mt-1 text-[9px] opacity-80 leading-tight">Add funds instantly</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3 text-center text-white border border-white/15">
                    <div className="mx-auto flex size-8 items-center justify-center rounded-xl bg-white/20 text-white mb-2">
                      <ArrowUpFromLine className="size-4" />
                    </div>
                    <p className="font-bold text-xs">Withdraw</p>
                    <p className="mt-1 text-[9px] text-white/60 leading-tight">Cash out your earnings</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3 text-center text-white border border-white/15">
                    <div className="mx-auto flex size-8 items-center justify-center rounded-xl bg-white/20 text-white mb-2">
                      <Layers className="size-4" />
                    </div>
                    <p className="font-bold text-xs">Trade</p>
                    <p className="mt-1 text-[9px] text-white/60 leading-tight">Choose or manage a plan</p>
                  </div>
                </div>
              </div>

              {/* User Journey Flow */}
              <div className="rounded-3xl border border-[#087F7A]/40 bg-[#073B3A]/85 p-5 shadow-xl backdrop-blur-md">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#62D6C9]">
                  <Zap className="size-4" /> User Journey Flow
                </h3>
                <div className="mt-4 flex items-center justify-between gap-2 text-center">
                  {[
                    { label: "Deposit", icon: ArrowDownToLine },
                    { label: "Activate Plan", icon: Layers },
                    { label: "Earn Daily", icon: ChartColumn },
                    { label: "Withdraw Anytime", icon: ArrowUpFromLine },
                  ].map((step, idx, arr) => (
                    <div key={step.label} className="flex-1 flex flex-col items-center">
                      <div className="flex size-10 items-center justify-center rounded-full bg-[#62D6C9] text-[#073B3A] shadow-md shadow-[#62D6C9]/30">
                        <step.icon className="size-4" />
                      </div>
                      <p className="mt-2 text-[10px] font-bold text-white/90 leading-tight">{step.label}</p>
                      {idx < arr.length - 1 && (
                        <div className="hidden" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </main>
      </div>
    </Shell>
  );
}
