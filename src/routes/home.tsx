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
import { getEarningScheduleStatusFn } from "@/lib/tradebot/storage";
import { cn } from "@/lib/utils";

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
  // Featured plans come from the live level configuration. Home only shows
  // the first three active paid levels; Auto Trade shows the complete list.
  const featuredLevels = useMemo(
    () =>
      levels
        .filter((level) => level.id > 0 && level.status !== "Inactive")
        .sort((a, b) => a.id - b.id)
        .slice(0, 3),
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

    return () => {
      mounted = false;
      window.clearInterval(syncId);
      window.clearInterval(countdownId);
    };
  }, [active, profile.email]);

  const { totalDepositedCents, income24h, income7d, incomeTotal, chartData } = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 86_400_000;
    const weekAgo = now - 7 * 86_400_000;
    const incomes = ledger.filter((e) => e.kind === "income" && e.status === "completed");
    const deposits = ledger.filter((e) => e.kind === "deposit" && e.status === "completed");
    let totalDep = 0;
    for (const d of deposits) {
      totalDep += d.amountCents;
    }
    let d1 = 0;
    let d7 = 0;
    let total = 0;
    const buckets = [0, 0, 0, 0, 0, 0, 0];

    for (const item of incomes) {
      total += item.amountCents;
      const ts = new Date(item.createdAt).getTime();
      if (ts >= dayAgo) d1 += item.amountCents;
      if (ts >= weekAgo) {
        d7 += item.amountCents;
        const daysAgo = Math.min(6, Math.max(0, Math.floor((now - ts) / 86_400_000)));
        buckets[6 - daysAgo] += item.amountCents;
      }
    }

    const data: ChartDatum[] = buckets.map((val, idx) => {
      const d = new Date(now - (6 - idx) * 86_400_000);
      return {
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        sublabel: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        valueCents: val,
      };
    });

    return { totalDepositedCents: totalDep, income24h: d1, income7d: d7, incomeTotal: total, chartData: data };
  }, [ledger]);

  const activeReferralsCount = referrals.filter((r) => r.status === "active").length;
  const activeMilestones = useMemo(() => {
    const list = referralConfig?.milestones?.length
      ? referralConfig.milestones
      : DEFAULT_REFERRAL_MILESTONES;
    return list.filter((m) => m.status === "active").sort((a, b) => a.count - b.count);
  }, [referralConfig?.milestones]);
  const claimedIds = Array.isArray(claimedMilestoneIds) ? claimedMilestoneIds : [];
  // Each milestone starts fresh after the previous one's requirement is met.
  let consumed = 0;
  let completedCount = 0;
  let currentMilestone = activeMilestones[0] ?? null;
  let currentProgress = 0;
  for (const m of activeMilestones) {
    const progress = Math.max(0, activeReferralsCount - consumed);
    if (progress >= m.count) {
      completedCount += 1;
      consumed += m.count;
    } else {
      currentMilestone = m;
      currentProgress = progress;
      break;
    }
  }
  if (completedCount === activeMilestones.length && activeMilestones.length > 0) {
    currentMilestone = null;
  }
  const nextMilestone = currentMilestone;
  const allMilestonesClaimed = completedCount === activeMilestones.length && activeMilestones.length > 0;
  const refGoalCount = nextMilestone?.count ?? 1;
  const refGoalPct = allMilestonesClaimed
    ? 100
    : Math.min(100, Math.round((currentProgress / Math.max(1, refGoalCount)) * 100));

  async function handleCollectDaily() {
    if (collectingEarning) return;

    // Invalidate any schedule poll that started before this claim. Otherwise
    // that older response can arrive after the claim and put the button back
    // into READY even though Supabase has already marked the release claimed.
    scheduleRequestVersion.current += 1;
    setCollectingEarning(true);
    setJustCollected(false);
    setScheduleStatus((current) => (current ? { ...current, ready: false } : current));
    setCountdownSeconds(null);

    const res = await claimScheduledEarning(debugDays);
    setCollectingEarning(false);

    if (!res.ok) {
      toast.message(res.error);
      return;
    }

    try {
      // This request is the authoritative post-claim refresh, so give it a
      // fresh version and let only its response update the schedule UI.
      scheduleRequestVersion.current += 1;
      const refreshVersion = scheduleRequestVersion.current;
      const next = await getEarningScheduleStatusFn({ data: { ownerKey: profile.email } });
      if (refreshVersion !== scheduleRequestVersion.current) return;
      if (next.ok && next.active) {
        setScheduleStatus({
          secondsUntil: next.secondsUntil,
          label: next.label,
          payoutTimeWAT: next.payoutTimeWAT,
          usingGlobal: next.usingGlobal,
          ready: next.ready,
          releasedAmountCents: next.releasedAmountCents,
        });
        setCountdownSeconds(next.ready ? 0 : Math.max(0, next.secondsUntil));
      }
    } catch {
      // Background polling will recover the schedule state.
    }
    void useDesk.getState().hydrateFromServer(profile.email);

    setJustCollected(true);
    window.setTimeout(() => setJustCollected(false), 2200);
    toast.success(
      res.expired
        ? `Credited ${money(res.income)} earning. Cycle completed!`
        : `Credited ${money(res.income)} earning to withdrawable balance.`,
    );
  }

  async function handleCheckIn() {
    const res = await checkIn();
    if (!res.ok) {
      toast.message(res.error);
      return;
    }
    toast.success("Daily check-in recorded.");
  }

  const activeLevelMeta = active && cycle ? levelById(cycle.level, levels) : null;
  const cycleDurationDays = activeLevelMeta?.durationDays ?? 30;
  const cycleExpectedDaily = active && cycle ? dailyIncome(cycle.amountCents, cycle.rateBps) : 0;
  const cycleTotalExpected = active && cycle ? cycleExpectedDaily * cycleDurationDays : 0;

  return (
    <Shell>
      {pendingBonusTask ? (
        <div className="mb-4 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-900">
          Earnings are paused while your withdrawal bonus task is pending. Days continue to count, but daily income will not be credited until the task is cleared.
        </div>
      ) : null}
      {(useDesk.getState().assignedWithdrawalTasks || []).some((t) => t.status !== "paid") ? (
        <div className="mb-4 rounded-2xl border border-brand/40 bg-brand-mist px-4 py-3 text-sm">
          You have admin-assigned tasks waiting on your withdrawal. Open Withdrawal to complete them.
        </div>
      ) : null}
      <section className="overflow-hidden rounded-[1.75rem] bg-brand-deep text-white shadow-[0_22px_60px_rgba(7,59,58,0.22)]">
        <div className="relative p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-brand/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-brand-soft sm:text-sm" suppressHydrationWarning>{greeting()}, {first}</p>
                <h1 className="page-title mt-2 font-display font-semibold text-white">Your Trading Dashboard</h1>
                <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/70 sm:text-sm">
                  {active && activeLevelMeta
                    ? "Your " + activeLevelMeta.name + " cycle is running with " + cycle.daysLeft + " day" + (cycle.daysLeft === 1 ? "" : "s") + " remaining."
                    : "Explore available trading levels and activate your first bot trade."}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/80 backdrop-blur-sm">
                <span className="size-2 rounded-full bg-brand" />
                {active ? "Trading Active" : "Ready to Trade"}
              </span>
            </div>
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm sm:p-5">
              <div className="rounded-2xl bg-white/[0.05] p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Total Balance</p>
                <p className="mt-1 font-mono text-4xl font-semibold tabular-nums text-white sm:text-5xl">{money(totalBalanceCents)}</p>
                <p className="mt-1 text-xs text-white/55">Withdrawable + trading balance</p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 sm:p-4">
                  <p className="text-xs text-white/60">Trading Balance</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white sm:text-2xl">{money(trading)}</p>
                  <p className="mt-1 text-[11px] text-white/50">Available for trade activation</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 sm:p-4">
                  <p className="text-xs text-white/60">Total Deposited</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white sm:text-2xl">{money(totalDepositedCents)}</p>
                  <p className="mt-1 text-[11px] text-white/50">Your funding history</p>
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:max-w-xl">
              <Link to="/deposit" className="btn-tactile flex flex-col items-center justify-center gap-1 rounded-2xl bg-brand py-3 text-xs font-semibold text-white hover:bg-brand/90">
                <ArrowDownToLine className="size-5" /> Deposit
              </Link>
              <Link to="/withdrawal" className="btn-tactile flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 py-3 text-xs font-semibold text-white hover:bg-white/15">
                <ArrowUpFromLine className="size-5 text-brand-soft" /> Withdraw
              </Link>
              <Link to="/auto-trade" className="btn-tactile flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 py-3 text-xs font-semibold text-white hover:bg-white/15">
                <Layers className="size-5 text-brand-soft" /> Trade
              </Link>
            </div>
          </div>
        </div>
      </section>
      {/* 2. REAL-TIME LIVE ACTIVE TRADE VIEW (OR PAUSED / WELCOME BONUS) */}
      <div className="mt-4">
        {active && activeLevelMeta && cycle ? (
          <article className="card-surface live-panel rounded-[1.65rem] border border-white/10 p-5 text-surface sm:p-6">
            <span className="live-orb" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-white/20 text-surface backdrop-blur-xs">
                  <Bot className="size-6 text-white" />
                </span>
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs">
                    <span className="live-dot" /> <AiSignalEqualizer active tone="light" className="h-3" /> Live Execution Active
                  </span>
                  <h2 className="mt-1 font-display text-xl font-semibold sm:text-2xl">{activeLevelMeta.name}</h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-black/25 px-3 py-1.5 font-mono text-xs font-semibold text-white/90 backdrop-blur-xs">
                  {cycle.daysLeft} day{cycle.daysLeft === 1 ? "" : "s"} left
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="live-metric rounded-2xl p-3.5">
                <p className="text-xs text-white/70">Trade Entry Amount</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">{money(cycle.amountCents)}</p>
                <p className="mt-0.5 text-[11px] text-white/60">Deducted from trading balance</p>
              </div>
              <div className="live-metric rounded-2xl p-3.5">
                <p className="text-xs text-white/70">Expected Daily Return</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-success">+{money(cycleExpectedDaily)}/day</p>
                <p className="mt-0.5 text-[11px] text-white/60">Rate: {rateLabel(cycle.rateBps)} daily</p>
              </div>
              <div className="live-metric rounded-2xl p-3.5">
                <p className="text-xs text-white/70">Total Expected Payout</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">{money(cycleTotalExpected)}</p>
                <p className="mt-0.5 text-[11px] text-white/60">{cycleDurationDays}-day cycle duration</p>
              </div>
              <div className="live-metric rounded-2xl p-3.5">
                <p className="text-xs text-white/70">Next Earning</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                  {scheduleStatus?.ready
                    ? "READY"
                    : scheduleStatus
                      ? formatCountdown(countdownSeconds ?? scheduleStatus.secondsUntil)
                      : "--:--:--"}
                </p>
                <p className="mt-0.5 text-[11px] text-white/60">
                  {scheduleStatus?.ready ? "Released and ready to collect" : scheduleStatus?.label ? `Scheduled for ${timeLabel12(scheduleStatus.payoutTimeWAT)} WAT` : "Waiting for schedule"}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="w-full max-w-md">
                <div className="flex justify-between text-xs text-white/80">
                  <span>Cycle Progress</span>
                  <span className="font-mono tabular-nums">
                    {Math.max(0, cycleDurationDays - cycle.daysLeft)} / {cycleDurationDays} days completed
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-success transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.round(((cycleDurationDays - cycle.daysLeft) / cycleDurationDays) * 100))}%`,
                    }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCollectDaily()}
                disabled={collectingEarning || !scheduleStatus?.ready}
                className={cn(
                  "btn-tactile relative inline-flex h-11 min-w-[190px] items-center justify-center gap-2 overflow-hidden rounded-xl px-5 text-sm font-semibold transition-all duration-300",
                  justCollected
                    ? "bg-success text-ink shadow-[0_0_28px_rgba(173,255,47,0.45)]"
                    : scheduleStatus?.ready
                      ? "bg-brand text-ink shadow-[0_0_24px_rgba(173,255,47,0.48)] hover:-translate-y-0.5 hover:brightness-110"
                      : "cursor-not-allowed bg-white/10 text-white/50",
                )}
              >
                {justCollected ? (
                  <>
                    <span className="absolute inset-0 animate-pulse bg-success/30" />
                    <span className="relative flex items-center gap-2">
                      <span className="flex size-5 items-center justify-center rounded-full bg-ink text-success">✓</span>
                      Credited to Balance
                    </span>
                  </>
                ) : collectingEarning ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Crediting…
                  </>
                ) : scheduleStatus?.ready ? (
                  <>
                    <Zap className="size-4" /> Collect Earning
                  </>
                ) : (
                  <>
                    <span className="size-2 rounded-full bg-white/40" />
                    Available in {formatCountdown(countdownSeconds ?? scheduleStatus?.secondsUntil ?? 0)}
                  </>
                )}
              </button>
            </div>
          </article>
        ) : null}
      </div>

      {bonusOffer ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <article className="w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-2xl sm:p-6">
            <div className="flex size-12 items-center justify-center rounded-2xl icon-tile"><Bot className="size-6" /></div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand">{level0?.name ?? "Auto Trade"}</p>
            <h2 className="mt-1 text-2xl font-semibold">Use your welcome bonus for automatic trading?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              You have <span className="font-mono font-semibold text-ink">{money(bonusOffer.amountCents)}</span> in your Trading Balance from the welcome reward for {level0?.name ?? "the starter level"}.
              We can use that amount to start your {level0?.name ?? "starter"} automated trading cycle.
            </p>
            <div className="mt-4 rounded-2xl surface-soft p-4">
              <div className="flex justify-between text-sm"><span className="text-slate">Level</span><span className="font-semibold">{level0?.name ?? "Welcome Bonus"}</span></div>
              <div className="mt-2 flex justify-between text-sm"><span className="text-slate">Amount to use</span><span className="font-mono font-semibold">{money(bonusOffer.amountCents)}</span></div>
              <div className="mt-2 flex justify-between text-sm"><span className="text-slate">Daily rate</span><span className="font-mono font-semibold text-success">{rateLabel(levels.find((l) => l.id === 0)?.rateBps ?? 0)}</span></div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setBonusOffer(null)} className="h-11 rounded-xl border border-line px-4 text-sm font-semibold">Not now</button>
              <button
                type="button"
                onClick={async () => {
                  const res = await activate(0, bonusOffer.amountCents);
                  if (!res.ok) {
                    toast.error(res.error);
                    return;
                  }
                  setBonusOffer(null);
                  toast.success(`${level0?.name ?? "Welcome Bonus"} automatic trading is now active.`);
                }}
                className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface"
              >
                Yes, start trading
              </button>
            </div>
          </article>
        </div>
      ) : null}

      {/* 3. FEATURED TRADING LEVELS */}
      <section className="mt-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-brand uppercase">Trading Levels</p>
            <h2 className="mt-1 text-xl font-semibold sm:text-2xl">Choose Your Trading Plan</h2>
            <p className="mt-1 text-xs text-slate sm:text-sm">Explore the first available trading levels, then view all configured plans in Trade.</p>
          </div>
          <Link to="/auto-trade" className="btn-tactile inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-xs font-semibold hover:border-brand/40 hover:bg-brand-mist sm:text-sm">
            View more <ChevronRight className="size-4" />
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featuredLevels.map((level, index) => {
            const isRunning = cycle?.status === "active" && cycle.level === level.id;
            const isEligible = level.status !== "Inactive" && (level.id <= unlocked || trading >= level.minCents);
            const state = isRunning ? "active" : isEligible ? "available" : "locked";
            const Icon = PLAN_ICONS[index % PLAN_ICONS.length] ?? Layers;
            return (
              <div key={level.id}>
                <article className={cn(
                  "card-surface plan-card card-interactive flex flex-col rounded-3xl border bg-surface p-4 sm:p-5",
                  state === "active" ? "border-success/60 ring-2 ring-success/10" : "border-line",
                )}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex gap-2.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl icon-tile">
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <h3 className="font-semibold">{level.name}</h3>
                        <p className="text-xs text-slate">{PLAN_BLURB[level.id] ?? "Automated trading tier."}</p>
                      </div>
                    </div>
                    <PlanStatus state={state} />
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
                  <HomePlanButton state={state} onActivate={() => { window.location.href = "/activate?level=" + level.id; }} />
                </article>
                {index === 0 && !bonusTradeClaimed ? (
                  <article className="mt-3 card-surface rounded-3xl border border-brand/30 bg-gradient-to-r from-brand-soft via-brand-mist to-brand-soft p-4 sm:p-5">
                    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3.5">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
                          <Gift className="size-5" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Starter Bonus</p>
                          <h3 className="mt-0.5 text-base font-semibold sm:text-lg">Activate your first bot trade with your bonus</h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate sm:text-sm">
                            Claim {money(level0GiftCents)} and use it to start your Level 0 starter trade without an initial deposit.
                          </p>
                        </div>
                      </div>
                      <button type="button" onClick={async () => {
                        const res = await claimBonusTrade();
                        if (!res.ok) toast.error(res.error);
                        else {
                          setBonusOffer({ amountCents: res.amountCents });
                          toast.success((level0?.name ?? "Welcome Bonus") + " (" + money(res.amountCents) + ") added to your Trading Balance.");
                        }
                      }} className="btn-tactile inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-brand-deep sm:w-auto">
                        <Zap className="size-4" /> Claim & Start
                      </button>
                    </div>
                  </article>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
      {/* 3. CHARTS, PERFORMANCE & REFERRAL MILESTONES */}
      {active ? (
      <div className="mt-5 grid gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.6fr_0.7fr]">
        <article className="card-surface grid gap-4 rounded-3xl border border-line bg-surface p-4 sm:p-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-between">
            <div>
              <span className="hidden items-center gap-2 text-xs font-semibold tracking-wider text-brand uppercase sm:inline-flex">
                <Bot className="size-3.5" /> AI Trading Analytics
              </span>
              <h2 className="text-xl font-semibold sm:mt-2 sm:text-2xl">Performance Summary</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate sm:text-sm">
                Review daily earnings and historical settlement activity across your trading cycles.
              </p>
            </div>
            <div className="mt-4 hidden items-center gap-3 sm:flex">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand">
                <AiSignalEqualizer active={active} tone="light" className="h-3.5" />
                {active ? "Live Execution" : "Standby"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl surface-soft p-3.5 text-ink shadow-xs sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold sm:text-base">Trading Chart</p>
                <p className="text-xs text-slate">Last 7 days</p>
              </div>
              <span className={cn("font-mono text-xs font-semibold tabular-nums", active ? "text-success" : "text-slate")}>
                {active && activeLevelMeta ? `+${rateLabel(activeLevelMeta.rateBps)}/d` : "0.00%"}
              </span>
            </div>
            <div className="mt-1">
              <InteractiveAreaChart data={chartData} showAxes={false} compact heightClass="h-16 sm:h-20" />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-line/70 pt-2.5 text-xs sm:text-sm">
              <p>
                <span className="block text-[11px] text-slate sm:text-xs">24h Income</span>
                <span className="font-mono font-semibold tabular-nums">{money(income24h)}</span>
              </p>
              <p>
                <span className="block text-[11px] text-slate sm:text-xs">7d Income</span>
                <span className="font-mono font-semibold tabular-nums">{money(income7d)}</span>
              </p>
              <p>
                <span className="block text-[11px] text-slate sm:text-xs">Total Income</span>
                <span className="font-mono font-semibold tabular-nums">{money(incomeTotal)}</span>
              </p>
            </div>
          </div>
        </article>

        <Link
          to="/referral"
          className="card-surface card-interactive group flex flex-col justify-between rounded-3xl border border-line bg-surface p-4 sm:p-5"
        >
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold">
                <Users className="size-4 text-brand" /> Referral Milestones
              </h2>
              <ChevronRight className="size-4 text-slate transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand" />
            </div>
            <p className="mt-0.5 text-xs text-slate sm:text-sm">Invite friends and grow your network.</p>
            <p className="mt-3 text-xl font-semibold tabular-nums sm:mt-4 sm:text-2xl">
              {nextMilestone ? (
                <>
                  {currentProgress} of {nextMilestone.count}{" "}
                  <span className="text-sm font-medium text-slate sm:text-base">this milestone</span>
                </>
              ) : (
                <>
                  {completedCount}{" "}
                  <span className="text-sm font-medium text-slate sm:text-base">milestones completed</span>
                </>
              )}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-soft">
              <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${refGoalPct}%` }} />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-2 rounded-2xl bg-brand-mist px-3 py-2.5 text-xs sm:mt-4 sm:text-sm">
            <Star className="size-4 shrink-0 text-brand" />{" "}
            {allMilestonesClaimed ? (
              <span className="font-semibold text-success">All Milestone Tiers Claimed</span>
            ) : nextMilestone ? (
              currentProgress >= nextMilestone.count ? (
                <span className="font-semibold text-brand">
                  {completedCount} completed · Unlocked {formatReferralRewardLabel(nextMilestone.rewardType, nextMilestone.value)}
                </span>
              ) : (
                <span>
                  {completedCount > 0 ? `${completedCount} completed · ` : ""}{nextMilestone.title} ·{" "}
                  <span className="font-semibold tabular-nums">
                    {formatReferralRewardLabel(nextMilestone.rewardType, nextMilestone.value)}
                  </span>
                </span>
              )
            ) : (
              <span>
                Commission ·{" "}
                <span className="font-semibold tabular-nums">
                  {formatReferralRewardLabel(
                    referralConfig?.rewardType ?? "fixed",
                    referralConfig?.rewardValue ?? 0,
                  )}
                </span>
              </span>
            )}
          </p>
        </Link>
      </div>
      ) : null}

      {/* 4. QUICK ACTIONS, SETTLEMENT CLOCK & RECENT ACTIVITY */}
      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1fr_1fr_0.9fr]">
