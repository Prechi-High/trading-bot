import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Bot,
  ChartColumn,
  Check,
  ChevronRight,
  Crown,
  Eye,
  Gift,
  Layers3,
  Sparkles,
  Trophy,
  Users,
  WalletCards,
  Zap,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { Shell } from "@/components/desk/shell";
import { DEFAULT_LEVELS, dailyIncome, money, rangeLabel, rateLabel, type Level } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/home")({
  component: HomePage,
});

const PLAN_ASSETS = [
  "/ally-invest/icon-crown.svg",
  "/ally-invest/icon-bot.svg",
  "/ally-invest/icon-trade.svg",
];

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
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const loadLevels = useDesk((s) => s.loadLevels);
  const hydrateFromServer = useDesk((s) => s.hydrateFromServer);
  const tickAccrual = useDesk((s) => s.tickAccrual);

  useEffect(() => {
    void loadLevels();
  }, [loadLevels]);

  useEffect(() => {
    if (profile.email) void hydrateFromServer(profile.email);
  }, [hydrateFromServer, profile.email]);

  useEffect(() => {
    const id = window.setInterval(tickAccrual, 2000);
    return () => window.clearInterval(id);
  }, [tickAccrual]);

  const activeLevels = useMemo(
    () => levels.filter((level) => level.status !== "Inactive").sort((a, b) => a.id - b.id),
    [levels],
  );

  const totalBalance = withdrawable + trading + accrual;
  const deposited = ledger
    .filter((entry) => entry.kind === "deposit" && entry.status === "completed")
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayIncome = ledger
    .filter((entry) => entry.kind === "income" && entry.status === "completed" && entry.createdAt.slice(0, 10) === todayKey)
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

  const activeLevel = cycle
    ? activeLevels.find((level) => level.id === cycle.level) ?? null
    : null;

  const daysCompleted = cycle && activeLevel
    ? Math.max(0, activeLevel.durationDays - cycle.daysLeft)
    : 0;

  const tradeProgress = cycle && activeLevel
    ? Math.min(100, Math.round((daysCompleted / Math.max(1, activeLevel.durationDays)) * 100))
    : 0;

  const nextLevel = activeLevels.find((level) => level.id > (cycle?.level ?? unlockedThrough)) ?? null;
  const nextTarget = nextLevel?.minCents ?? 0;
  const levelProgress = nextTarget > 0
    ? Math.min(100, Math.round((trading / nextTarget) * 100))
    : 100;

  const missionState = [
    checkedInDate === todayKey,
    cycle?.status === "active",
    referrals.length > 0,
  ];

  const leaderboard = [
    {
      name: profile.name || "You",
      value: totalBalance,
      initials: initials(profile.name || "You"),
      mine: true,
    },
    ...referrals
      .filter((ref) => ref.status === "active")
      .sort((a, b) => (b.activatedLevelCents ?? b.depositCents ?? 0) - (a.activatedLevelCents ?? a.depositCents ?? 0))
      .slice(0, 2)
      .map((ref) => ({
        name: ref.name,
        value: ref.activatedLevelCents ?? ref.depositCents ?? 0,
        initials: initials(ref.name),
        mine: false,
      })),
  ].sort((a, b) => b.value - a.value).slice(0, 3);

  return (
    <Shell>
      <div className="min-h-[calc(100vh-2rem)] overflow-hidden rounded-[2rem] bg-[#021B1A] text-white shadow-[0_30px_100px_rgba(1,31,30,.3)]">
        <header className="relative overflow-hidden border-b border-[#62D6C9]/15 bg-[#063A38] px-4 py-4 sm:px-6 lg:px-8">
          <img src="/ally-invest/hero-dark-gradient.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80" />
          <div className="relative mx-auto flex max-w-[1480px] items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/ally-invest/ally-invest-logo.svg" alt="Ally Invest" className="h-10 w-auto max-w-[180px] object-contain" />
              <span className="hidden h-8 w-px bg-white/15 sm:block" />
              <span className="hidden text-sm text-white/50 lg:block">Trading command center</span>
            </div>
            <nav className="hidden items-center gap-1 rounded-full border border-[#62D6C9]/25 bg-black/10 p-1 md:flex">
              <TopNav to="/auto-trade" label="Trade" icon={Zap} active />
              <TopNav to="/income" label="Earn" icon={ChartColumn} />
              <TopNav to="/tasks" label="Progress" icon={Trophy} />
              <TopNav to="/withdrawal" label="Withdraw" icon={ArrowUp} />
            </nav>
            <div className="flex items-center gap-2">
              <button type="button" className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/5">
                <Bell className="size-4" />
              </button>
              <div className="flex size-10 items-center justify-center rounded-full bg-[#62D6C9] text-xs font-black text-[#063A38]">
                {initials(profile.name || "PO")}
              </div>
            </div>
          </div>
        </header>

        <main className="relative mx-auto max-w-[1480px] p-4 sm:p-6 lg:p-8">
          <div className="pointer-events-none absolute -left-40 top-20 size-[30rem] rounded-full bg-[#087F7A]/20 blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-0 size-96 rounded-full bg-[#62D6C9]/10 blur-3xl" />

          <div className="relative grid gap-5 xl:grid-cols-[1.08fr_1fr_1fr]">
            <JourneyPanel
              profile={profile}
              totalBalance={totalBalance}
              trading={trading}
              deposited={deposited}
              todayIncome={todayIncome}
              levelProgress={levelProgress}
              nextLevel={nextLevel}
              nextTarget={nextTarget}
              activeLevel={activeLevel}
              cycle={cycle}
              daysCompleted={daysCompleted}
              tradeProgress={tradeProgress}
              accrual={accrual}
            />

            <LevelsPanel
              levels={activeLevels}
              cycle={cycle}
              trading={trading}
              unlockedThrough={unlockedThrough}
            />

            <ActivityPanel
              cycle={cycle}
              activeLevel={activeLevel}
              todayIncome={todayIncome}
              accrual={accrual}
              missionState={missionState}
              referrals={referrals}
              leaderboard={leaderboard}
              referralConfig={referralConfig}
            />
          </div>
        </main>
      </div>
    </Shell>
  );
}

