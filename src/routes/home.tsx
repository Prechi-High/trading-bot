import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChartColumn,
  Check,
  Crown,
  Gift,
  Layers,
  Lock,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import {
  DEFAULT_LEVELS,
  dailyIncome,
  greeting,
  levelById,
  money,
  rangeLabel,
  rateLabel,
  type LedgerEntry,
  type Level,
} from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import {
  getEarningScheduleStatusFn,
  loadLeaderboardFn,
} from "@/lib/tradebot/storage";
import { cn } from "@/lib/utils";

type LeaderboardRow = {
  name: string;
  earningsCents: number;
  rank: number;
};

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
  const checkedInDate = useDesk((s) => s.checkedInDate);
  const bonusTradeClaimed = useDesk((s) => s.bonusTradeClaimed);
  const pendingBonusTask = useDesk((s) => s.pendingBonusTask);
  const claimScheduledEarning = useDesk((s) => s.claimScheduledEarning);
  const claimBonusTrade = useDesk((s) => s.claimBonusTrade);
  const activate = useDesk((s) => s.activate);

  const [collectingEarning, setCollectingEarning] = useState(false);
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
  const scheduleRequestVersion = useRef(0);

  const first = profile.name.split(" ")[0] || "Trader";
  const active = cycle?.status === "active";
  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = checkedInDate === todayKey;
  const availableLevels = useMemo(
    () =>
      levels
        .filter((level) => level.status !== "Inactive")
        .sort((a, b) => a.id - b.id),
    [levels],
  );

  useEffect(() => {
    void loadLevels();
  }, [loadLevels]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const result = await loadLeaderboardFn();
        if (mounted && result.ok) setLeaderboard(result.rows);
      } catch {
        // Keep the last successful leaderboard snapshot.
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!active) {
      setScheduleStatus(null);
      setCountdownSeconds(null);
      return;
    }

    let mounted = true;
    let inFlight = false;

    const loadSchedule = async () => {
      if (inFlight) return;
      inFlight = true;
      const version = scheduleRequestVersion.current;
      try {
        const result = await getEarningScheduleStatusFn({
          data: { ownerKey: profile.email },
        });
        if (!mounted || version !== scheduleRequestVersion.current) return;

        if (result.ok && result.active) {
          setScheduleStatus({
            secondsUntil: result.secondsUntil,
            label: result.label,
            payoutTimeWAT: result.payoutTimeWAT,
            usingGlobal: result.usingGlobal,
            ready: result.ready,
            releasedAmountCents: result.releasedAmountCents,
          });
          setCountdownSeconds(
            result.ready ? 0 : Math.max(0, result.secondsUntil),
          );
        } else {
          setScheduleStatus(null);
          setCountdownSeconds(null);
        }
      } finally {
        inFlight = false;
      }
    };

    void loadSchedule();
    const syncTimer = window.setInterval(() => void loadSchedule(), 2000);
    const countdownTimer = window.setInterval(() => {
      setCountdownSeconds((value) =>
        value === null || value <= 0 ? value : value - 1,
      );
    }, 1000);

    return () => {
      mounted = false;
      window.clearInterval(syncTimer);
      window.clearInterval(countdownTimer);
    };
  }, [active, profile.email]);

  const totals = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 86_400_000;
    const incomes = ledger.filter(
      (entry) => entry.kind === "income" && entry.status === "completed",
    );
    const deposits = ledger.filter(
      (entry) => entry.kind === "deposit" && entry.status === "completed",
    );

    const totalDepositedCents = deposits.reduce(
      (sum, entry) => sum + Math.max(0, entry.amountCents),
      0,
    );
    const incomeTotal = incomes.reduce(
      (sum, entry) => sum + Math.max(0, entry.amountCents),
      0,
    );
    const income24h = incomes
      .filter((entry) => new Date(entry.createdAt).getTime() >= dayAgo)
      .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

    const buckets = Array.from({ length: 7 }, () => 0);
    for (const entry of incomes) {
      const age = Math.floor(
        Math.max(0, now - new Date(entry.createdAt).getTime()) / 86_400_000,
      );
      if (age < 7) buckets[6 - age] += Math.max(0, entry.amountCents);
    }

    return {
      totalDepositedCents,
      incomeTotal,
      income24h,
      buckets,
    };
  }, [ledger]);

  const totalBalanceCents = withdrawable + trading;
  const activeLevelMeta =
    active && cycle ? levelById(cycle.level, levels) : null;
  const cycleDurationDays = activeLevelMeta?.durationDays ?? 30;
  const cycleExpectedDaily =
    active && cycle ? dailyIncome(cycle.amountCents, cycle.rateBps) : 0;

  const nextLevel = useMemo(
    () =>
      availableLevels.find(
        (level) => level.id > (activeLevelMeta?.id ?? unlocked),
      ) ?? null,
    [availableLevels, activeLevelMeta?.id, unlocked],
  );

  const levelProgressPct = active && cycle
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((cycleDurationDays - cycle.daysLeft) /
              Math.max(1, cycleDurationDays)) *
              100,
          ),
        ),
      )
    : nextLevel
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round((trading / Math.max(1, nextLevel.minCents)) * 100),
          ),
        )
      : 100;

  const nextLevelPct = nextLevel
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round((trading / Math.max(1, nextLevel.minCents)) * 100),
        ),
      )
    : 100;

  const activeReferralsCount = referrals.filter(
    (referral) => referral.status === "active",
  ).length;

  const missions = [
    {
      id: "checkin",
      title: "Daily Check-In",
      description: checkedInToday
        ? "Today's check-in has been recorded."
        : "Record today's visit on your account.",
      complete: checkedInToday,
      value: checkedInToday ? "Done" : "Ready",
    },
    {
      id: "trade",
      title: "Keep an Active Trade",
      description: active
        ? "Your automated plan is currently running."
        : "Activate at least one trading plan.",
      complete: active,
      value: active ? "Active" : "Start",
    },
    {
      id: "referral",
      title: "Refer a Friend",
      description:
        activeReferralsCount > 0
          ? activeReferralsCount + " active referral" +
            (activeReferralsCount === 1 ? "" : "s")
          : "Invite a friend and earn a referral reward.",
      complete: activeReferralsCount > 0,
      value:
        activeReferralsCount > 0 ? String(activeReferralsCount) : "Invite",
    },
  ];

  const completedMissions = missions.filter((mission) => mission.complete)
    .length;

  async function handleCollectDaily() {
    if (collectingEarning) return;
    scheduleRequestVersion.current += 1;
    setCollectingEarning(true);
    setScheduleStatus((current) =>
      current ? { ...current, ready: false } : current,
    );
    setCountdownSeconds(null);

    const result = await claimScheduledEarning();
    setCollectingEarning(false);

    if (!result.ok) {
      toast.message(result.error);
      return;
    }

    try {
      scheduleRequestVersion.current += 1;
      const version = scheduleRequestVersion.current;
      const next = await getEarningScheduleStatusFn({
        data: { ownerKey: profile.email },
      });
      if (version !== scheduleRequestVersion.current) return;
      if (next.ok && next.active) {
        setScheduleStatus({
          secondsUntil: next.secondsUntil,
          label: next.label,
          payoutTimeWAT: next.payoutTimeWAT,
          usingGlobal: next.usingGlobal,
          ready: next.ready,
          releasedAmountCents: next.releasedAmountCents,
        });
        setCountdownSeconds(
          next.ready ? 0 : Math.max(0, next.secondsUntil),
        );
      }
    } catch {
      // Background polling will restore the schedule state.
    }

    void useDesk.getState().hydrateFromServer(profile.email);
    toast.success(
      result.expired
        ? "Daily earning credited. Your trading cycle is complete."
        : "Daily earning credited to your withdrawable balance.",
    );
  }

  async function handleBonus() {
    const result = await claimBonusTrade();
    if (!result.ok) {
      toast.message(result.error);
      return;
    }
    toast.success("Starter bonus claimed: " + money(result.amountCents));
  }

  const planCards = availableLevels.slice(0, 3);
  const totalBalanceProgress = nextLevel ? nextLevelPct : levelProgressPct;

  return (
    <Shell>
      <div className="mx-auto w-full max-w-6xl">
        {pendingBonusTask ? (
          <div className="mb-3 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-900">
            Earnings are paused while your withdrawal bonus task is pending.
          </div>
        ) : null}

        <section className="relative overflow-hidden rounded-[2rem] bg-[#073B3A] bg-[url('/ally-invest/hero-dark-gradient.svg')] bg-cover bg-center text-white shadow-[0_24px_70px_rgba(7,59,58,0.24)]">
          <div className="relative p-5 sm:p-7">
            <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#62D6C9]/20 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-72 rounded-full bg-[#087F7A]/30 blur-3xl" />
            <img src="/ally-invest/progress-arrow.svg" alt="" aria-hidden="true" className="pointer-events-none absolute right-[-70px] top-20 hidden h-40 w-72 opacity-80 sm:block" />
            <img src="/ally-invest/dot-grid.svg" alt="" aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 hidden h-28 w-44 opacity-25 sm:block" />

            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#9ED8D2] sm:text-sm" suppressHydrationWarning>
                    {greeting()}, {first} 👋
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-4xl">
                    Your Trading Journey
                  </h1>
                  <p className="mt-2 max-w-lg text-xs leading-relaxed text-white/70 sm:text-sm">
                    Grow your capital, complete levels, earn daily and withdraw anytime.
                  </p>
                </div>
                <span className="hidden shrink-0 rounded-full border border-[#087F7A] bg-[#087F7A]/20 px-3 py-1.5 text-[11px] font-semibold text-[#DDF5F3] sm:inline-flex">
                  {active ? "Active Trade" : "Ready to Trade"}
                </span>
              </div>

              <div className="mt-5 grid items-center gap-5 sm:grid-cols-[150px_1fr]">
                <div
                  className="mx-auto flex size-36 items-center justify-center rounded-full p-[8px]"
                  style={{
                    background:
                      "conic-gradient(#62D6C9 " +
                      levelProgressPct +
                      "%, rgba(255,255,255,.12) 0)",
                  }}
                >
                  <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#073B3A] text-center">
                    <Crown className="mb-1 size-4 text-[#62D6C9]" />
                    <span className="max-w-[100px] truncate text-sm font-bold">
                      {activeLevelMeta?.tier || activeLevelMeta?.name || "Starter"}
                    </span>
                    <span className="mt-0.5 text-2xl font-bold">
                      {levelProgressPct}%
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-white/55">Next Level</p>
                      <p className="mt-1 text-lg font-bold">
                        {nextLevel
                          ? nextLevelPct + "% to " + nextLevel.name
                          : "Top level reached"}
                      </p>
                    </div>
                    <p className="font-mono text-xs text-white/70">
                      {money(trading)} /{" "}
                      {nextLevel ? money(nextLevel.minCents) : money(trading)}
                    </p>
                  </div>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#62D6C9] transition-all duration-500"
                      style={{ width: totalBalanceProgress + "%" }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                      <p className="text-[11px] text-white/55">
                        🔥 Daily Check-In
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {checkedInToday ? "Completed today" : "Ready to claim"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                      <p className="flex items-center gap-2 text-[11px] text-white/55">
                        <Gift className="size-4 text-[#62D6C9]" />
                        Today's Earn
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold">
                        {money(totals.income24h)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative mt-4 overflow-hidden rounded-3xl border border-[#087F7A] bg-[#083F3D]/90 p-4">
                <img src="/ally-invest/glow-wave.svg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full object-cover opacity-45" />
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#9ED8D2]">Total Balance</p>
                    <p className="mt-1 font-mono text-4xl font-bold tracking-tight">
                      {money(totalBalanceCents)}
                    </p>
                  </div>
                  <span className="hidden text-xs text-white/50 sm:block">
                    Withdrawable + trading
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 divide-x divide-white/10 rounded-2xl bg-white/[0.05]">
                  <div className="p-3">
                    <p className="text-[11px] text-white/55">
                      Trading Balance
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold">
                      {money(trading)}
                    </p>
                  </div>
                  <div className="p-3 pl-4">
                    <p className="text-[11px] text-white/55">
                      Total Deposited
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold">
                      {money(totals.totalDepositedCents)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-3 grid grid-cols-3 gap-2">
                <Link
                  to="/deposit"
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-[#62D6C9] px-2 text-xs font-bold text-[#073B3A] transition-transform hover:-translate-y-0.5"
                >
                  <img src="/ally-invest/icon-deposit.svg" alt="" aria-hidden="true" className="size-8 object-contain" />
                  Deposit
                </Link>
                <Link
                  to="/withdrawal"
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15"
                >
                  <img src="/ally-invest/icon-withdraw.svg" alt="" aria-hidden="true" className="size-8 object-contain" />
                  Withdraw
                </Link>
                <Link
                  to="/auto-trade"
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 px-2 text-xs font-bold text-white hover:bg-white/15"
                >
                  <img src="/ally-invest/icon-trade.svg" alt="" aria-hidden="true" className="size-8 object-contain" />
                  Trade
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-4 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="relative overflow-hidden rounded-[1.75rem] border border-[#087F7A]/20 bg-[#073B3A] p-4 text-white shadow-[0_18px_50px_rgba(7,59,58,0.16)] sm:p-5">
            <img src="/ally-invest/icon-bot.svg" alt="" aria-hidden="true" className="pointer-events-none absolute -right-5 -top-5 size-24 opacity-20" />
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#62D6C9]">
                  Live Trade
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  {activeLevelMeta?.name || "No Active Trade"}
                </h2>
              </div>
              {active ? (
                <span className="rounded-full bg-lime-300 px-2.5 py-1 text-[10px] font-black uppercase text-[#073B3A]">
                  Live
                </span>
              ) : null}
            </div>

            {active && cycle && activeLevelMeta ? (
              <>
                <div className="relative z-10 mt-4 grid grid-cols-3 gap-2">
                  <Metric label="Trade" value={money(cycle.amountCents)} />
                  <Metric label="Daily" value={"+" + money(cycleExpectedDaily)} />
                  <Metric
                    label="Day"
                    value={
                      Math.max(
                        0,
                        cycleDurationDays - cycle.daysLeft,
                      ) +
                      "/" +
                      cycleDurationDays
                    }
                  />
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-white/65">
                    <span>Trade Progress</span>
                    <span>{levelProgressPct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#62D6C9]"
                      style={{ width: levelProgressPct + "%" }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-white/[0.06] p-3">
                  <div>
                    <p className="text-[11px] text-white/55">Earnings</p>
                    <p className="font-mono text-lg font-bold">
                      {money(totals.incomeTotal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCollectDaily()}
                    disabled={!scheduleStatus?.ready || collectingEarning}
                    className="rounded-xl bg-[#62D6C9] px-3 py-2 text-xs font-bold text-[#073B3A] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {collectingEarning
                      ? "Collecting..."
                      : scheduleStatus?.ready
                        ? "Collect"
                        : countdownSeconds !== null
                          ? formatCountdown(countdownSeconds)
                          : "Waiting"}
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-2xl bg-white/[0.06] p-4">
                <p className="text-sm text-white/70">
                  Activate a trading level to start your automated earning cycle.
                </p>
                <Link
                  to="/auto-trade"
                  className="mt-3 inline-flex rounded-xl bg-[#62D6C9] px-4 py-2.5 text-xs font-bold text-[#073B3A]"
                >
                  Choose a Plan →
                </Link>
              </div>
            )}
          </section>

          <section className="rounded-[1.75rem] border border-line bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
                  Performance
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  Performance Summary
                </h2>
              </div>
              {active ? (
                <span className="rounded-full bg-brand-mist px-2 py-1 text-[10px] font-bold text-brand">
                  Active Trade
                </span>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <Metric light label="Total Earnings" value={money(totals.incomeTotal)} />
              <Metric
                light
                label="Return Rate"
                value={active && cycle ? rateLabel(cycle.rateBps) : "—"}
              />
              <Metric
                light
                label="Duration"
                value={
                  active && cycle
                    ? "Day " +
                      Math.max(
                        0,
                        cycleDurationDays - cycle.daysLeft,
                      ) +
                      "/" +
                      cycleDurationDays
                    : "—"
                }
              />
            </div>

            <div className="relative mt-4 flex h-24 items-end gap-1 overflow-hidden rounded-2xl bg-[#073B3A] p-3">
              <img src="/ally-invest/chart-bars.svg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40" />
              {totals.buckets.map((value, index) => {
                const max = Math.max(...totals.buckets, 1);
                const height = Math.max(8, Math.round((value / max) * 100));
                return (
                  <div
                    key={index}
                    className="flex-1 rounded-t-md bg-brand/70"
                    style={{ height: height + "%" }}
                    title={money(value)}
                  />
                );
              })}
            </div>
          </section>
        </div>

        <section className="relative mt-4 overflow-hidden rounded-[1.75rem] border border-line bg-white p-4 shadow-sm sm:p-5">
          <img src="/ally-invest/dot-grid.svg" alt="" aria-hidden="true" className="pointer-events-none absolute -right-16 -top-10 h-36 w-56 opacity-[0.06]" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
                Trading Levels
              </p>
              <h2 className="mt-1 text-xl font-bold">
                Choose a plan and grow your earnings.
              </h2>
            </div>
            <Link
              to="/auto-trade"
              className="shrink-0 text-xs font-bold text-brand hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {planCards.map((level, index) => {
              const state =
                active && cycle?.level === level.id
                  ? "active"
                  : level.id === 0 ||
                      level.id <= unlocked ||
                      trading >= level.minCents
                    ? "available"
                    : "locked";
              const planAssets = ["/ally-invest/icon-crown.svg", "/ally-invest/icon-bot.svg", "/ally-invest/icon-trade.svg"];
              const planAsset = planAssets[index] || "/ally-invest/icon-crown.svg";

              return (
                <article
                  key={level.id}
                  className={cn(
                    "rounded-3xl border p-4 transition-transform hover:-translate-y-0.5",
                    state === "active"
                      ? "border-brand bg-brand-mist"
                      : "border-line bg-surface",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#073B3A]">
                        <img src={planAsset} alt="" aria-hidden="true" className="size-10 object-contain" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold">{level.name}</h3>
                        <p className="text-xs text-slate">
                          {level.tier || "Trading Plan"}
                        </p>
                      </div>
                    </div>
                    {index === 0 ? (
                      <span className="rounded-full bg-lime-200 px-2 py-1 text-[9px] font-black uppercase text-[#386b16]">
                        Popular
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="font-mono text-lg font-bold">
                        {rateLabel(level.rateBps)}
                      </p>
                      <p className="text-[10px] text-slate">Daily Rate</p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-bold">
                        {level.durationDays}
                      </p>
                      <p className="text-[10px] text-slate">Days</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold">
                        {rangeLabel(level)}
                      </p>
                      <p className="text-[10px] text-slate">Deposit Range</p>
                    </div>
                  </div>

                  {state === "active" ? (
                    <button
                      type="button"
                      disabled
                      className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-success/15 text-xs font-bold text-success"
                    >
                      <Check className="size-4" />
                      Active Plan
                    </button>
                  ) : state === "locked" ? (
                    <button
                      type="button"
                      disabled
                      className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-paper text-xs font-semibold text-slate"
                    >
                      <Lock className="size-4" />
                      Unlock with higher deposit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void activate(
                          level.id,
                          Math.max(
                            level.minCents,
                            level.id === 0 ? 0 : trading,
                          ),
                        )
                      }
                      className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand text-xs font-bold text-white hover:bg-brand-deep"
                    >
                      <Zap className="size-4" />
                      Activate Plan →
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="relative overflow-hidden rounded-[1.75rem] bg-[#087F7A] bg-[url('/ally-invest/glow-wave.svg')] bg-cover bg-center p-5 text-white shadow-[0_18px_50px_rgba(8,127,122,0.2)]">
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-[#073B3A]">
                <img src="/ally-invest/icon-trophy.svg" alt="" aria-hidden="true" className="size-16 object-contain" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#DDF5F3]">
                  Starter Bonus
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  {money(
                    levels.find((level) => level.id === 0)?.bonusGiftCents ??
                      0,
                  )}{" "}
                  Bonus
                </h2>
                <p className="mt-1 text-xs text-white/75">
                  {bonusTradeClaimed
                    ? "Starter bonus already claimed."
                    : "Activate your first bot trade to unlock your starter bonus."}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={Boolean(bonusTradeClaimed)}
              onClick={() => void handleBonus()}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-[#62D6C9] text-sm font-bold text-[#073B3A] disabled:opacity-60"
            >
              {bonusTradeClaimed ? "Bonus Claimed ✓" : "Claim & Trade Now →"}
            </button>
          </section>

          <section className="relative overflow-hidden rounded-[1.75rem] border border-line bg-[#F1FAF9] bg-[url('/ally-invest/mint-surface-gradient.svg')] bg-cover bg-center p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                  Today's Missions
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  {completedMissions}/{missions.length} Complete
                </h2>
              </div>
              <Link to="/tasks" className="text-xs font-bold text-brand">
                View →
              </Link>
            </div>

            <div className="mt-4 space-y-2">
              {missions.map((mission) => (
                <div
                  key={mission.id}
                  className="flex items-center gap-3 rounded-2xl bg-brand-mist p-3"
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      mission.complete
                        ? "bg-brand text-[#073B3A]"
                        : "border-2 border-brand/30 text-brand",
                    )}
                  >
                    {mission.complete ? (
                      <Check className="size-4" />
                    ) : (
                      <span className="size-2 rounded-full bg-brand/40" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {mission.title}
                    </span>
                    <span className="block text-[11px] text-slate">
                      {mission.description}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-bold text-brand">
                    {mission.value}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="relative mt-4 overflow-hidden rounded-[1.75rem] border border-[#087F7A]/30 bg-[#073B3A] p-5 text-white shadow-[0_18px_50px_rgba(7,59,58,0.16)]">
          <img src="/ally-invest/icon-trophy.svg" alt="" aria-hidden="true" className="pointer-events-none absolute -right-4 -top-4 size-24 opacity-20" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#62D6C9]">
                Leaderboard
              </p>
              <h2 className="mt-1 text-xl font-bold">Top Traders This Week</h2>
            </div>
            <span className="text-xs text-white/55">Live data</span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {leaderboard.length ? (
              leaderboard.map((row) => (
                <div
                  key={row.rank}
                  className={cn(
                    "rounded-3xl p-4 text-center",
                    row.rank === 1
                      ? "bg-[#62D6C9] text-[#073B3A]"
                      : "bg-white/[0.07]",
                  )}
                >
                  <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white/15 text-lg font-bold">
                    {row.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <p className="mt-2 text-xs font-semibold opacity-75">
                    #{row.rank}
                  </p>
                  <p className="mt-1 truncate font-bold">{row.name}</p>
                  <p className="mt-1 font-mono text-lg font-bold">
                    {money(row.earningsCents)}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl bg-white/[0.06] p-4 text-sm text-white/65 sm:col-span-3">
                Leaderboard data will appear as traders earn income.
              </div>
            )}
          </div>
        </section>

        <section className="relative mt-4 overflow-hidden rounded-[1.75rem] border border-brand/30 bg-[#F1FAF9] bg-[url('/ally-invest/mint-surface-gradient.svg')] bg-cover bg-center p-5 shadow-sm">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              Your Journey
            </p>
            <h2 className="mt-1 text-xl font-bold">
              Deposit → Activate → Earn → Withdraw
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2">
            {[
              {
                label: "Deposit",
                icon: ArrowDownToLine,
                active: totals.totalDepositedCents > 0,
              },
              {
                label: "Activate",
                icon: Layers,
                active,
              },
              {
                label: "Earn",
                icon: ChartColumn,
                active: totals.incomeTotal > 0,
              },
              {
                label: "Withdraw",
                icon: ArrowUpFromLine,
                active: ledger.some((entry) => entry.kind === "withdrawal"),
              },
            ].map((step, index, all) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="relative text-center">
                  <div
                    className={cn(
                      "mx-auto flex size-11 items-center justify-center rounded-full",
                      step.active
                        ? "bg-brand text-[#073B3A]"
                        : "bg-brand-mist text-brand",
                    )}
                  >
                    <Icon className="size-5" />
                  </div>
                  <p className="mt-2 text-[10px] font-bold">{step.label}</p>
                  {index < all.length - 1 ? (
                    <span className="absolute left-[calc(50%+22px)] right-[calc(-50%+22px)] top-5 hidden h-px bg-brand/20 sm:block" />
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </Shell>
  );
}

function Metric({
  label,
  value,
  light = false,
}: {
  label: string;
  value: string;
  light?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-3",
        light ? "bg-brand-mist/60" : "bg-white/[0.06]",
      )}
    >
      <p className={cn("text-[10px]", light ? "text-slate" : "text-white/55")}>
        {label}
      </p>
      <p
        className={cn(
          "mt-1 font-mono text-sm font-bold sm:text-base",
          light ? "text-ink" : "text-white",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function formatCountdown(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return (
    String(hours).padStart(2, "0") +
    ":" +
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0")
  );
}
