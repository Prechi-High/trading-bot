import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Check, ChevronRight, Eye, LogOut, Sparkles, Target, TrendingUp } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Shell } from "@/components/desk/shell";
import { dailyIncome, greeting, money, rangeLabel, rateLabel, type Cycle, type Level } from "@/lib/desk/model";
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
  const bonusTradeClaimed = useDesk((s) => s.bonusTradeClaimed);
  const levels = useDesk((s) => s.levels);
  const loadLevels = useDesk((s) => s.loadLevels);
  const hydrateFromServer = useDesk((s) => s.hydrateFromServer);
  const tickAccrual = useDesk((s) => s.tickAccrual);

  useEffect(() => { void loadLevels(); }, [loadLevels]);
  useEffect(() => { if (profile.email) void hydrateFromServer(profile.email); }, [hydrateFromServer, profile.email]);
  useEffect(() => {
    const id = window.setInterval(tickAccrual, 2000);
    return () => window.clearInterval(id);
  }, [tickAccrual]);

  const activeLevels = useMemo(
    () => levels.filter((level) => level.status !== "Inactive").sort((a, b) => a.id - b.id),
    [levels],
  );

  const totalBalance = Math.max(0, withdrawable + trading + accrual);
  const deposited = ledger
    .filter((entry) => entry.kind === "deposit" && entry.status === "completed")
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

  const today = new Date();
  const todayKey = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
  const todayIncome = ledger
    .filter((entry) => entry.kind === "income" && entry.status === "completed" && entry.createdAt.slice(0, 10) === todayKey)
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0) + Math.max(0, accrual);

  const activeLevel = cycle ? activeLevels.find((level) => level.id === cycle.level) || null : null;
  const completedDays = cycle && activeLevel ? Math.max(0, activeLevel.durationDays - cycle.daysLeft) : 0;
  const tradeProgress = cycle && activeLevel
    ? Math.min(100, Math.round((completedDays / Math.max(1, activeLevel.durationDays)) * 100))
    : 0;

  const nextLevel = activeLevels.find((level) => level.id > (cycle ? cycle.level : unlockedThrough)) || null;
  const nextTarget = nextLevel ? nextLevel.minCents : (activeLevel ? (activeLevel.maxCents || 0) : 0);
  const journeyProgress = nextTarget > 0
    ? Math.min(100, Math.round((trading / nextTarget) * 100))
    : (cycle ? tradeProgress : 0);

  const missionState = [
    checkedInDate === todayKey,
    cycle?.status === "active",
    referrals.some((referral) => referral.status === "active"),
  ];

  const streakDays = deriveStreak(ledger);
  const leaderboard = buildLeaderboard(profile.name || "Trader", totalBalance, referrals);
  const performanceBars = buildPerformanceBars({
    totalBalance,
    trading,
    todayIncome,
    progress: tradeProgress || journeyProgress,
    duration: activeLevel?.durationDays || 0,
  });

  return (
    <Shell>
      <div className="ally-home min-h-screen overflow-hidden text-white">
        <HomeTopBar name={profile.name} />

        <div className="ally-home__ambient" aria-hidden="true">
          <span className="ambient ambient-a" />
          <span className="ambient ambient-b" />
          <span className="ambient ambient-c" />
          <span className="ambient ambient-d" />
          <span className="ambient-grid" />
        </div>

        <main className="ally-home__content">
          <div className="ally-home__columns">
            <section className="ally-column">
              <JourneySection
                name={profile.name}
                totalBalance={totalBalance}
                trading={trading}
                deposited={deposited}
                todayIncome={todayIncome}
                journeyProgress={journeyProgress}
                nextLevel={nextLevel}
                nextTarget={nextTarget}
                activeLevel={activeLevel}
                streakDays={streakDays}
              />
              <QuickActions />
              <ActiveTrade cycle={cycle} activeLevel={activeLevel} accrual={accrual} completedDays={completedDays} tradeProgress={tradeProgress} />
            </section>

            <section className="ally-column">
              <TradingLevels levels={activeLevels} cycle={cycle} trading={trading} unlockedThrough={unlockedThrough} />
              <StarterBonus level={activeLevels[0]} claimed={Boolean(bonusTradeClaimed)} />
            </section>

            <section className="ally-column">
              <Performance cycle={cycle} activeLevel={activeLevel} todayIncome={todayIncome} bars={performanceBars} />
              <Missions state={missionState} cycle={cycle} activeLevel={activeLevel} referrals={referrals} referralConfig={referralConfig} />
              <Leaderboard entries={leaderboard} />
            </section>
          </div>
          <JourneyFlow />
        </main>
      </div>
    </Shell>
  );
}

