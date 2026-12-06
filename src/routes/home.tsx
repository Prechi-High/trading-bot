import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, ChartColumn, Check, ChevronRight, Eye, Sparkles, Trophy, Users } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Shell } from "@/components/desk/shell";
import { DEFAULT_LEVELS, dailyIncome, money, rangeLabel, rateLabel, type Cycle, type Level } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/home")({ component: HomePage });

function HomePage() {
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const accrual = useDesk((s) => s.accrualCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const referrals = useDesk((s) => s.referrals);
  const checkedInDate = useDesk((s) => s.checkedInDate);
  const referralConfig = useDesk((s) => s.referralConfig);
  const unlockedThrough = useDesk((s) => s.unlockedThrough);
  const levels = useDesk((s) => s.levels?.length ? s.levels : DEFAULT_LEVELS);
  const loadLevels = useDesk((s) => s.loadLevels);
  const hydrateFromServer = useDesk((s) => s.hydrateFromServer);
  const tickAccrual = useDesk((s) => s.tickAccrual);

  useEffect(() => { void loadLevels(); }, [loadLevels]);
  useEffect(() => { if (profile.email) void hydrateFromServer(profile.email); }, [hydrateFromServer, profile.email]);
  useEffect(() => { const id = window.setInterval(tickAccrual, 2000); return () => window.clearInterval(id); }, [tickAccrual]);

  const activeLevels = useMemo(() => levels.filter((l) => l.status !== "Inactive").sort((a, b) => a.id - b.id), [levels]);
  const totalBalance = withdrawable + trading + accrual;
  const deposited = ledger.filter((e) => e.kind === "deposit" && e.status === "completed").reduce((s, e) => s + Math.max(0, e.amountCents), 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayIncome = ledger.filter((e) => e.kind === "income" && e.status === "completed" && e.createdAt.slice(0, 10) === today).reduce((s, e) => s + Math.max(0, e.amountCents), 0);
  const activeLevel = cycle ? activeLevels.find((l) => l.id === cycle.level) || null : null;
  const daysCompleted = cycle && activeLevel ? Math.max(0, activeLevel.durationDays - cycle.daysLeft) : 0;
  const tradeProgress = cycle && activeLevel ? Math.min(100, Math.round(daysCompleted / Math.max(1, activeLevel.durationDays) * 100)) : 0;
  const nextLevel = activeLevels.find((l) => l.id > (cycle?.level ?? unlockedThrough)) || null;
  const nextTarget = nextLevel?.minCents || 0;
  const levelProgress = nextTarget > 0 ? Math.min(100, Math.round(trading / nextTarget * 100)) : (cycle ? tradeProgress : 70);
  const missionState = [checkedInDate === today, cycle?.status === "active", referrals.length > 0];
  const leaderboard = [
    { name: profile.name || "You", value: totalBalance, mine: true },
    ...referrals.filter((r) => r.status === "active").sort((a, b) => (b.activatedLevelCents ?? b.depositCents ?? 0) - (a.activatedLevelCents ?? a.depositCents ?? 0)).slice(0, 2).map((r) => ({ name: r.name, value: r.activatedLevelCents ?? r.depositCents ?? 0, mine: false }))
  ].sort((a, b) => b.value - a.value).slice(0, 3);

  return (
    <Shell>
      <div className="home-design relative -mx-4 -my-5 min-h-[calc(100vh-3.5rem)] overflow-hidden bg-[#021817] text-[#F5FFFE] md:-mx-6 md:-my-7">
        <img src="/ally-invest/hero-dark-gradient.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-[520px] w-full object-cover opacity-90" />
        <div className="pointer-events-none absolute left-1/2 top-0 size-[34rem] -translate-x-1/2 rounded-full bg-[#087F7A]/15 blur-[100px]" />
        <div className="relative mx-auto max-w-[520px] px-4 pb-10 pt-2 sm:px-5 md:max-w-[620px]">
          <HomeHeader name={profile.name} />
          <JourneyCard profileName={profile.name} totalBalance={totalBalance} trading={trading} deposited={deposited} todayIncome={todayIncome} levelProgress={levelProgress} nextLevel={nextLevel} nextTarget={nextTarget} activeLevel={activeLevel} cycle={cycle} />
          <QuickActions />
          <ActiveTrade cycle={cycle} activeLevel={activeLevel} accrual={accrual} daysCompleted={daysCompleted} tradeProgress={tradeProgress} />
          <TradingLevels levels={activeLevels} cycle={cycle} trading={trading} unlockedThrough={unlockedThrough} />
          <StarterBonus level={activeLevels[0]} />
          <Performance cycle={cycle} activeLevel={activeLevel} todayIncome={todayIncome} accrual={accrual} />
          <Missions state={missionState} cycle={cycle} activeLevel={activeLevel} referrals={referrals} referralConfig={referralConfig} />
          <Leaderboard entries={leaderboard} />
          <JourneyFlow />
        </div>
      </div>
    </Shell>
  );
}

function HomeHeader({ name }: { name: string }) {
  return <header className="flex items-center justify-between py-2">
    <img src="/ally-invest/ally-invest-logo.svg" alt="Ally Invest" className="h-9 w-auto max-w-[155px]" />
    <div className="flex items-center gap-2">
      <button type="button" className="glass-icon"><Bell className="size-4" /></button>
      <Link to="/account" className="flex size-9 items-center justify-center rounded-full bg-[#62D6C9] text-[11px] font-black text-[#073B3A]">{initials(name || "PO")}</Link>
    </div>
  </header>;
}

function JourneyCard({ totalBalance, trading, deposited, todayIncome, levelProgress, nextLevel, nextTarget, activeLevel, cycle, profileName }: { totalBalance: number; trading: number; deposited: number; todayIncome: number; levelProgress: number; nextLevel: Level | null; nextTarget: number; activeLevel: Level | null; cycle: Cycle | null; profileName: string }) {
  return <section className="glass-panel hero-panel mt-2">
    <img src="/ally-invest/progress-arrow.svg" alt="" aria-hidden className="pointer-events-none absolute right-0 top-8 w-36 opacity-80" />
    <div className="relative z-10">
      <p className="text-[13px] font-medium text-[#B9E8E2]">{greeting()}, {firstName(profileName) || "Trader"} 👋</p>
      <h1 className="mt-0.5 text-[27px] font-black tracking-[-.045em]">Your Trading Journey</h1>
      <p className="mt-1 max-w-[330px] text-[12px] leading-5 text-white/60">Grow your capital, complete levels, earn daily and withdraw anytime.</p>
      <div className="mt-5 grid grid-cols-[126px_1fr] items-center gap-4">
        <ProgressRing value={levelProgress} activeLevel={activeLevel} />
        <div className="min-w-0">
          <p className="text-[10px] text-white/45">Next Level</p>
          <p className="mt-0.5 text-[15px] font-black text-[#62D6C9]">{nextLevel ? (Math.max(0, 100 - levelProgress) + "% to Level " + (nextLevel.id + 1)) : "All levels unlocked"}</p>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#087F7A] via-[#62D6C9] to-[#DDF5F3] shadow-[0_0_16px_rgba(98,214,201,.7)]" style={{ width: levelProgress + "%" }} /></div>
          <div className="mt-2 flex items-center justify-between text-[11px]"><span className="text-white/60">{money(trading)} / {money(nextTarget)}</span><ChevronRight className="size-4 text-white/70" /></div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="small-stat"><img src="/ally-invest/fire-premium.svg" alt="" className="size-11" /><div><p className="text-[12px] font-bold">3 Day Streak</p><p className="text-[10px] text-white/50">Keep it up!</p></div></div>
        <div className="small-stat"><img src="/ally-invest/trophy-premium.svg" alt="" className="size-11" /><div><p className="text-[12px] font-bold">Today's Earn</p><p className="text-[15px] font-black">{money(todayIncome)}</p></div></div>
      </div>
      <div className="balance-card mt-3.5">
        <div className="relative z-10 flex items-start justify-between"><div><p className="flex items-center gap-1.5 text-[12px] font-medium text-white/75"><Eye className="size-4 text-[#62D6C9]" />Total Balance</p><p className="mt-0.5 text-[34px] font-black tracking-[-.055em]">{money(totalBalance)}</p></div><Sparkles className="size-4 text-[#62D6C9]" /></div>
        <img src="/ally-invest/glow-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full object-cover opacity-55" />
        <div className="relative z-10 mt-4 grid grid-cols-2 divide-x divide-white/10">
          <BalanceItem icon="/ally-invest/icon-layers.svg" label="Trading Balance" value={money(trading)} />
          <BalanceItem icon="/ally-invest/icon-wallet.svg" label="Total Deposited" value={money(deposited)} />
        </div>
      </div>
    </div>
  </section>;
}

function ProgressRing({ value, activeLevel }: { value: number; activeLevel: Level | null }) {
  return <div className="mx-auto flex size-[122px] items-center justify-center rounded-full p-[8px]" style={{ background: "conic-gradient(#62D6C9 " + value + "%, rgba(255,255,255,.10) 0)" }}>
    <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#063533] text-center shadow-[inset_0_0_30px_rgba(0,0,0,.2)]">
      <img src="/ally-invest/icon-crown.svg" alt="" className="size-5" />
      <span className="text-[11px] font-bold text-white/75">Level {activeLevel ? activeLevel.id + 1 : 1}</span>
      <span className="text-[19px] font-black">{Math.round(value)}%</span>
    </div>
  </div>;
}

function BalanceItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return <div className="flex min-w-0 items-center gap-2.5 px-1 first:pr-3 last:pl-3"><img src={icon} alt="" className="size-7 shrink-0" /><div className="min-w-0"><p className="truncate text-[9px] text-white/45">{label}</p><p className="text-[12px] font-black">{value}</p></div></div>;
}

function QuickActions() {
  return <section className="mt-3 grid grid-cols-3 gap-2.5">
    <QuickAction to="/deposit" icon="/ally-invest/icon-deposit.svg" label="Deposit" primary />
    <QuickAction to="/withdrawal" icon="/ally-invest/icon-withdraw.svg" label="Withdraw" />
    <QuickAction to="/auto-trade" icon="/ally-invest/icon-trade.svg" label="Trade" primary />
  </section>;
}
function QuickAction({ to, icon, label, primary }: { to: any; icon: string; label: string; primary?: boolean }) {
  return <Link to={to} className={cn("quick-action", primary && "quick-action-primary")}><img src={icon} alt="" className="size-8" /><span>{label}</span></Link>;
}

function ActiveTrade({ cycle, activeLevel, accrual, daysCompleted, tradeProgress }: { cycle: Cycle | null; activeLevel: Level | null; accrual: number; daysCompleted: number; tradeProgress: number }) {
  return <section className="glass-panel mt-3">
    <div className="flex items-center justify-between"><div><p className="text-[14px] font-black">Your Active Trade</p><p className="mt-0.5 text-[11px] text-white/50">{activeLevel?.name || "No active plan"}</p></div><span className={cn("rounded-full px-2.5 py-1 text-[9px] font-black uppercase", cycle?.status === "active" ? "bg-[#B9FF58] text-[#073B3A]" : "bg-white/10 text-white/45")}>{cycle?.status === "active" ? "Live" : "Idle"}</span></div>
    {cycle?.status === "active" && activeLevel ? <><div className="mt-3 grid grid-cols-3 gap-2"><Metric value={money(cycle.amountCents)} label="Capital" /><Metric value={rateLabel(cycle.rateBps)} label="Daily Rate" /><Metric value={"Day " + daysCompleted + "/" + activeLevel.durationDays} label="Duration" /></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#087F7A] to-[#62D6C9]" style={{ width: tradeProgress + "%" }} /></div><div className="mt-2 flex justify-between text-[10px] text-white/45"><span>Accrued earnings</span><strong className="text-[#62D6C9]">{money(accrual)}</strong></div></> : <Link to="/auto-trade" className="mt-3 flex items-center justify-between rounded-xl bg-white/[.04] px-3 py-3 text-[11px] text-white/55">Choose a plan to start <ChevronRight className="size-4 text-[#62D6C9]" /></Link>}
  </section>;
}

function TradingLevels({ levels, cycle, trading, unlockedThrough }: { levels: Level[]; cycle: Cycle | null; trading: number; unlockedThrough: number }) {
  return <section className="mt-5"><div className="flex items-end justify-between"><div><h2 className="text-[22px] font-black tracking-[-.03em]">Trading Levels</h2><p className="text-[11px] text-white/50">Choose a plan and grow your earnings.</p></div><Link to="/auto-trade" className="text-[11px] font-black text-[#62D6C9]">View All →</Link></div><div className="mt-3 space-y-2.5">{levels.slice(0, 3).map((level, index) => <PlanCard key={level.id} level={level} index={index} cycle={cycle} trading={trading} unlockedThrough={unlockedThrough} />)}</div><div className="mt-3 flex justify-center gap-1.5"><span className="h-1.5 w-6 rounded-full bg-[#62D6C9]" /><span className="h-1.5 w-1.5 rounded-full bg-white/20" /><span className="h-1.5 w-1.5 rounded-full bg-white/20" /></div></section>;
}

function PlanCard({ level, index, cycle, trading, unlockedThrough }: { level: Level; index: number; cycle: Cycle | null; trading: number; unlockedThrough: number }) {
  const active = cycle?.status === "active" && cycle.level === level.id;
  const eligible = level.id === 0 || level.id <= unlockedThrough || trading >= level.minCents;
  const icons = ["/ally-invest/icon-crown.svg", "/ally-invest/icon-income.svg", "/ally-invest/icon-bolt.svg"];
  return <article className={cn("plan-card", active && "plan-card-active")}><img src="/ally-invest/glow-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full object-cover opacity-25" />{index === 0 && <span className="popular-badge">Popular</span>}<div className="relative z-10 flex items-center gap-3"><img src={icons[index] || icons[0]} alt="" className="size-10" /><div className="min-w-0"><p className="text-[17px] font-black">Level {level.id + 1}</p><p className="text-[11px] text-white/55">{level.tier || level.name}</p></div>{active && <span className="ml-auto rounded-full bg-[#B9FF58] px-2 py-1 text-[8px] font-black text-[#073B3A]">LIVE</span>}</div><div className="relative z-10 mt-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl bg-[#032a29]/70 py-2.5 text-center"><PlanMetric value={rateLabel(level.rateBps)} label="Daily Rate" /><PlanMetric value={level.durationDays + " Days"} label="Duration" /><PlanMetric value={rangeLabel(level).replace(" (", " · ").replace(")", "")} label="Deposit Range" /></div><Link to="/activate" search={{ level: level.id }} className={cn("relative z-10 mt-2.5 flex h-10 items-center justify-center rounded-full text-[11px] font-black", eligible ? "bg-gradient-to-r from-[#62D6C9] to-[#DDF5F3] text-[#073B3A] shadow-[0_0_20px_rgba(98,214,201,.18)]" : "pointer-events-none bg-white/10 text-white/35")}>{active ? "Active Plan" : eligible ? "Activate Plan →" : "Unlock with higher deposit"}</Link></article>;
}

function StarterBonus({ level }: { level?: Level }) {
  return <section className="starter-card mt-4"><img src="/ally-invest/starter-gift.svg" alt="" className="absolute -left-2 bottom-1 size-28 object-contain" /><div className="relative z-10 ml-28 min-h-[112px] pr-1"><p className="text-[18px] font-black">Starter Bonus</p><p className="mt-1 text-[11px] leading-4 text-white/65">{level?.bonusGiftCents ? "Activate your first bot trade with a " + money(level.bonusGiftCents) + " bonus." : "Activate your first bot trade and unlock your starter reward."}</p><Link to="/auto-trade" className="mt-3 inline-flex rounded-full bg-gradient-to-r from-[#62D6C9] to-[#DDF5F3] px-4 py-2 text-[10px] font-black text-[#073B3A]">Claim & Trade Now →</Link></div></section>;
}

function Performance({ cycle, activeLevel, todayIncome, accrual }: { cycle: Cycle | null; activeLevel: Level | null; todayIncome: number; accrual: number }) {
  const day = cycle && activeLevel ? activeLevel.durationDays - cycle.daysLeft : 0;
  const heights = [12, 18, 25, 35, 42, 54, 66, 86];
  return <section className="glass-panel mt-5"><div className="flex items-start justify-between"><div><h2 className="text-[21px] font-black">Performance Summary</h2><p className="text-[11px] text-white/50">Track your live earnings and plan progress.</p></div><span className="rounded-full bg-[#B9FF58]/15 px-2 py-1 text-[8px] font-black text-[#B9FF58]">{cycle?.status === "active" ? "Active Trade" : "Ready"}</span></div><div className="mt-4 flex h-16 items-end gap-1.5">{heights.map((h, i) => <span key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-[#087F7A] to-[#62D6C9]" style={{ height: h + "%" }} />)}</div><div className="mt-2 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[.025]"><Metric value={money(todayIncome + accrual)} label="Total Earnings" /><Metric value={cycle ? rateLabel(cycle.rateBps) : "—"} label="Return Rate" /><Metric value={cycle && activeLevel ? "Day " + day + "/" + activeLevel.durationDays : "—"} label="Trade Duration" /></div></section>;
}

function Missions({ state, cycle, activeLevel, referrals, referralConfig }: { state: boolean[]; cycle: Cycle | null; activeLevel: Level | null; referrals: any[]; referralConfig: any }) {
  const daily = cycle ? dailyIncome(cycle.amountCents, cycle.rateBps) : dailyIncome(10000, activeLevel?.rateBps || 100);
  const rows = [
    { title: "Daily Check-In", desc: state[0] ? "Today's reward has been claimed." : "Claim your daily reward.", done: state[0], value: money(daily) },
    { title: "Keep an Active Trade", desc: state[1] ? "Maintain at least one active plan." : "Activate a plan to unlock.", done: state[1], value: state[1] ? "+20 pts" : "Locked" },
    { title: "Refer a Friend", desc: referrals.length ? referrals.length + " referral" + (referrals.length === 1 ? "" : "s") + " in your network." : "Invite a friend to earn a bonus.", done: state[2], value: referralConfig.rewardType === "percentage" ? "+" + referralConfig.rewardValue + "%" : "+$" + Number(referralConfig.rewardValue || 0).toFixed(0) }
  ];
  return <section className="mission-card mt-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><img src="/ally-invest/icon-target.svg" alt="" className="size-6" /><h3 className="text-[17px] font-black">Today's Missions</h3></div><span className="rounded-full bg-[#087F7A]/10 px-2.5 py-1 text-[8px] font-black text-[#087F7A]">{state.filter(Boolean).length}/3 Complete</span></div><div className="mt-3 space-y-1.5">{rows.map((row) => <div key={row.title} className="flex items-center justify-between gap-2 rounded-xl bg-white/65 p-2.5"><div className="flex min-w-0 items-center gap-2.5"><span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", row.done ? "bg-[#087F7A] text-white" : "border border-[#087F7A]/30 text-[#087F7A]")}>{row.done ? <Check className="size-3.5" /> : <span className="size-2 rounded-sm border border-current" />}</span><div className="min-w-0"><p className="truncate text-[11px] font-bold text-[#073B3A]">{row.title}</p><p className="truncate text-[9px] text-[#073B3A]/50">{row.desc}</p></div></div><span className="shrink-0 text-[10px] font-black text-[#087F7A]">{row.value}</span></div>)}</div></section>;
}

function Leaderboard({ entries }: { entries: Array<{ name: string; value: number; mine: boolean }> }) {
  return <section className="leader-card mt-4"><img src="/ally-invest/glow-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full object-cover opacity-30" /><div className="relative z-10 flex items-center justify-between"><div><h3 className="flex items-center gap-2 text-[18px] font-black"><img src="/ally-invest/trophy-premium.svg" alt="" className="size-8" />Leaderboard</h3><p className="ml-10 text-[10px] text-white/45">Top traders in your network</p></div><Users className="size-4 text-[#62D6C9]" /></div><div className="relative z-10 mt-4 grid grid-cols-3 gap-2">{entries.map((person, i) => <div key={person.name + i} className={cn("flex flex-col items-center rounded-2xl px-2 py-2.5 text-center", person.mine && "bg-[#62D6C9]/10 ring-1 ring-[#62D6C9]/25")}><span className={cn("flex size-12 items-center justify-center rounded-full border-2 text-[10px] font-black", i === 0 ? "border-[#ffd84d] bg-[#ffd84d]/15 text-[#ffd84d]" : "border-[#62D6C9]/30 bg-[#087F7A]")}>{initials(person.name)}</span><p className="mt-1.5 max-w-full truncate text-[9px] font-bold">{person.name}</p><p className="font-mono text-[11px] font-black text-[#62D6C9]">{money(person.value)}</p><span className="text-[8px] text-white/25">#{i + 1}</span></div>)}</div></section>;
}

function JourneyFlow() {
  const steps = [
    { label: "Deposit", icon: "/ally-invest/icon-deposit.svg", to: "/deposit" },
    { label: "Activate Plan", icon: "/ally-invest/icon-layers.svg", to: "/auto-trade" },
    { label: "Earn Daily", icon: "/ally-invest/icon-income.svg", to: "/income" },
    { label: "Withdraw Anytime", icon: "/ally-invest/icon-withdraw.svg", to: "/withdrawal" }
  ];
  return <section className="journey-card mt-4"><h3 className="text-[17px] font-black">Your Journey</h3><div className="mt-4 flex items-start">{steps.map((step, i) => <div key={step.label} className="flex min-w-0 flex-1 items-start"><Link to={step.to as any} className="flex min-w-0 flex-1 flex-col items-center text-center"><span className="flex size-10 items-center justify-center rounded-full bg-[#62D6C9] shadow-[0_0_22px_rgba(98,214,201,.25)]"><img src={step.icon} alt="" className="size-6" /></span><span className="mt-1.5 text-[8px] font-bold text-white/70">{step.label}</span></Link>{i < steps.length - 1 && <span className="mt-5 w-3 shrink-0 text-center text-[#62D6C9]">→</span>}</div>)}</div></section>;
}

function Metric({ value, label }: { value: string; label: string }) { return <div className="p-2 text-center"><p className="font-mono text-[11px] font-black">{value}</p><p className="mt-0.5 text-[8px] text-white/40">{label}</p></div>; }
function PlanMetric({ value, label }: { value: string; label: string }) { return <div className="min-w-0 px-1"><p className="truncate font-mono text-[12px] font-black">{value}</p><p className="mt-0.5 text-[8px] text-white/45">{label}</p></div>; }
function initials(name: string) { const parts = name.trim().split(/\s+/).filter(Boolean); return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || "TR").toUpperCase(); }
function firstName(name: string) { return name.trim().split(/\s+/)[0] || ""; }
function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }

const styles = [
".home-design{font-family:Inter,ui-sans-serif,system-ui,sans-serif}",
".home-design .glass-panel,.home-design .plan-card,.home-design .leader-card,.home-design .journey-card,.home-design .balance-card,.home-design .starter-card{position:relative;overflow:hidden;border-radius:24px;border:1px solid rgba(98,214,201,.34);background:linear-gradient(145deg,rgba(9,75,71,.96),rgba(3,39,38,.94));box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 18px 50px rgba(0,0,0,.25)}",
".home-design .glass-panel{padding:18px}",
".home-design .hero-panel{border-color:rgba(98,214,201,.48);background-image:linear-gradient(135deg,rgba(8,74,70,.96),rgba(2,31,31,.94)),url('/ally-invest/hero-dark-gradient.svg');background-size:cover}",
".home-design .small-stat{display:flex;align-items:center;gap:9px;border:1px solid rgba(98,214,201,.2);border-radius:18px;padding:7px 9px;background:linear-gradient(145deg,rgba(7,70,66,.96),rgba(2,35,34,.9));box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 8px 24px rgba(0,0,0,.15)}",
".home-design .balance-card{padding:14px;background-image:linear-gradient(145deg,rgba(8,70,66,.98),rgba(2,39,38,.95)),url('/ally-invest/glow-wave.svg');background-size:cover}",
".home-design .quick-action{min-height:70px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:18px;border:1px solid rgba(98,214,201,.28);background:linear-gradient(145deg,rgba(7,77,73,.98),rgba(3,40,39,.95));font-size:11px;font-weight:900;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 28px rgba(0,0,0,.18);transition:.2s}",
".home-design .quick-action:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(0,0,0,.24),0 0 22px rgba(98,214,201,.1)}",
".home-design .quick-action-primary{background:linear-gradient(145deg,#13a99d,#62d6c9);color:#073b3a}",
".home-design .plan-card{padding:13px;border-radius:20px;background-image:linear-gradient(145deg,rgba(8,74,70,.97),rgba(2,38,37,.96)),url('/ally-invest/glow-wave.svg');background-size:cover}",
".home-design .plan-card-active{border-color:rgba(98,214,201,.82);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 30px rgba(98,214,201,.14),0 18px 45px rgba(0,0,0,.25)}",
".home-design .popular-badge{position:absolute;right:12px;top:12px;z-index:20;border-radius:999px;padding:4px 8px;background:#dfff58;color:#073b3a;font-size:8px;font-weight:900}",
".home-design .starter-card{min-height:138px;padding:15px;background-image:linear-gradient(135deg,rgba(10,81,77,.98),rgba(3,42,41,.96)),url('/ally-invest/glow-wave.svg');background-size:cover;border-color:rgba(98,214,201,.5)}",
".home-design .mission-card{position:relative;overflow:hidden;border-radius:24px;padding:15px;background:linear-gradient(145deg,#effbf9,#dff5f2);color:#073b3a;border:1px solid rgba(221,245,243,.8);box-shadow:0 18px 50px rgba(0,0,0,.16)}",
".home-design .leader-card{padding:15px;background-image:linear-gradient(145deg,rgba(7,66,63,.98),rgba(2,35,34,.96)),url('/ally-invest/glow-wave.svg');background-size:cover}",
".home-design .journey-card{padding:15px;background:linear-gradient(145deg,rgba(7,72,68,.98),rgba(2,36,35,.96))}",
".home-design .glass-icon{display:flex;width:34px;height:34px;align-items:center;justify-content:center;border:1px solid rgba(98,214,201,.28);border-radius:999px;background:rgba(255,255,255,.06);color:#fff}"
].join("\\n");

if (typeof document !== "undefined" && !document.getElementById("ally-home-styles")) {
  const tag = document.createElement("style");
  tag.id = "ally-home-styles";
  tag.textContent = styles;
  document.head.appendChild(tag);
}