function JourneyPanel({
  profile,
  totalBalance,
  trading,
  deposited,
  todayIncome,
  levelProgress,
  nextLevel,
  nextTarget,
  activeLevel,
  cycle,
  daysCompleted,
  tradeProgress,
  accrual,
}: {
  profile: { name: string };
  totalBalance: number;
  trading: number;
  deposited: number;
  todayIncome: number;
  levelProgress: number;
  nextLevel: Level | null;
  nextTarget: number;
  activeLevel: Level | null;
  cycle: ReturnType<typeof useDesk.getState>["cycle"];
  daysCompleted: number;
  tradeProgress: number;
  accrual: number;
}) {
  return (
    <section className="overflow-hidden rounded-[2rem] border border-[#087F7A]/50 bg-[#073B3A] shadow-[0_24px_70px_rgba(0,0,0,.25)]">
      <div className="relative overflow-hidden p-5 sm:p-6">
        <img src="/ally-invest/progress-arrow.svg" alt="" aria-hidden className="pointer-events-none absolute -right-16 top-10 w-64 opacity-75" />
        <div className="relative">
          <p className="text-sm font-medium text-[#9ED8D2]">{greeting()}, {firstName(profile.name) || "Trader"} 👋</p>
          <h1 className="mt-1 text-3xl font-black tracking-[-.045em] sm:text-4xl">Your Trading Journey</h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-white/60">Grow your capital, complete levels, earn daily and withdraw anytime.</p>
        </div>

        <div className="relative mt-6 grid items-center gap-5 sm:grid-cols-[auto_1fr]">
          <div
            className="mx-auto flex size-32 items-center justify-center rounded-full p-[7px] shadow-[0_0_45px_rgba(98,214,201,.2)]"
            style={{ background: "conic-gradient(#62D6C9 " + levelProgress + "%, rgba(255,255,255,.1) 0)" }}
          >
            <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#073B3A] text-center">
              <Crown className="size-5 text-[#62D6C9]" />
              <span className="mt-1 text-xs font-bold text-white/50">{activeLevel ? "Level " + (activeLevel.id + 1) : "Level 1"}</span>
              <span className="text-2xl font-black">{Math.round(levelProgress)}%</span>
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-white/45">Next Level</p>
                <p className="mt-1 font-bold text-[#62D6C9]">
                  {nextLevel ? Math.max(0, 100 - levelProgress) + "% to " + nextLevel.name : "All levels unlocked"}
                </p>
              </div>
              <span className="text-sm font-black">{money(trading)} / {money(nextTarget)}</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-[#087F7A] via-[#62D6C9] to-[#B5FFF6] shadow-[0_0_18px_rgba(98,214,201,.5)]" style={{ width: levelProgress + "%" }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <MiniStat icon={Zap} label="Trade Streak" value={daysCompleted + " day"} />
              <MiniStat icon={Trophy} label="Today's Earn" value={money(todayIncome)} />
            </div>
          </div>
        </div>

        <div className="relative mt-5 overflow-hidden rounded-[1.5rem] border border-[#62D6C9]/20 bg-[#083F3D] p-5">
          <img src="/ally-invest/glow-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full object-cover opacity-50" />
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-[#9ED8D2]"><Eye className="size-4" /> Total Balance</p>
              <p className="mt-1 text-4xl font-black tracking-[-.05em]">{money(totalBalance)}</p>
            </div>
            <Sparkles className="size-5 text-[#62D6C9]" />
          </div>
          <div className="relative z-10 mt-5 grid grid-cols-2 divide-x divide-white/10">
            <BalanceMetric icon={Layers3} label="Trading Balance" value={money(trading)} />
            <BalanceMetric icon={WalletCards} label="Total Deposited" value={money(deposited)} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <ActionCard to="/deposit" icon={ArrowDown} label="Deposit" primary />
          <ActionCard to="/withdrawal" icon={ArrowUp} label="Withdraw" />
          <ActionCard to="/auto-trade" icon={Layers3} label="Trade" />
        </div>

        <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-[#087F7A]/50 bg-[#052F2E] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/ally-invest/icon-bot.svg" alt="" className="size-11 rounded-2xl object-cover" />
              <div>
                <p className="text-sm font-bold">Your Active Trade</p>
                <p className="text-xs text-white/45">{activeLevel?.name ?? "No active plan"}</p>
              </div>
            </div>
            <span className={cn("rounded-full px-3 py-1 text-[10px] font-black uppercase", cycle?.status === "active" ? "bg-[#B9FF58] text-[#063A38]" : "bg-white/10 text-white/50")}>
              {cycle?.status === "active" ? "Live" : "Idle"}
            </span>
          </div>
          {cycle?.status === "active" && activeLevel ? (
            <>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Metric value={money(cycle.amountCents)} label="Capital" />
                <Metric value={rateLabel(cycle.rateBps)} label="Daily Rate" />
                <Metric value={daysCompleted + "/" + activeLevel.durationDays} label="Day" />
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#62D6C9]" style={{ width: tradeProgress + "%" }} />
              </div>
              <div className="mt-2 flex justify-between text-xs text-white/45">
                <span>Accrued today</span>
                <strong className="text-white">{money(accrual)}</strong>
              </div>
            </>
          ) : (
            <Link to="/auto-trade" className="mt-4 flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm text-white/65">
              Choose a plan to start your first trade <ChevronRight className="size-4 text-[#62D6C9]" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function LevelsPanel({
  levels,
  cycle,
  trading,
  unlockedThrough,
}: {
  levels: Level[];
  cycle: ReturnType<typeof useDesk.getState>["cycle"];
  trading: number;
  unlockedThrough: number;
}) {
  const starter = levels[0];

  return (
    <section className="overflow-hidden rounded-[2rem] border border-[#087F7A]/50 bg-[#073B3A] p-5 shadow-[0_24px_70px_rgba(0,0,0,.25)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-[-.035em]">Trading Levels</h2>
          <p className="mt-1 text-sm text-white/55">Choose a plan and grow your earnings.</p>
        </div>
        <Link to="/auto-trade" className="shrink-0 text-xs font-black text-[#62D6C9]">View All →</Link>
      </div>

      <div className="mt-5 space-y-3">
        {levels.slice(0, 3).map((level, index) => (
          <PlanCard
            key={level.id}
            level={level}
            index={index}
            cycle={cycle}
            trading={trading}
            unlockedThrough={unlockedThrough}
          />
        ))}
      </div>

      <div className="mt-4 flex justify-center gap-1.5">
        {levels.slice(0, 3).map((level, index) => (
          <span key={level.id} className={cn("h-1.5 rounded-full", cycle?.level === level.id ? "w-6 bg-[#62D6C9]" : index === 0 ? "w-2 bg-white/30" : "w-2 bg-white/10")} />
        ))}
      </div>

      <div className="relative mt-5 overflow-hidden rounded-[1.5rem] border border-[#62D6C9]/25 bg-gradient-to-br from-[#087F7A] to-[#052F2E] p-5">
        <img src="/ally-invest/glow-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="relative z-10 flex items-center gap-4">
          <img src="/ally-invest/icon-trophy.svg" alt="" className="size-16 rounded-3xl object-cover" />
          <div className="min-w-0">
            <p className="text-lg font-black">Starter Bonus</p>
            <p className="mt-1 text-xs leading-5 text-white/65">
              {starter?.bonusGiftCents
                ? "Activate your first trade with a " + money(starter.bonusGiftCents) + " bonus."
                : "Your starter reward is configured by the trading plan."}
            </p>
            <Link to="/auto-trade" className="mt-3 inline-flex items-center rounded-full bg-[#62D6C9] px-4 py-2 text-xs font-black text-[#063A38]">
              {starter?.bonusGiftCents ? "Claim & Trade Now →" : "View Starter Plan →"}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <FeaturePill icon={Bot} label="AI Trade" />
        <FeaturePill icon={Sparkles} label="Daily Earn" />
        <FeaturePill icon={Gift} label="Rewards" />
      </div>
    </section>
  );
}

function ActivityPanel({
  cycle,
  activeLevel,
  todayIncome,
  accrual,
  missionState,
  referrals,
  leaderboard,
  referralConfig,
}: {
  cycle: ReturnType<typeof useDesk.getState>["cycle"];
  activeLevel: Level | null;
  todayIncome: number;
  accrual: number;
  missionState: boolean[];
  referrals: Array<{ name: string; status: string; activatedLevelCents?: number; depositCents?: number }>;
  leaderboard: Array<{ name: string; value: number; initials: string; mine: boolean }>;
  referralConfig: { rewardType: "fixed" | "percentage"; rewardValue: number };
}) {
  const daysCompleted = cycle && activeLevel ? activeLevel.durationDays - cycle.daysLeft : 0;
  const missions = [
    {
      title: "Daily Check-In",
      description: missionState[0] ? "Today's reward has been claimed." : "Check in to claim today's reward.",
      done: missionState[0],
      value: money(Math.max(0, dailyIncome(Math.max(cycle?.amountCents ?? 10000, 10000), activeLevel?.rateBps ?? 100))),
    },
    {
      title: "Keep an Active Trade",
      description: missionState[1] ? "Your trading plan is currently running." : "Activate a plan to unlock this mission.",
      done: missionState[1],
      value: missionState[1] ? "+" + daysCompleted + " pts" : "Locked",
    },
    {
      title: "Refer a Friend",
      description: referrals.length ? referrals.length + " referral" + (referrals.length === 1 ? "" : "s") + " in your network." : "Invite someone and grow your network.",
      done: missionState[2],
      value: referralConfig.rewardType === "percentage"
        ? "+" + referralConfig.rewardValue + "%"
        : "+" + money(Math.max(0, Math.round(referralConfig.rewardValue * 100))),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-[2rem] border border-[#087F7A]/50 bg-[#073B3A] shadow-[0_24px_70px_rgba(0,0,0,.25)]">
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-[-.035em]">Performance Summary</h2>
              <p className="mt-1 text-sm text-white/55">Track your live earnings and plan progress.</p>
            </div>
            <span className="rounded-full bg-[#B9FF58]/15 px-3 py-1 text-[10px] font-black text-[#B9FF58]">
              {cycle?.status === "active" ? "Active Trade" : "Ready"}
            </span>
          </div>

          <div className="mt-5 flex h-24 items-end gap-1.5">
            {Array.from({ length: 8 }, (_, index) => {
              const base = Math.max(10, Math.min(100, Math.round(((todayIncome + accrual + 1) / Math.max(1, (index + 2) * 2)))));
              const height = Math.min(100, 16 + base + index * 7);
              return <div key={index} className="flex-1 rounded-t-lg bg-gradient-to-t from-[#087F7A] to-[#62D6C9]" style={{ height: height + "%" }} />;
            })}
          </div>

          <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[.03]">
            <Metric value={money(todayIncome + accrual)} label="Total Earnings" />
            <Metric value={cycle ? rateLabel(cycle.rateBps) : "—"} label="Return Rate" />
            <Metric value={cycle && activeLevel ? "Day " + daysCompleted + "/" + activeLevel.durationDays : "—"} label="Trade Duration" />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[2rem] border border-[#C8F4EF]/70 bg-[#EFFAF8] p-5 text-[#073B3A] shadow-[0_20px_60px_rgba(7,59,58,.16)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-[#087F7A]" />
            <h3 className="text-lg font-black">Today's Missions</h3>
          </div>
          <span className="rounded-full bg-[#087F7A]/10 px-3 py-1 text-[10px] font-black text-[#087F7A]">
            {missionState.filter(Boolean).length}/{missionState.length} Complete
          </span>
        </div>

        <div className="mt-4 space-y-2">
          {missions.map((mission) => (
            <div key={mission.title} className="flex items-center justify-between gap-3 rounded-2xl bg-white/75 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", mission.done ? "bg-[#087F7A] text-white" : "border border-[#087F7A]/30 text-[#087F7A]")}>
                  {mission.done ? <Check className="size-4" /> : <span className="size-2 rounded-full border border-current" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{mission.title}</p>
                  <p className="truncate text-[11px] text-[#073B3A]/55">{mission.description}</p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-black text-[#087F7A]">{mission.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border border-[#087F7A]/50 bg-[#073B3A] p-5 shadow-[0_24px_70px_rgba(0,0,0,.25)]">
        <img src="/ally-invest/glow-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-black"><Trophy className="size-5 text-[#B9FF58]" /> Leaderboard</h3>
            <p className="mt-1 text-xs text-white/45">Live ranking from your account network.</p>
          </div>
          <Users className="size-5 text-[#62D6C9]" />
        </div>

        <div className="relative z-10 mt-5 grid grid-cols-3 gap-2">
          {leaderboard.map((person, index) => (
            <div key={person.name + index} className={cn("flex flex-col items-center rounded-2xl p-3 text-center", person.mine ? "border border-[#62D6C9]/35 bg-[#62D6C9]/10" : "bg-white/[.04]")}>
              <div className={cn("flex size-12 items-center justify-center rounded-full border-2 text-xs font-black", index === 0 ? "border-[#B9FF58] bg-[#B9FF58]/15 text-[#B9FF58]" : "border-[#62D6C9]/40 bg-[#087F7A]")}>
                {person.initials}
              </div>
              <p className="mt-2 max-w-full truncate text-[11px] font-bold">{person.name}</p>
              <p className="mt-0.5 font-mono text-xs font-black text-[#62D6C9]">{money(person.value)}</p>
              <span className="mt-1 text-[9px] text-white/30">#{index + 1}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-[2rem] border border-[#087F7A]/50 bg-[#073B3A] p-5">
        <h3 className="text-lg font-black">Your Journey</h3>
        <div className="mt-5 flex items-start">
          {[
            { icon: ArrowDown, label: "Deposit", to: "/deposit" },
            { icon: Layers3, label: "Activate", to: "/auto-trade" },
            { icon: ChartColumn, label: "Earn", to: "/income" },
            { icon: ArrowUp, label: "Withdraw", to: "/withdrawal" },
          ].map((step, index, all) => (
            <div key={step.label} className="flex min-w-0 flex-1 items-start">
              <Link to={step.to as any} className="flex min-w-0 flex-1 flex-col items-center text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-[#62D6C9] text-[#073B3A] shadow-[0_0_24px_rgba(98,214,201,.2)]">
                  <step.icon className="size-5" />
                </span>
                <span className="mt-2 text-[10px] font-bold text-white/75">{step.label}</span>
              </Link>
              {index < all.length - 1 && <span className="mt-5 h-px w-3 shrink-0 bg-[#62D6C9]/35" />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PlanCard({
  level,
  index,
  cycle,
  trading,
  unlockedThrough,
}: {
  level: Level;
  index: number;
  cycle: ReturnType<typeof useDesk.getState>["cycle"];
  trading: number;
  unlockedThrough: number;
}) {
  const active = cycle?.status === "active" && cycle.level === level.id;
  const eligible = level.id === 0 || level.id <= unlockedThrough || trading >= level.minCents;

  return (
    <article className={cn("relative overflow-hidden rounded-[1.5rem] border p-4", active ? "border-[#62D6C9]/70 bg-[#0A4A46] shadow-[0_0_30px_rgba(98,214,201,.12)]" : "border-white/10 bg-white/[.045]")}>
      {index === 0 && <span className="absolute right-3 top-3 rounded-full bg-[#B9FF58] px-2.5 py-1 text-[9px] font-black uppercase text-[#073B3A]">Popular</span>}
      <div className="flex items-center gap-3">
        <img src={PLAN_ASSETS[index % PLAN_ASSETS.length]} alt="" className="size-11 rounded-2xl object-cover" />
        <div className="min-w-0">
          <p className="text-lg font-black">Level {level.id + 1}</p>
          <p className="truncate text-xs text-white/55">{level.tier ?? level.name}</p>
        </div>
        {active && <span className="ml-auto rounded-full bg-[#B9FF58] px-2 py-1 text-[9px] font-black text-[#073B3A]">LIVE</span>}
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 rounded-2xl bg-[#052F2E] py-3 text-center">
        <div><p className="font-mono text-sm font-black text-[#62D6C9]">{rateLabel(level.rateBps)}</p><p className="text-[9px] text-white/45">Daily Rate</p></div>
        <div><p className="font-mono text-sm font-black">{level.durationDays} Days</p><p className="text-[9px] text-white/45">Duration</p></div>
        <div><p className="font-mono text-sm font-black">{rangeLabel(level).split(" (")[0]}</p><p className="text-[9px] text-white/45">Deposit Range</p></div>
      </div>

      <Link to="/activate" search={{ level: level.id }} className={cn("mt-3 flex h-11 items-center justify-center rounded-full text-xs font-black", eligible ? "bg-gradient-to-r from-[#62D6C9] to-[#B5FFF6] text-[#063A38]" : "pointer-events-none bg-white/10 text-white/35")}>
        {active ? "Active Plan" : eligible ? "Activate Plan →" : "Unlock with higher deposit"}
      </Link>
    </article>
  );
}

function TopNav({ to, label, icon: Icon, active = false }: { to: any; label: string; icon: any; active?: boolean }) {
  return <Link to={to} className={cn("flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold", active ? "bg-[#62D6C9] text-[#073B3A]" : "text-white/70 hover:bg-white/5 hover:text-white")}><Icon className="size-3.5" />{label}</Link>;
}

function MiniStat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[.05] p-3"><div className="flex items-center gap-1.5 text-[10px] text-white/45"><Icon className="size-3.5 text-[#62D6C9]" />{label}</div><p className="mt-1 text-sm font-black">{value}</p></div>;
}

function BalanceMetric({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return <div className="flex items-center gap-3 px-1 first:pr-4 last:pl-4"><Icon className="size-5 shrink-0 text-[#62D6C9]" /><div className="min-w-0"><p className="truncate text-[10px] text-white/45">{label}</p><p className="text-sm font-black">{value}</p></div></div>;
}

function ActionCard({ to, icon: Icon, label, primary = false }: { to: any; icon: any; label: string; primary?: boolean }) {
  return <Link to={to} className={cn("group flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 transition-transform hover:-translate-y-0.5", primary ? "border-[#62D6C9]/60 bg-[#62D6C9] text-[#073B3A]" : "border-white/10 bg-white/[.05] text-white")}><Icon className={cn("size-5", primary ? "text-[#073B3A]" : "text-[#62D6C9]")} /><span className="text-xs font-black">{label}</span></Link>;
}

function Metric({ value, label }: { value: string; label: string }) {
  return <div className="p-3 text-center"><p className="font-mono text-sm font-black tabular-nums">{value}</p><p className="mt-0.5 text-[9px] text-white/45">{label}</p></div>;
}

function FeaturePill({ icon: Icon, label }: { icon: any; label: string }) {
  return <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[.04] px-3 py-3 text-xs font-bold text-white/65"><Icon className="size-4 text-[#62D6C9]" />{label}</div>;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || "TR").toUpperCase();
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "";
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
