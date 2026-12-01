import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Bot, CalendarCheck, Gift, Layers, Plus, Star, Users, Wallet, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import {
  REFERRAL_GOAL,
  REFERRAL_REWARD_CENTS,
  greeting,
  levelById,
  money,
  rateLabel,
  signedMoney,
  utcCountdown,
  type LedgerEntry,
} from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/home")({
  component: HomePage,
});

function HomePage() {
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const referrals = useDesk((s) => s.referrals);
  const milestoneClaimed = useDesk((s) => s.milestoneClaimed);
  const checkedInDate = useDesk((s) => s.checkedInDate);
  const creditDay = useDesk((s) => s.creditDay);
  const checkIn = useDesk((s) => s.checkIn);

  const first = profile.name.split(" ")[0] || "Trader";
  const plan = cycle ? levelById(cycle.level).name : "No plan";
  const active = cycle?.status === "active";
  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = checkedInDate === todayKey;

  const { income24h, income7d, incomeTotal, sparkPoints } = useMemo(() => {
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

    const maxBucket = Math.max(1, ...buckets);
    const pts = buckets
      .map((val, idx) => {
        const x = 4 + (idx / 6) * 228;
        const y = val === 0 ? 58 : Math.round(56 - (val / maxBucket) * 44);
        return `${x},${y}`;
      })
      .join(" ");

    return { income24h: d1, income7d: d7, incomeTotal: total, sparkPoints: pts };
  }, [ledger]);

  const refGoalPct = Math.min(100, Math.round((referrals.length / REFERRAL_GOAL) * 100));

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

      <div className="mt-4 grid gap-3 sm:mt-5 sm:gap-4 xl:grid-cols-[1.6fr_0.7fr]">
        <article className="grid gap-4 rounded-3xl bg-gradient-to-br from-[#5b46f0] to-[#2d1bb8] p-4 text-surface sm:p-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="hidden items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium sm:inline-flex">
              <Bot className="size-3.5" /> AI Trading Automation
            </span>
            <div className="flex items-center justify-between gap-2 sm:block">
              <h2 className="text-xl font-semibold sm:mt-4 sm:text-3xl">{active ? "Automated Trading Active" : "Automated Trading Paused"}</h2>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 text-xs sm:hidden">
                <span className={active ? "size-2 rounded-full bg-emerald-300" : "size-2 rounded-full bg-white/50"} />
                {active ? "Running" : "Idle"}
              </span>
            </div>
            <p className="mt-1.5 max-w-xs text-xs text-white/80 sm:mt-2 sm:text-sm">
              {active
                ? `${plan} is running on ${money(cycle.amountCents)} at ${rateLabel(cycle.rateBps)} daily.`
                : "Deposit funds and activate a plan to start generating daily trading returns."}
            </p>
            <span className="mt-5 hidden items-center gap-2 rounded-full bg-black/20 px-3 py-1 text-sm sm:inline-flex">
              <span className={active ? "size-2 rounded-full bg-emerald-300" : "size-2 rounded-full bg-white/50"} />
              {active ? "Running" : "Idle"}
            </span>
          </div>
          <div className="rounded-2xl bg-white/95 p-3.5 text-ink sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold sm:text-base">Trading Performance</p>
                <p className="text-xs text-slate">Last 7 days</p>
              </div>
              <span className={active ? "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold tabular-nums text-success" : "rounded-full bg-paper px-2 py-1 text-xs font-semibold tabular-nums text-slate"}>
                {active ? `+${rateLabel(cycle.rateBps)}` : "0.00%"}
              </span>
            </div>
            <svg viewBox="0 0 240 70" className="mt-2 h-14 w-full text-brand sm:h-16" aria-hidden="true">
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={sparkPoints}
              />
            </svg>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs sm:text-sm">
              <p><span className="block text-[11px] text-slate sm:text-xs">24h Income</span><span className="font-semibold tabular-nums">{money(income24h)}</span></p>
              <p><span className="block text-[11px] text-slate sm:text-xs">7d Income</span><span className="font-semibold tabular-nums">{money(income7d)}</span></p>
              <p><span className="block text-[11px] text-slate sm:text-xs">Total Income</span><span className="font-semibold tabular-nums">{money(incomeTotal)}</span></p>
            </div>
          </div>
        </article>

        <Link to="/referral" className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><Users className="size-4 text-brand" /> Referral Milestone</h2>
            <span className="text-slate">›</span>
          </div>
          <p className="text-xs text-slate sm:text-sm">Invite friends and grow your earnings.</p>
          <p className="mt-3 text-xl font-semibold tabular-nums sm:mt-4 sm:text-2xl">
            {referrals.length} of {REFERRAL_GOAL} <span className="text-sm font-medium text-slate sm:text-base">referrals</span>
          </p>
          <div className="mt-2 h-2 rounded-full bg-brand-soft">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${refGoalPct}%` }} />
          </div>
          <p className="mt-3 flex items-center gap-2 rounded-2xl bg-brand-mist px-3 py-2 text-xs sm:mt-4 sm:text-sm">
            <Star className="size-4 shrink-0 text-brand" />{" "}
            {milestoneClaimed ? (
              <span className="font-semibold text-success">Milestone Bonus Claimed</span>
            ) : (
              <span>Next Reward <span className="font-semibold">{money(REFERRAL_REWARD_CENTS)} Bonus</span></span>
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
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Quick Actions</h2>
          <p className="text-xs text-slate sm:text-sm">Manage deposits, withdrawals, and plans.</p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4">
            <Link to="/deposit" className="flex min-h-18 flex-col items-center justify-center gap-1 rounded-2xl bg-brand px-1 text-xs font-semibold whitespace-nowrap text-surface sm:h-20 sm:text-sm">
              <ArrowDownToLine className="size-5" /> Deposit
            </Link>
            <Link to="/withdrawal" className="flex min-h-18 flex-col items-center justify-center gap-1 rounded-2xl border border-line px-1 text-xs font-semibold whitespace-nowrap sm:h-20 sm:text-sm">
              <ArrowUpFromLine className="size-5" /> Withdraw
            </Link>
            <Link to="/auto-trade" className="flex min-h-18 flex-col items-center justify-center gap-1 rounded-2xl border border-line px-1 text-xs font-semibold whitespace-nowrap sm:h-20 sm:text-sm">
              <Layers className="size-5" /> Auto Trade
            </Link>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Next Income / Reset</h2>
          <p className="text-xs text-slate sm:text-sm">
            {active ? "UTC daily cycle settlement timer" : "Start a plan to begin daily settlements"}
          </p>
          <Clock />
          {active ? (
            <button
              type="button"
              onClick={handleCollectDaily}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold whitespace-nowrap text-surface sm:w-auto"
            >
              <Zap className="size-4" /> Collect Daily Income
            </button>
          ) : (
            <Link to="/auto-trade" className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand px-4 text-sm font-semibold whitespace-nowrap text-brand sm:w-auto">
              Choose a Plan →
            </Link>
          )}
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent Activity</h2>
            <Link to="/transactions" className="text-sm font-semibold whitespace-nowrap text-brand">View All →</Link>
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
    <Link to={to} className="flex min-h-18 items-center justify-between gap-2 rounded-3xl border border-line bg-surface p-3.5 sm:p-4">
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
            <span className={badge === "Active" ? "shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success" : "shrink-0 rounded-full bg-paper px-2 py-0.5 text-xs font-semibold text-slate"}>
              {badge}
            </span>
          ) : null}
        </p>
      </div>
      <span className="shrink-0 text-slate">›</span>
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
    <li className="flex items-center gap-3">
      <span className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block truncate text-xs text-slate">{entry.source} · {when}</span>
      </span>
      <span className={good ? "font-semibold text-success" : "font-semibold"}>{value}</span>
    </li>
  );
}

function FooterLink({ icon: Icon, title, text, to, onClick }: { icon: typeof Users; title: string; text: string; to?: "/support" | "/tasks"; onClick?: () => void }) {
  const body = (
    <>
      <Icon className="size-5 text-brand" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-slate">{text}</span>
      </span>
      <span className="flex size-8 items-center justify-center rounded-full bg-surface text-slate">›</span>
    </>
  );
  if (to) return <Link to={to} className="flex items-center gap-3 rounded-2xl p-2">{body}</Link>;
  return <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl p-2 text-left">{body}</button>;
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
          <p className="font-display text-4xl font-semibold tabular-nums">{part}</p>
          <p className="text-xs text-slate">{labels[index]}</p>
        </div>
      ))}
    </div>
  );
}
