import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Bot, CalendarCheck, ChevronRight, Gift, Layers, Plus, Star, Users, Wallet, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AiSignalEqualizer, InteractiveAreaChart, type ChartDatum } from "@/components/desk/ai-visuals";
import { Shell } from "@/components/desk/shell";
import {
  DEFAULT_LEVELS,
  DEFAULT_REFERRAL_MILESTONES,
  formatReferralRewardLabel,
  greeting,
  levelById,
  money,
  rateLabel,
  signedMoney,
  utcCountdown,
  type LedgerEntry,
} from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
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
  const ledger = useDesk((s) => s.ledger);
  const referrals = useDesk((s) => s.referrals);
  const referralConfig = useDesk((s) => s.referralConfig);
  const claimedMilestoneIds = useDesk((s) => s.claimedMilestoneIds);
  const checkedInDate = useDesk((s) => s.checkedInDate);
  const bonusTradeClaimed = useDesk((s) => s.bonusTradeClaimed);
  const accrualCents = useDesk((s) => s.accrualCents);
  const tickAccrual = useDesk((s) => s.tickAccrual);
  const creditDay = useDesk((s) => s.creditDay);
  const checkIn = useDesk((s) => s.checkIn);
  const claimBonusTrade = useDesk((s) => s.claimBonusTrade);

  const first = profile.name.split(" ")[0] || "Trader";
  const plan = cycle ? levelById(cycle.level, levels).name : "No plan";
  const active = cycle?.status === "active";
  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = checkedInDate === todayKey;
  const level0GiftCents = levels.find((l) => l.id === 0)?.bonusGiftCents ?? 1000;

  useEffect(() => {
    if (!active) return;
    tickAccrual();
    const id = window.setInterval(() => tickAccrual(), 2000);
    return () => window.clearInterval(id);
  }, [active, tickAccrual]);

  const { income24h, income7d, incomeTotal, chartData } = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 86_400_000;
    const weekAgo = now - 7 * 86_400_000;
    const incomes = ledger.filter((e) => e.kind === "income" && e.status === "completed");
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

    return { income24h: d1, income7d: d7, incomeTotal: total, chartData: data };
  }, [ledger]);

  const activeReferralsCount = referrals.filter((r) => r.status === "active").length;
  const activeMilestones = useMemo(() => {
    const list = referralConfig?.milestones?.length
      ? referralConfig.milestones
      : DEFAULT_REFERRAL_MILESTONES;
    return list.filter((m) => m.status === "active").sort((a, b) => a.count - b.count);
  }, [referralConfig?.milestones]);
  const claimedIds = Array.isArray(claimedMilestoneIds) ? claimedMilestoneIds : [];
  const nextMilestone =
    activeMilestones.find((m) => !claimedIds.includes(m.id)) ??
    activeMilestones[activeMilestones.length - 1] ??
    null;
  const allMilestonesClaimed =
    activeMilestones.length > 0 && activeMilestones.every((m) => claimedIds.includes(m.id));
  const refGoalCount = nextMilestone?.count ?? 1;
  const refGoalPct = allMilestonesClaimed
    ? 100
    : Math.min(100, Math.round((activeReferralsCount / Math.max(1, refGoalCount)) * 100));

  function handleCollectDaily() {
    const res = creditDay();
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      res.expired
        ? `Credited ${money(res.income)} daily income. Cycle completed!`
        : `Credited ${money(res.income)} daily income to withdrawable balance.`,
    );
  }

  function handleCheckIn() {
    const res = checkIn();
    if (!res.ok) {
      toast.message(res.error);
      return;
    }
    toast.success("Daily check-in recorded.");
  }

  return (
    <Shell>
      <p className="text-xs font-medium text-slate sm:text-sm" suppressHydrationWarning>
        {greeting()}, {first}
      </p>
      <h1 className="mt-0.5 font-display text-2xl font-semibold tracking-tight sm:mt-1 sm:text-4xl">Your Trading Dashboard</h1>
      <p className="mt-1 text-xs text-slate sm:text-sm">
        {active
          ? `Your ${plan} cycle is active with ${cycle.daysLeft} day${cycle.daysLeft === 1 ? "" : "s"} remaining.`
          : "No trading cycle is currently active."}
      </p>

      {!bonusTradeClaimed ? (
        <div className="card-surface animate-fade-up mt-4 flex flex-col items-start justify-between gap-4 rounded-3xl border border-brand/30 bg-gradient-to-r from-brand-soft via-brand-mist to-brand-soft p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-surface shadow-sm">
              <Gift className="size-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-brand sm:text-lg">Level 0 Welcome Bonus Available</h3>
              <p className="text-xs leading-relaxed text-slate sm:text-sm">
                Claim your free starter bonus gift ({money(level0GiftCents)}) to activate AI automated trading instantly without any deposit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = claimBonusTrade();
              if (!res.ok) {
                toast.error(res.error);
              } else {
                toast.success(`Claimed Level 0 Welcome Bonus (${money(res.amountCents)})! AI Trading started.`);
              }
            }}
            className="btn-tactile inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/25 sm:w-auto"
          >
            <Zap className="size-4" /> Claim Starter Bonus
          </button>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.6fr_0.7fr]">
        <article className="card-surface grid gap-4 rounded-3xl bg-gradient-to-br from-[#5b46f0] to-[#2d1bb8] p-4 text-surface sm:p-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-between">
            <div>
              <span className="hidden items-center gap-2 text-xs font-semibold tracking-wider text-white/80 uppercase sm:inline-flex">
                <Bot className="size-3.5" /> AI Trading Automation
              </span>
              <div className="flex items-center justify-between gap-2 sm:block">
                <h2 className="text-xl font-semibold sm:mt-3 sm:text-3xl">
                  {active ? "Automated Trading Active" : "Automated Trading Paused"}
                </h2>
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-black/20 px-2.5 py-1 text-xs font-medium sm:hidden">
                  <AiSignalEqualizer active={active} tone="light" className="h-3.5" />
                  {active ? "Running" : "Idle"}
                </span>
              </div>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-white/80 sm:mt-2 sm:text-sm">
                {active
                  ? `${plan} is running on ${money(cycle.amountCents)} at ${rateLabel(cycle.rateBps)} daily.`
                  : "Claim your starter bonus or deposit funds to start generating daily trading returns."}
              </p>
            </div>
            <div className="mt-5 hidden items-center gap-3 sm:flex">
              <span className="inline-flex items-center gap-2 rounded-full bg-black/20 px-3 py-1.5 text-xs font-semibold backdrop-blur-xs">
                <AiSignalEqualizer active={active} tone="light" className="h-3.5" />
                {active ? "Live Execution" : "Standby"}
              </span>
              {active && accrualCents > 0 ? (
                <span className="font-mono text-xs font-medium text-white/85 tabular-nums">
                  +{money(accrualCents)} accrued
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl bg-white/95 p-3.5 text-ink shadow-sm backdrop-blur-sm sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold sm:text-base">Trading Performance</p>
                <p className="text-xs text-slate">Last 7 days</p>
              </div>
              <span className={cn("font-mono text-xs font-semibold tabular-nums", active ? "text-success" : "text-slate")}>
                {active ? `+${rateLabel(cycle.rateBps)}/d` : "0.00%"}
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

        <Link to="/referral" className="card-surface card-interactive group flex flex-col justify-between rounded-3xl border border-line bg-surface p-4 sm:p-5">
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
                  {activeReferralsCount} of {nextMilestone.count}{" "}
                  <span className="text-sm font-medium text-slate sm:text-base">active</span>
                </>
              ) : (
                <>
                  {activeReferralsCount}{" "}
                  <span className="text-sm font-medium text-slate sm:text-base">active referrals</span>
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
              activeReferralsCount >= nextMilestone.count ? (
                <span className="font-semibold text-brand">
                  Unlocked · {formatReferralRewardLabel(nextMilestone.rewardType, nextMilestone.value)}
                </span>
              ) : (
                <span>
                  {nextMilestone.title} ·{" "}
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

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3 md:grid-cols-3">
        <Balance to="/withdrawal" icon={Wallet} label="Withdrawable" fullLabel="Withdrawable Balance" value={money(withdrawable)} />
        <Balance to="/deposit" icon={Layers} label="Trading" fullLabel="Trading Balance" value={money(trading)} />
        <div className="col-span-2 md:col-span-1">
          <Balance to="/auto-trade" icon={Layers} label="Active Trading Level" value={plan} badge={active ? "Active" : "Off"} />
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-[1fr_1fr_0.9fr]">
        <article className="card-surface rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Quick Actions</h2>
          <p className="text-xs text-slate sm:text-sm">Manage deposits, withdrawals, and plans.</p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4">
            <Link
              to="/deposit"
              className="btn-tactile flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-2xl bg-brand px-1 text-xs font-semibold whitespace-nowrap text-surface shadow-xs hover:bg-brand-deep sm:h-20 sm:text-sm"
            >
              <ArrowDownToLine className="size-5" /> Deposit
            </Link>
            <Link
              to="/withdrawal"
              className="btn-tactile flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-1 text-xs font-semibold whitespace-nowrap hover:border-brand/40 hover:bg-brand-mist/40 sm:h-20 sm:text-sm"
            >
              <ArrowUpFromLine className="size-5 text-brand" /> Withdraw
            </Link>
            <Link
              to="/auto-trade"
              className="btn-tactile flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-1 text-xs font-semibold whitespace-nowrap hover:border-brand/40 hover:bg-brand-mist/40 sm:h-20 sm:text-sm"
            >
              <Layers className="size-5 text-brand" /> Auto Trade
            </Link>
          </div>
        </article>
        <article className="card-surface rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Next Income / Reset</h2>
          <p className="text-xs text-slate sm:text-sm">
            {active ? "UTC daily cycle settlement timer" : "Start a plan to begin daily settlements"}
          </p>
          <Clock />
          {active ? (
            <button
              type="button"
              onClick={handleCollectDaily}
              className="btn-tactile mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold whitespace-nowrap text-surface shadow-xs hover:bg-brand-deep sm:w-auto"
            >
              <Zap className="size-4" /> Collect Daily Income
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
        <article className="card-surface min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-5">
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

      <div className="mt-3 grid gap-2 rounded-3xl bg-brand-mist p-3 sm:mt-4 sm:gap-3 sm:p-4 md:grid-cols-3">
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

function Balance({
  to,
  icon: Icon,
  label,
  fullLabel,
  value,
  badge,
}: {
  to: "/withdrawal" | "/deposit" | "/auto-trade";
  icon: typeof Wallet;
  label: string;
  fullLabel?: string;
  value: string;
  badge?: string;
}) {
  return (
    <Link
      to={to}
      className="card-surface card-interactive group flex min-h-18 items-center justify-between gap-2 rounded-3xl border border-line bg-surface p-3.5 sm:p-4"
    >
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs text-slate sm:text-sm">
          <Icon className="size-4 shrink-0 text-success" />
          {fullLabel ? (
            <>
              <span className="truncate sm:hidden">{label}</span>
              <span className="hidden sm:inline">{fullLabel}</span>
            </>
          ) : (
            <span className="truncate">{label}</span>
          )}
        </p>
        <p className="mt-1 flex items-center gap-2 text-lg font-semibold tabular-nums sm:text-xl">
          <span className="truncate">{value}</span>
          {badge ? (
            <span className={cn("shrink-0 text-xs font-semibold", badge === "Active" ? "text-success" : "text-slate")}>
              · {badge}
            </span>
          ) : null}
        </p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-slate transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand" />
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
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-4" /></span>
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

function Clock() {
  const [parts, setParts] = useState(["00", "00", "00"]);
  useEffect(() => {
    const tick = () => setParts(utcCountdown().split(":"));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const labels = ["Hrs", "Min", "Sec"];
  return (
    <div className="mt-4 flex gap-6" suppressHydrationWarning>
      {parts.map((part, index) => (
        <div key={labels[index]}>
          <p className="font-mono text-3xl font-semibold tabular-nums sm:text-4xl">{part}</p>
          <p className="text-xs text-slate">{labels[index]}</p>
        </div>
      ))}
    </div>
  );
}