<article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Next Income / Reset</h2>
          <p className="text-xs text-slate sm:text-sm">
            {active ? (scheduleStatus?.usingGlobal ? "General schedule · server time" : "Level schedule · server time") : "Start a plan to begin daily settlements"}
          </p>
          {active && scheduleStatus ? (
            scheduleStatus.ready ? (
              <div className="mt-4 rounded-2xl border border-success/20 bg-success/5 p-3">
                <p className="text-sm font-semibold text-success">Earning released and ready to collect</p>
                <p className="mt-1 text-xs text-slate">
                  {money(scheduleStatus.releasedAmountCents)} is waiting in your released earnings.
                </p>
              </div>
            ) : (
              <Clock
                secondsUntil={scheduleStatus.secondsUntil}
                label={scheduleStatus.label}
                payoutTimeWAT={scheduleStatus.payoutTimeWAT}
              />
            )
          ) : null}
          {active ? (
            <button
              type="button"
              onClick={handleCollectDaily}
              disabled={!scheduleStatus?.ready}
              className={cn(
                "btn-tactile mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap shadow-xs sm:w-auto",
                scheduleStatus?.ready
                  ? "bg-brand text-ink hover:bg-brand-deep"
                  : "cursor-not-allowed border border-line bg-surface text-slate opacity-70",
              )}
            >
              <Zap className="size-4" /> {scheduleStatus?.ready ? "Collect Released Earning" : "Waiting for Release"}
            </button>
          ) : (
            <Link
              to="/auto-trade"
              className="btn-tactile mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand px-4 text-sm font-semibold whitespace-nowrap text-brand hover:bg-brand-soft sm:w-auto"
            >
              Choose a Plan →
            </Link>
          )}
        </article>

        <article className="card-surface surface-panel min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Recent Activity</h2>
            <Link to="/transactions" className="shrink-0 text-sm font-semibold whitespace-nowrap text-brand hover:underline">
              View All →
            </Link>
          </div>
          {ledger.length === 0 ? (
            <p className="mt-3 text-sm text-slate sm:mt-4">No activity recorded yet. Make a deposit or activate a plan to get started.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {ledger.slice(0, 4).map((entry) => (
                <ActivityRow key={entry.id} entry={entry} />
              ))}
            </ul>
          )}
        </article>
      </div>

      <div className="mt-3 grid gap-2 rounded-3xl surface-soft p-3 sm:mt-4 sm:gap-3 sm:p-4 md:grid-cols-3">
        <FooterLink
          icon={CalendarCheck}
          title={checkedInToday ? "Checked In Today" : "Daily Check-In"}
          text={checkedInToday ? "Today’s check-in has been recorded." : "Record today’s visit on your account."}
          onClick={handleCheckIn}
        />
        <FooterLink icon={Users} title="Bonus Task Center" text="View active account goals and rewards." to="/tasks" />
        <div className="hidden md:block">
          <FooterLink icon={Gift} title="Support & Help" text="Review account details or get help." to="/support" />
        </div>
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