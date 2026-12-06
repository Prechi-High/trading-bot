import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bot,
  CalendarCheck,
  ChartColumn,
  Check,
  ChevronRight,
  Crown,
  Gem,
  Gift,
  Layers,
  Lock,
  Plus,
  Star,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AiSignalEqualizer, InteractiveAreaChart, type ChartDatum } from "@/components/desk/ai-visuals";
import { Shell } from "@/components/desk/shell";
import {
  DEFAULT_LEVELS,
  DEFAULT_REFERRAL_MILESTONES,
  dailyIncome,
  formatReferralRewardLabel,
  greeting,
  levelById,
  money,
  rangeLabel,
  rateLabel,
  signedMoney,
  utcCountdown,
  type LedgerEntry,
  type Level,
} from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { getEarningScheduleStatusFn, loadLeaderboardFn } from "@/lib/tradebot/storage";
import { cn } from "@/lib/utils";

type LeaderboardRow = { name: string; earningsCents: number; rank: number };

export const Route = createFileRoute("/home")({
  component: HomePage,
});

function HomePage() {
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const cycle = useDesk((s) => s.cycle);
  const levels = useDesk((s) => (s.levels?.length ? s.levels : DEFAULT_LEVELS));
  const loadLevels = useDesk((s) => s.loadLevels);
  const unlocked = useDesk((s) => s.unlockedThrough);
  const ledger = useDesk((s) => s.ledger);
  const referrals = useDesk((s) => s.referrals);
  const referralConfig = useDesk((s) => s.referralConfig);
  const claimedMilestoneIds = useDesk((s) => s.claimedMilestoneIds);
  const checkedInDate = useDesk((s) => s.checkedInDate);
  const bonusTradeClaimed = useDesk((s) => s.bonusTradeClaimed);
  const pendingBonusTask = useDesk((s) => s.pendingBonusTask);
  const claimScheduledEarning = useDesk((s) => s.claimScheduledEarning);
  const checkIn = useDesk((s) => s.checkIn);
  const claimBonusTrade = useDesk((s) => s.claimBonusTrade);
  const activate = useDesk((s) => s.activate);
  const [bonusOffer, setBonusOffer] = useState<{ amountCents: number } | null>(null);
  const [collectingEarning, setCollectingEarning] = useState(false);
  const [justCollected, setJustCollected] = useState(false);
  const [scheduleStatus, setScheduleStatus] = useState<{
    secondsUntil: number;
    label: string;
    payoutTimeWAT: string;
    usingGlobal: boolean;
    ready: boolean;
    releasedAmountCents: number;
  } | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  // Prevent an older background schedule request from overwriting the fresh
  // post-claim server state. This matters when a poll was already in flight
  // while the user clicked Collect Earning.
  const scheduleRequestVersion = useRef(0);

  const first = profile.name.split(" ")[0] || "Trader";
  const active = cycle?.status === "active";
  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = checkedInDate === todayKey;
  const level0 = levels.find((l) => l.id === 0) ?? levels[0];
  const level0GiftCents = level0?.bonusGiftCents ?? 1000;
  // Home uses the exact same live level collection as Auto Trade.
  // The cards are rendered directly from the levels loaded from the database;
  // there is no separate hardcoded list for the home page.
  const availableLevels = useMemo(
    () => levels.filter((level) => level.status !== "Inactive").sort((a, b) => a.id - b.id),
    [levels],
  );
  const totalBalanceCents = withdrawable + trading;

  useEffect(() => {
    void loadLevels();
  }, [loadLevels]);

  useEffect(() => {
    if (!active) {
      setScheduleStatus(null);
      setCountdownSeconds(null);
      return;
    }
    let mounted = true;
    let requestInFlight = false;

    const loadSchedule = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      const requestVersion = scheduleRequestVersion.current;
      try {
        const result = await getEarningScheduleStatusFn({ data: { ownerKey: profile.email } });
        if (!mounted || requestVersion !== scheduleRequestVersion.current) return;

        if (result.ok && result.active) {
          setScheduleStatus({
            secondsUntil: result.secondsUntil,
            label: result.label,
            payoutTimeWAT: result.payoutTimeWAT,
            usingGlobal: result.usingGlobal,
            ready: result.ready,
            releasedAmountCents: result.releasedAmountCents,
          });
          // The server is authoritative for the schedule. The browser only
          // animates the displayed countdown between background syncs.
          setCountdownSeconds(result.ready ? 0 : Math.max(0, result.secondsUntil));
        } else {
          setScheduleStatus(null);
          setCountdownSeconds(null);
        }
      } finally {
        requestInFlight = false;
      }
    };

    void loadSchedule();

    // Re-read Supabase frequently so an admin schedule change propagates
    // without a page refresh.
    const syncId = window.setInterval(() => {
      void loadSchedule();
    }, 2000);

    // Tick the visible countdown every second independently of the network.
    const countdownId = window.setInterval(() => {
      setCountdownSeconds((value) => {
        if (value === null || value <= 0) return value;
        return value - 1;
      });
    }, 1000);

    const nextLevel = useMemo(
    () => availableLevels.find((level) => level.id > (activeLevelMeta?.id ?? unlocked)) ?? null,
    [availableLevels, activeLevelMeta?.id, unlocked],
  );
  const currentProgressPct = active && cycle
    ? Math.min(100, Math.max(0, Math.round(((cycleDurationDays - cycle.daysLeft) / Math.max(1, cycleDurationDays)) * 100)))
    : nextLevel
      ? Math.min(100, Math.max(0, Math.round((trading / Math.max(1, nextLevel.minCents)) * 100)))
      : availableLevels.length
        ? 100
        : 0;
  const progressLabel = activeLevelMeta?.name?.replace(/^Level\\s*\\d+\\s*[·-]?\\s*/i, "") || "Starter Plan";
  const planCards = availableLevels.slice(0, 3);
  const missionItems = [
    {
      id: "checkin",
      title: "Daily Check-In",
      text: checkedInToday ? "Today's reward has been claimed." : "Claim your daily check-in reward.",
      complete: checkedInToday,
      reward: checkedInToday ? "Done" : "Ready",
    },
    {
      id: "trade",
      title: "Keep an Active Trade",
      text: active ? "Your automated plan is currently running." : "Activate a trading plan to start earning.",
      complete: active,
      reward: active ? "Active" : "Start",
    },
    {
      id: "referral",
      title: "Refer a Friend",
      text: activeReferralsCount > 0 ? `${activeReferralsCount} active referral${activeReferralsCount === 1 ? "" : "s"}` : "Invite a friend and earn referral rewards.",
      complete: activeReferralsCount > 0,
      reward: activeReferralsCount > 0 ? `${activeReferralsCount} active` : "Invite",
    },
  ];
  const missionCompleteCount = missionItems.filter((item) => item.complete).length;
  const nextLevelPct = nextLevel
    ? Math.min(100, Math.max(0, Math.round((trading / Math.max(1, nextLevel.minCents)) * 100)))
    : 100;

  return (
    <Shell>
      <div className="mx-auto w-full max-w-6xl">
        {pendingBonusTask ? (
          <div className="mb-3 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-900">
            Earnings are paused while your withdrawal bonus task is pending.
          </div>
        ) : null}

        <section className="overflow-hidden rounded-[2rem] bg-[#073B3A] text-white shadow-[0_24px_70px_rgba(7,59,58,0.24)]">
          <div className="relative p-5 sm:p-7">
            <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#62D6C9]/20 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-72 rounded-full bg-[#087F7A]/30 blur-3xl" />
            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#9ED8D2] sm:text-sm" suppressHydrationWarning>
                    {greeting()}, {first} 👋
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-4xl">Your Trading Journey</h1>
                  <p className="mt-2 max-w-lg text-xs leading-relaxed text-white/70 sm:text-sm">
                    {active && activeLevelMeta
                      ? `Grow your capital, complete ${activeLevelMeta.name}, earn daily and withdraw anytime.`
                      : "Grow your capital, activate a trading level, earn daily and withdraw anytime."}
                  </p>
                </div>
                <span className="hidden shrink-0 rounded-full border border-[#087F7A] bg-[#087F7A]/20 px-3 py-1.5 text-[11px] font-semibold text-[#DDF5F3] sm:inline-flex">
                  {active ? "Active Trade" : "Ready to Trade"}
                </span>
              </div>

              <div className="mt-5 grid items-center gap-5 sm:grid-cols-[150px_1fr]">
                <div className="mx-auto flex size-36 items-center justify-center rounded-full p-[8px]" style={{ background: `conic-gradient(#62D6C9 ${currentProgressPct}%, rgba(255,255,255,.12) 0)` }}>
                  <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#073B3A] text-center">
                    <Crown className="mb-1 size-4 text-[#62D6C9]" />
                    <span className="text-sm font-bold">{progressLabel}</span>
                    <span className="mt-0.5 text-2xl font-bold">{currentProgressPct}%</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-white/55">Next Level</p>
                      <p className="mt-1 text-lg font-bold">
                        {nextLevel ? `${nextLevelPct}% to ${nextLevel.name}` : "Top level reached"}
                      </p>
                    </div>
                    <p className="font-mono text-xs text-white/70">{money(trading)} / {nextLevel ? money(nextLevel.minCents) : money(trading)}</p>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-[#62D6C9] transition-all duration-500" style={{ width: `${nextLevel ? nextLevelPct : 100}%` }} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                      <div className="flex items-center gap-2 text-xs text-white/65"><span className="text-lg">🔥</span> Daily Check-In</div>
                      <p className="mt-1 text-sm font-semibold">{checkedInToday ? "Completed today" : "Ready to claim"}</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                      <div className="flex items-center gap-2 text-xs text-white/65"><Gift className="size-4 text-[#62D6C9]" /> Today's Earn</div>
                      <p className="mt-1 font-mono text-sm font-semibold">{money(income24h)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-[#087F7A] bg-[#083F3D]/90 p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#9ED8D2]">Total Balance</p>
                    <p className="mt-1 font-mono text-4xl font-bold tracking-tight">{money(totalBalanceCents)}</p>
                  </div>
                  <span className="hidden text-xs text-white/50 sm:block">Withdrawable + trading</span>
                </div>
                <div className="mt-3 grid grid-cols-2 divide-x divide-white/10 rounded-2xl bg-white/[0.05]">
                  <div className="p-3">
                    <p className="text-[11px] text-white/55">Trading Balance</p>
                    <p className="mt-1 font-mono text-lg font-semibold">{money(trading)}</p>
                  </div>
                  <div className="p-3 pl-4">
                    <p className="text-[11px] text-white/55">Total Deposited</p>
                    <p className="mt-1 font-mono text-lg font-semibold">{money(totalDepositedCents)}</p>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <Link to="/deposit" className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-[#62D6C9] px-2 text-xs font-bold text-[#073B3A] transition-transform hover:-translate-y-0.5">
                  <ArrowDownToLine className="size-5" /> Deposit
                </Link>
                <Link to="/withdrawal" className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15">
                  <ArrowUpFromLine className="size-5 text-[#62D6C9]" /> Withdraw
                </Link>
                <Link to="/auto-trade" className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15">
                  <Layers className="size-5 text-[#62D6C9]" /> Trade
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-4 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[1.75rem] border border-[#087F7A]/20 bg-[#073B3A] p-4 text-white shadow-[0_18px_50px_rgba(7,59,58,0.16)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#62D6C9]">Live Trade</p>
                <h2 className="mt-1 text-xl font-bold">{active && activeLevelMeta ? activeLevelMeta.name : "No Active Trade"}</h2>
              </div>
              {active ? <span className="rounded-full bg-lime-300 px-2.5 py-1 text-[10px] font-black uppercase text-[#073B3A]">Live</span> : null}
            </div>
            {active && activeLevelMeta && cycle ? (
              <>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Metric label="Trade" value={money(cycle.amountCents)} />
                  <Metric label="Daily" value={`+${money(cycleExpectedDaily)}`} />
                  <Metric label="Day" value={`${Math.max(0, cycleDurationDays - cycle.daysLeft)}/${cycleDurationDays}`} />
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-white/65">
                    <span>Trade Progress</span>
                    <span>{Math.round(((cycleDurationDays - cycle.daysLeft) / Math.max(1, cycleDurationDays)) * 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-[#62D6C9]" style={{ width: `${Math.min(100, Math.max(0, ((cycleDurationDays - cycle.daysLeft) / Math.max(1, cycleDurationDays)) * 100))}%` }} />
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white/[0.06] p-3">
                  <div>
                    <p className="text-[11px] text-white/55">Earnings</p>
                    <p className="font-mono text-lg font-bold">{money(incomeTotal)}</p>
                  </div>
                  <button type="button" onClick={handleCollectDaily} disabled={!scheduleStatus?.ready || collectingEarning} className="rounded-xl bg-[#62D6C9] px-3 py-2 text-xs font-bold text-[#073B3A] disabled:cursor-not-allowed disabled:opacity-50">
                    {collectingEarning ? "Collecting…" : scheduleStatus?.ready ? "Collect" : countdownSeconds != null ? formatCountdown(countdownSeconds) : "Waiting"}
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-2xl bg-white/[0.06] p-4">
                <p className="text-sm text-white/70">Activate a trading level to start your automated earning cycle.</p>
                <Link to="/auto-trade" className="mt-3 inline-flex rounded-xl bg-[#62D6C9] px-4 py-2.5 text-xs font-bold text-[#073B3A]">Choose a Plan →</Link>
              </div>
            )}
          </section>

          <section className="rounded-[1.75rem] border border-line bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Performance</p>
                <h2 className="mt-1 text-xl font-bold">Performance Summary</h2>
              </div>
              {active ? <span className="rounded-full bg-brand-mist px-2 py-1 text-[10px] font-bold text-brand">Active Trade</span> : null}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Metric light label="Total Earnings" value={money(incomeTotal)} />
              <Metric light label="Return Rate" value={active ? rateLabel(cycle?.rateBps ?? 0) : "—"} />
              <Metric light label="Duration" value={active ? `Day ${Math.max(0, cycleDurationDays - (cycle?.daysLeft ?? cycleDurationDays))}/${cycleDurationDays}` : "—"} />
            </div>
            <div className="mt-4 flex h-20 items-end gap-1 rounded-2xl bg-brand-mist/60 p-3">
              {chartData.map((point, index) => {
                const max = Math.max(...chartData.map((p) => p.valueCents), 1);
                const height = Math.max(8, Math.round((point.valueCents / max) * 100));
                return <div key={index} title={`${point.sublabel}: ${money(point.valueCents)}`} className="flex-1 rounded-t-md bg-brand/70" style={{ height: `${height}%` }} />;
              })}
            </div>
          </section>
        </div>

        <section className="mt-4 rounded-[1.75rem] border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Trading Levels</p>
              <h2 className="mt-1 text-xl font-bold">Choose a plan and grow your earnings.</h2>
            </div>
            <Link to="/auto-trade" className="shrink-0 text-xs font-bold text-brand hover:underline">View All →</Link>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {planCards.map((level, index) => {
              const state = active && cycle?.level === level.id ? "active" : level.id === 0 || level.id <= unlocked || trading >= level.minCents ? "available" : "locked";
              const PlanIcon = [Crown, ChartColumn, Zap][index] ?? Layers;
              return (
                <article key={level.id} className={cn("rounded-3xl border p-4 transition-transform hover:-translate-y-0.5", state === "active" ? "border-brand bg-brand-mist" : "border-line bg-surface")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-mist text-brand"><PlanIcon className="size-5" /></span>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold">{level.name}</h3>
                        <p className="text-xs text-slate">{level.tier || "Trading Plan"}</p>
                      </div>
                    </div>
                    {index === 0 ? <span className="rounded-full bg-lime-200 px-2 py-1 text-[9px] font-black uppercase text-[#386b16]">Popular</span> : null}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div><p className="font-mono text-lg font-bold">{rateLabel(level.rateBps)}</p><p className="text-[10px] text-slate">Daily Rate</p></div>
                    <div><p className="font-mono text-lg font-bold">{level.durationDays}</p><p className="text-[10px] text-slate">Days</p></div>
                    <div><p className="font-mono text-sm font-bold">{rangeLabel(level)}</p><p className="text-[10px] text-slate">Deposit Range</p></div>
                  </div>
                  {state === "active" ? (
                    <button type="button" disabled className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-success/15 text-xs font-bold text-success"><Check className="size-4" /> Active Plan</button>
                  ) : state === "locked" ? (
                    <button type="button" disabled className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-paper text-xs font-semibold text-slate"><Lock className="size-4" /> Unlock with higher deposit</button>
                  ) : (
                    <button type="button" onClick={() => void activate(level.id, Math.max(level.minCents, level.id === 0 ? 0 : trading))} className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand text-xs font-bold text-white hover:bg-brand-deep"><Zap className="size-4" /> Activate Plan →</button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <section className="overflow-hidden rounded-[1.75rem] bg-[#087F7A] p-5 text-white shadow-[0_18px_50px_rgba(8,127,122,0.2)]">
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-white/15 text-4xl">🎁</div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#DDF5F3]">Starter Bonus</p>
                <h2 className="mt-1 text-xl font-bold">{money(level0GiftCents)} Bonus</h2>
                <p className="mt-1 text-xs text-white/75">
                  {bonusTradeClaimed ? "Starter bonus already claimed." : "Activate your first bot trade to unlock your starter bonus."}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={bonusTradeClaimed}
              onClick={async () => {
                const res = await claimBonusTrade();
                if (res.ok) {
                  setBonusOffer({ amountCents: res.amountCents });
                  toast.success(`Starter bonus claimed: ${money(res.amountCents)}`);
                } else {
                  toast.message(res.error);
                }
              }}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-[#62D6C9] text-sm font-bold text-[#073B3A] disabled:opacity-60"
            >
              {bonusTradeClaimed ? "Bonus Claimed ✓" : "Claim & Trade Now →"}
            </button>
          </section>

          <section className="rounded-[1.75rem] border border-line bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Today's Missions</p>
                <h2 className="mt-1 text-xl font-bold">{missionCompleteCount}/{missionItems.length} Complete</h2>
              </div>
              <Link to="/tasks" className="text-xs font-bold text-brand">View →</Link>
            </div>
            <div className="mt-4 space-y-2">
              {missionItems.map((mission) => (
                <div key={mission.id} className="flex items-center gap-3 rounded-2xl bg-brand-mist p-3">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", mission.complete ? "bg-brand text-[#073B3A]" : "border-2 border-brand/30 text-brand")}>
                    {mission.complete ? <Check className="size-4" /> : <span className="size-2 rounded-full bg-brand/40" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{mission.title}</span>
                    <span className="block text-[11px] text-slate">{mission.text}</span>
                  </span>
                  <span className="shrink-0 text-xs font-bold text-brand">{mission.reward}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-4 rounded-[1.75rem] border border-[#087F7A]/30 bg-[#073B3A] p-5 text-white shadow-[0_18px_50px_rgba(7,59,58,0.16)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#62D6C9]">Leaderboard</p>
              <h2 className="mt-1 text-xl font-bold">Top Traders This Week</h2>
            </div>
            <span className="text-xs text-white/55">Live data</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {leaderboard.length ? leaderboard.map((row) => (
              <div key={row.rank} className={cn("rounded-3xl p-4 text-center", row.rank === 1 ? "bg-[#62D6C9] text-[#073B3A]" : "bg-white/[0.07]")}>
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white/15 text-lg font-bold">{row.name.split(" ").map((part) => part[0]).join("").slice(0,2).toUpperCase()}</div>
                <p className="mt-2 text-xs font-semibold opacity-75">#{row.rank}</p>
                <p className="mt-1 truncate font-bold">{row.name}</p>
                <p className="mt-1 font-mono text-lg font-bold">{money(row.earningsCents)}</p>
              </div>
            )) : (
              <div className="rounded-2xl bg-white/[0.06] p-4 text-sm text-white/65 sm:col-span-3">Leaderboard data will appear as traders earn income.</div>
            )}
          </div>
        </section>

        <section className="mt-4 rounded-[1.75rem] border border-brand/30 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Your Journey</p>
              <h2 className="mt-1 text-xl font-bold">Deposit → Activate → Earn → Withdraw</h2>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {[
              { label: "Deposit", icon: ArrowDownToLine, active: totalDepositedCents > 0 },
              { label: "Activate", icon: Layers, active: Boolean(active) },
              { label: "Earn", icon: ChartColumn, active: incomeTotal > 0 },
              { label: "Withdraw", icon: ArrowUpFromLine, active: ledger.some((entry) => entry.kind === "withdrawal") },
            ].map((step, index, arr) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="relative text-center">
                  <div className={cn("mx-auto flex size-11 items-center justify-center rounded-full", step.active ? "bg-brand text-[#073B3A]" : "bg-brand-mist text-brand")}>
                    <Icon className="size-5" />
                  </div>
                  <p className="mt-2 text-[10px] font-bold">{step.label}</p>
                  {index < arr.length - 1 ? <span className="absolute left-[calc(50%+22px)] right-[calc(-50%+22px)] top-5 hidden h-px bg-brand/20 sm:block" /> : null}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </Shell>
  );
}

function BalanceCard({
  to,
  icon: Icon,
  label,
  sublabel,
  value,
  badge,
  badgeColor,
}: {
  to: "/withdrawal" | "/deposit";
  icon: typeof Wallet;
  label: string;
  sublabel: string;
  value: string;
  badge: string;
  badgeColor: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
      "card-surface card-interactive group flex items-center justify-between gap-3 rounded-[1.5rem] border p-4 sm:p-5",
      label === "Withdrawable Balance"
        ? "metric-highlight sm:p-6"
        : "border-line bg-white/90",
    )}
    >
      <div className="min-w-0">
        <p className={cn("flex items-center gap-2 text-xs font-semibold sm:text-sm", label === "Withdrawable Balance" ? "text-ink/70" : "text-slate")}>
          <Icon className={cn("size-4 shrink-0", label === "Withdrawable Balance" ? "text-ink" : "text-brand")} />
          <span className="truncate">{label}</span>
        </p>
        <p className="mt-1 font-mono text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">{value}</p>
        <p className={cn("mt-0.5 truncate text-xs", label === "Withdrawable Balance" ? "text-ink/60" : "text-slate")}>{sublabel}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider", label === "Withdrawable Balance" ? "bg-white/45 text-ink" : "bg-brand-mist text-brand")}>{badge}</span>
        <ChevronRight className={cn("size-4 transition-transform duration-200 group-hover:translate-x-0.5", label === "Withdrawable Balance" ? "text-ink/60" : "text-slate")} />
      </div>
    </Link>
  );
}

function ActivityRow({ entry }: { entry: LedgerEntry }) {
  const Icon =
    entry.kind === "withdrawal"
      ? ArrowUpFromLine
      : entry.kind === "activation"
        ? Layers
        : entry.kind === "referral"
          ? Gift
          : Plus;
  const title =
    entry.kind === "income"
      ? "Daily Income"
      : entry.kind === "deposit"
        ? "Deposit"
        : entry.kind === "withdrawal"
          ? "Withdrawal"
          : entry.kind === "referral"
            ? "Referral Reward"
            : "Auto Trade";
  const good = entry.amountCents > 0 && entry.kind !== "activation";
  const value = entry.kind === "activation" ? money(entry.amountCents) : signedMoney(entry.amountCents);
  const when = new Date(entry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <li className="flex min-w-0 items-center gap-3 rounded-xl px-1 py-0.5 transition-colors hover:bg-brand-mist/50">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl icon-tile"><Icon className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block truncate text-xs text-slate">{entry.source} · {when}</span>
      </span>
      <span className={cn("shrink-0 font-mono font-semibold tabular-nums", good && "text-success")}>{value}</span>
    </li>
  );
}

function FooterLink({ icon: Icon, title, text, to, onClick }: { icon: typeof Users; title: string; text: string; to?: "/support" | "/tasks"; onClick?: () => void }) {
  const body = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-brand shadow-xs">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-slate">{text}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-slate transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand" />
    </>
  );
  if (to) return <Link to={to} className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-surface/70">{body}</Link>;
  return <button type="button" onClick={onClick} className="group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-surface/70">{body}</button>;
}

function Clock({
  secondsUntil,
  label,
  payoutTimeWAT,
}: {
  secondsUntil: number;
  label: string;
  payoutTimeWAT: string;
}) {
  return (
    <div className="mt-4 rounded-2xl border border-line bg-surface-soft p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate">Next scheduled earning</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{formatCountdown(secondsUntil)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-brand">{timeLabel12(payoutTimeWAT)} WAT</p>
          <p className="mt-1 text-[11px] text-slate">{label}</p>
        </div>
      </div>
    </div>
  );
}

const PLAN_BLURB: Record<number, string> = {
  1: "Entry level automated growth.",
  2: "Boost your daily earnings.",
  3: "Higher returns, accelerated growth.",
  4: "High-yield AI strategy tier.",
  5: "Maximum unlimited earning potential.",
};

const PLAN_ICONS = [Layers, ChartColumn, Zap, Crown, TrendingUp, Gem];

function expectedRange(level: Level) {
  const baseMin = level.id === 0 ? (level.bonusGiftCents ?? level.maxCents ?? 1000) : level.minCents;
  const minDaily = dailyIncome(baseMin, level.rateBps);
  if (level.maxCents == null) return money(minDaily) + "+";
  const maxDaily = dailyIncome(level.maxCents, level.rateBps);
  if (minDaily === maxDaily) return money(minDaily);
  return money(minDaily) + " – " + money(maxDaily);
}

function PlanStatus({ state }: { state: "active" | "available" | "locked" }) {
  if (state === "active") return <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-success"><span className="size-1.5 rounded-full bg-success" /> Active</span>;
  if (state === "locked") return <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate"><Lock className="size-3" /> Locked</span>;
  return <span className="shrink-0 text-xs font-semibold text-brand">Eligible</span>;
}

function HomePlanButton({ state, onActivate }: { state: "active" | "available" | "locked"; onActivate: () => void }) {
  if (state === "active") return <button type="button" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-success/15 font-semibold whitespace-nowrap text-success" disabled><Check className="size-4" /> Active Plan</button>;
  if (state === "locked") return <button type="button" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-paper px-3 text-sm font-medium whitespace-nowrap text-slate" disabled><Lock className="size-4 shrink-0" /> Unlock with higher deposit</button>;
  return <button type="button" onClick={onActivate} className="btn-tactile group mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand font-semibold whitespace-nowrap text-white shadow-xs hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20"><Zap className="size-4" /> Activate Plan</button>;
}

function formatCountdown(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const min = Math.floor((safe % 3600) / 60);
  const sec = safe % 60;
  return String(hrs).padStart(2, "0") + ":" + String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}
function timeLabel12(value: string) {
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return value;
  return String(h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h < 12 ? "AM" : "PM");
}