function HomeTopBar({ name }: { name: string }) {
  const first = name.trim().split(" ")[0] || "Trader";
  const initials = name.trim()
    ? name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
    : "TR";

  return (
    <header className="ally-home__topbar">
      <div className="ally-home__brand">
        <img src="/ally-invest/ally-invest-logo.svg" alt="Ally Invest" className="ally-home__logo" />
        <span className="ally-home__divider" />
        <div>
          <p className="ally-home__eyebrow">Home Screen</p>
          <h1>Complete Flow &amp; Key Sections</h1>
        </div>
      </div>

      <nav className="ally-home__journey-nav" aria-label="Trading journey">
        <Link to="/auto-trade"><span>◎</span> Trade</Link>
        <span className="nav-dot">•</span>
        <Link to="/income">Earn</Link>
        <span className="nav-dot">•</span>
        <Link to="/income">Progress</Link>
        <span className="nav-dot">•</span>
        <Link to="/withdrawal">Withdraw</Link>
      </nav>

      <div className="ally-home__user-actions">
        <Link to="/transactions" className="home-icon-button" aria-label="Activity"><Bell className="size-4" /></Link>
        <Link to="/account" className="home-avatar" title={first}>{initials}</Link>
        <Link to="/account" className="home-icon-button" aria-label="Profile"><LogOut className="size-4 rotate-180" /></Link>
      </div>
    </header>
  );
}

function JourneySection(props: {
  name: string;
  totalBalance: number;
  trading: number;
  deposited: number;
  todayIncome: number;
  journeyProgress: number;
  nextLevel: Level | null;
  nextTarget: number;
  activeLevel: Level | null;
  streakDays: number;
}) {
  return (
    <section className="glass-card glass-card--hero">
      <div className="section-atmosphere section-atmosphere--hero" />
      <div className="hero-copy">
        <p className="greeting">{greeting()}, {firstName(props.name)} <span className="wave">👋</span></p>
        <h2>Your Trading Journey</h2>
        <p className="hero-subtitle">Grow your capital, complete levels, earn daily and withdraw anytime.</p>
      </div>

      <img src="/ally-invest/progress-arrow.svg" alt="" aria-hidden className="hero-growth-art" />

      <div className="journey-progress-row">
        <ProgressRing value={props.journeyProgress} activeLevel={props.activeLevel} />
        <div className="next-level">
          <p className="muted-label">Next Level</p>
          <h3>{props.nextLevel ? (Math.max(0, 100 - props.journeyProgress) + "% to Level " + (props.nextLevel.id + 1)) : "Journey complete"}</h3>
          <div className="glow-progress"><span style={{ width: props.journeyProgress + "%" }} /></div>
          <div className="next-level-meta">
            <span>{money(props.trading)} / {money(props.nextTarget)}</span>
            <ChevronRight className="size-4" />
          </div>
        </div>
      </div>

      <div className="mini-stats">
        <div className="mini-stat glass-subcard">
          <img src="/ally-invest/fire-premium.svg" alt="" />
          <div><strong>{props.streakDays} Day Streak</strong><span>{props.streakDays > 0 ? "Keep it up!" : "Check in to start"}</span></div>
        </div>
        <div className="mini-stat glass-subcard">
          <img src="/ally-invest/trophy-premium.svg" alt="" />
          <div><strong>Today's Earn</strong><span>{money(props.todayIncome)}</span></div>
        </div>
      </div>

      <div className="balance-card">
        <div className="balance-wave" aria-hidden="true"><img src="/ally-invest/glow-wave.svg" alt="" /></div>
        <div className="balance-top">
          <div><p><Eye className="size-4" /> Total Balance</p><strong>{money(props.totalBalance)}</strong></div>
          <Sparkles className="size-5 balance-sparkle" />
        </div>
        <div className="balance-split">
          <BalanceMetric icon="/ally-invest/icon-layers.svg" label="Trading Balance" value={money(props.trading)} />
          <BalanceMetric icon="/ally-invest/icon-wallet.svg" label="Total Deposited" value={money(props.deposited)} />
        </div>
      </div>
    </section>
  );
}

function ProgressRing({ value, activeLevel }: { value: number; activeLevel: Level | null }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className="progress-ring" style={{ background: "conic-gradient(#58f5dd " + safe + "%, rgba(255,255,255,.08) 0)" }}>
      <div className="progress-ring__inner">
        <img src="/ally-invest/icon-crown.svg" alt="" />
        <strong>Level {activeLevel ? activeLevel.id + 1 : 1}</strong>
        <span>{Math.round(safe)}%</span>
      </div>
    </div>
  );
}

function BalanceMetric({ icon, label, value }: { icon: string; label: string; value: string }) {
  return <div className="balance-metric"><img src={icon} alt="" /><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function QuickActions() {
  return (
    <section className="quick-actions glass-card">
      <QuickAction to="/deposit" icon="/ally-invest/icon-deposit.svg" title="Deposit" subtitle="Add funds instantly" />
      <QuickAction to="/withdrawal" icon="/ally-invest/icon-withdraw.svg" title="Withdraw" subtitle="Cash out your earnings" />
      <QuickAction to="/auto-trade" icon="/ally-invest/icon-trade.svg" title="Trade" subtitle="Choose or manage a plan" />
    </section>
  );
}

function QuickAction({ to, icon, title, subtitle }: { to: string; icon: string; title: string; subtitle: string }) {
  return <Link to={to} className="quick-action"><span className="quick-action__icon"><img src={icon} alt="" /></span><span className="quick-action__copy"><strong>{title}</strong><small>{subtitle}</small></span></Link>;
}

function ActiveTrade(props: {
  cycle: Cycle | null;
  activeLevel: Level | null;
  accrual: number;
  completedDays: number;
  tradeProgress: number;
}) {
  return (
    <section className="glass-card active-trade-card">
      <div className="card-heading">
        <div><h3>Your Active Trade</h3><p>{props.activeLevel?.tier || props.activeLevel?.name || "No active plan"}</p></div>
        <span className={cn("status-pill", props.cycle?.status === "active" ? "status-pill--live" : "status-pill--idle")}>{props.cycle?.status === "active" ? "LIVE" : "IDLE"}</span>
      </div>

      {props.cycle?.status === "active" && props.activeLevel ? (
        <>
          <div className="trade-inline-metrics">
            <div><span>Capital</span><strong>{money(props.cycle.amountCents)}</strong></div>
            <div><span>Rate</span><strong>{rateLabel(props.cycle.rateBps)}</strong></div>
            <div><span>Day</span><strong>{props.completedDays}/{props.activeLevel.durationDays}</strong></div>
          </div>
          <div className="trade-progress"><span style={{ width: props.tradeProgress + "%" }} /></div>
          <div className="trade-footer"><span>Earnings</span><strong>{money(props.accrual)}</strong></div>
        </>
      ) : (
        <Link to="/auto-trade" className="empty-trade"><span>Choose a plan to start trading</span><ChevronRight className="size-4" /></Link>
      )}
    </section>
  );
}

function TradingLevels(props: { levels: Level[]; cycle: Cycle | null; trading: number; unlockedThrough: number }) {
  return (
    <section className="levels-section">
      <div className="section-title-row">
        <div><h2>Trading Levels</h2><p>Choose a plan and grow your earnings.</p></div>
        <Link to="/auto-trade">View All →</Link>
      </div>
      <div className="levels-stack">
        {props.levels.slice(0, 3).map((level, index) => (
          <PlanCard key={level.id} level={level} index={index} cycle={props.cycle} trading={props.trading} unlockedThrough={props.unlockedThrough} />
        ))}
      </div>
      <div className="level-dots" aria-hidden="true"><span className="active" /><span /><span /></div>
    </section>
  );
}

function PlanCard(props: { level: Level; index: number; cycle: Cycle | null; trading: number; unlockedThrough: number }) {
  const active = props.cycle?.status === "active" && props.cycle.level === props.level.id;
  const eligible = props.level.id === 0 || props.level.id <= props.unlockedThrough || props.trading >= props.level.minCents;
  const icons = ["/ally-invest/icon-crown.svg", "/ally-invest/icon-income.svg", "/ally-invest/icon-bolt.svg"];

  return (
    <article className={cn("plan-glass-card", active && "plan-glass-card--active")}>
      <div className="plan-card-glow" />
      {props.index === 0 ? <span className="popular-badge">Popular</span> : null}
      <div className="plan-card-top">
        <span className="plan-icon"><img src={icons[props.index] || icons[0]} alt="" /></span>
        <div><strong>Level {props.level.id + 1}</strong><span>{props.level.tier || props.level.name}</span></div>
        {active ? <em>LIVE</em> : null}
      </div>
      <div className="plan-metrics">
        <PlanMetric value={rateLabel(props.level.rateBps)} label="Daily Rate" />
        <PlanMetric value={props.level.durationDays + " Days"} label="Duration" />
        <PlanMetric value={rangeLabel(props.level).replace(" (", " · ").replace(")", "")} label="Deposit Range" />
      </div>
      <Link to="/activate" search={{ level: props.level.id }} className={cn("plan-button", !eligible && "plan-button--locked")}>
        {active ? "Active Plan" : eligible ? "Activate Plan →" : "Unlock with higher deposit"}
      </Link>
    </article>
  );
}

function PlanMetric({ value, label }: { value: string; label: string }) {
  return <div><strong>{value}</strong><span>{label}</span></div>;
}

function StarterBonus({ level, claimed }: { level?: Level; claimed: boolean }) {
  const amount = level?.bonusGiftCents || 0;
  return (
    <section className="starter-bonus glass-card">
      <div className="starter-bonus__light" />
      <img src="/ally-invest/starter-gift.svg" alt="Starter bonus gift" className="starter-gift" />
      <div className="starter-copy">
        <p className="eyebrow">FIRST TRADE REWARD</p>
        <h3>Starter Bonus</h3>
        <p>{amount > 0 ? "Activate your first bot trade with a " + money(amount) + " bonus." : "Activate your first bot trade and unlock your starter reward."}</p>
        <Link to="/auto-trade" className="mint-button">{claimed ? "View My Trade →" : "Claim & Trade Now →"}</Link>
      </div>
    </section>
  );
}

function Performance(props: { cycle: Cycle | null; activeLevel: Level | null; todayIncome: number; bars: number[] }) {
  const durationDay = props.cycle && props.activeLevel ? Math.max(0, props.activeLevel.durationDays - props.cycle.daysLeft) : 0;
  return (
    <section className="glass-card performance-card">
      <div className="card-heading">
        <div><h2>Performance Summary</h2><p>Track your live earnings and plan progress.</p></div>
        <span className="active-trade-badge">{props.cycle?.status === "active" ? "Active Trade" : "Ready"}</span>
      </div>
      <div className="performance-chart" aria-label="Performance trend">
        {props.bars.map((height, index) => <span key={index} style={{ height: height + "%", animationDelay: index * 55 + "ms" }} />)}
      </div>
      <div className="performance-metrics">
        <Metric value={money(props.todayIncome)} label="Total Earnings" />
        <Metric value={props.cycle ? rateLabel(props.cycle.rateBps) : "—"} label="Return Rate" />
        <Metric value={props.cycle && props.activeLevel ? "Day " + durationDay + "/" + props.activeLevel.durationDays : "—"} label="Trade Duration" />
      </div>
    </section>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return <div><strong>{value}</strong><span>{label}</span></div>;
}

function Missions(props: {
  state: boolean[];
  cycle: Cycle | null;
  activeLevel: Level | null;
  referrals: { status: string }[];
  referralConfig: { rewardType: string; rewardValue: number };
}) {
  const daily = props.cycle ? dailyIncome(props.cycle.amountCents, props.cycle.rateBps) : 0;
  const reward = props.referralConfig.rewardType === "percentage"
    ? "+" + props.referralConfig.rewardValue + "%"
    : "+$" + Number(props.referralConfig.rewardValue || 0).toFixed(0);

  const rows = [
    { title: "Daily Check-In", desc: props.state[0] ? "Today's reward has been claimed." : "Claim your daily reward.", done: props.state[0], value: daily > 0 ? "+" + money(daily) : "Ready" },
    { title: "Keep an Active Trade", desc: props.state[1] && props.activeLevel ? "Maintain " + (props.activeLevel.tier || props.activeLevel.name) + "." : "Activate a plan to unlock.", done: props.state[1], value: props.state[1] ? "+20 pts" : "Locked" },
    { title: "Refer a Friend", desc: props.referrals.length ? props.referrals.length + " referral" + (props.referrals.length === 1 ? "" : "s") + " in your network." : "Invite a friend to earn a bonus.", done: props.state[2], value: reward },
  ];

  return (
    <section className="missions-card">
      <div className="missions-heading">
        <div className="mission-title"><span className="mission-icon"><Target className="size-4" /></span><h3>Today's Missions</h3></div>
        <span>{props.state.filter(Boolean).length}/3 Complete</span>
      </div>
      <div className="mission-list">
        {rows.map((row) => (
          <div key={row.title} className="mission-row">
            <span className={cn("mission-check", row.done && "mission-check--done")}>{row.done ? <Check className="size-4" /> : null}</span>
            <div><strong>{row.title}</strong><small>{row.desc}</small></div>
            <b>{row.value}</b>
          </div>
        ))}
      </div>
    </section>
  );
}

function Leaderboard({ entries }: { entries: Array<{ name: string; value: number; mine: boolean }> }) {
  return (
    <section className="leaderboard-card glass-card">
      <div className="leaderboard-wave" />
      <div className="leaderboard-heading">
        <div><h3><img src="/ally-invest/trophy-premium.svg" alt="" />Leaderboard</h3><p>Top Traders This Week</p></div>
      </div>
      <div className="podium">
        {entries.map((entry, index) => {
          const rank = index + 1;
          return (
            <div key={entry.name + "-" + rank} className={cn("podium-item", rank === 1 && "podium-item--winner")}>
              <div className={cn("rank-medal", "rank-" + rank)}>{rank}</div>
              <div className="avatar-wrap"><img src={"/ally-invest/avatar" + Math.min(rank, 3) + ".jpg"} alt="" /></div>
              <strong>{entry.mine ? "You" : entry.name}</strong>
              <span>{money(entry.value)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function JourneyFlow() {
  const steps = [
    { label: "Deposit", sub: "Add funds", icon: "/ally-invest/icon-deposit.svg", to: "/deposit" },
    { label: "Activate Plan", sub: "Choose level", icon: "/ally-invest/icon-layers.svg", to: "/auto-trade" },
    { label: "Earn Daily", sub: "Grow daily", icon: "/ally-invest/icon-income.svg", to: "/income" },
    { label: "Withdraw Anytime", sub: "Cash out", icon: "/ally-invest/icon-wallet.svg", to: "/withdrawal" },
  ];

  return (
    <section className="journey-flow glass-card">
      <div className="journey-flow__heading">
        <div><p className="eyebrow">YOUR PATH</p><h3>Your Journey Flow</h3></div>
        <TrendingUp className="size-5" />
      </div>
      <div className="journey-flow__steps">
        {steps.map((step, index) => (
          <div className="journey-step-wrap" key={step.label}>
            <Link to={step.to} className="journey-step"><span><img src={step.icon} alt="" /></span><strong>{step.label}</strong><small>{step.sub}</small></Link>
            {index < steps.length - 1 ? <div className="journey-arrow">→</div> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function buildLeaderboard(name: string, balance: number, referrals: Array<{ name: string; status: string; activatedLevelCents?: number; depositCents?: number }>) {
  return [
    { name, value: balance, mine: true },
    ...referrals
      .filter((referral) => referral.status === "active")
      .map((referral) => ({ name: referral.name, value: referral.activatedLevelCents || referral.depositCents || 0, mine: false })),
  ].sort((a, b) => b.value - a.value).slice(0, 3);
}

function buildPerformanceBars(input: { totalBalance: number; trading: number; todayIncome: number; progress: number; duration: number }) {
  const values = [
    input.trading,
    input.trading * 1.08,
    input.todayIncome,
    input.totalBalance * 0.18,
    input.totalBalance * 0.31,
    input.totalBalance * 0.47,
    input.progress * 100,
    input.duration * 10,
  ];
  const peak = Math.max(1, ...values);
  return values.map((value, index) => Math.max(14, Math.min(100, Math.round((Math.abs(value) / peak) * 100) + index * 2)));
}

function deriveStreak(ledger: Array<{ kind: string; status: string; createdAt: string }>) {
  const earningDays = new Set(
    ledger
      .filter((entry) => entry.kind === "income" && entry.status === "completed")
      .map((entry) => entry.createdAt.slice(0, 10)),
  );
  if (!earningDays.size) return 0;
  let streak = 0;
  const cursor = new Date();
  for (;;) {
    const key = [cursor.getFullYear(), String(cursor.getMonth() + 1).padStart(2, "0"), String(cursor.getDate()).padStart(2, "0")].join("-");
    if (!earningDays.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "Trader";
}
