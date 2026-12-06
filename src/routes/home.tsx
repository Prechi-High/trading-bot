import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, LogOut } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Shell } from "@/components/desk/shell";
import { greeting, money, rateLabel, type Level } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/home")({ component: HomePage });

function HomePage() {
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const accrual = useDesk((s) => s.accrualCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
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

  const activeLevel = cycle
    ? activeLevels.find((level) => level.id === cycle.level) || null
    : null;

  const totalBalance = Math.max(0, withdrawable + trading + accrual);
  const deposited = ledger
    .filter((entry) => entry.kind === "deposit" && entry.status === "completed")
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayEarn = ledger
    .filter((entry) => entry.kind === "income" && entry.status === "completed" && entry.createdAt.slice(0, 10) === todayKey)
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0) + Math.max(0, accrual);

  const streak = deriveStreak(ledger);
  const completedDays = cycle && activeLevel
    ? Math.max(0, activeLevel.durationDays - cycle.daysLeft)
    : 0;
  const tradeProgress = cycle && activeLevel
    ? Math.min(100, Math.round((completedDays / Math.max(1, activeLevel.durationDays)) * 100))
    : 0;

  const firstName = profile.name?.trim().split(/\s+/)[0] || "Trader";
  const initials = profile.name?.trim()
    ? profile.name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()
    : "TR";

  return (
    <Shell>
      <div className="home-screen">
        <div className="home-screen__glow home-screen__glow--one" aria-hidden />
        <div className="home-screen__glow home-screen__glow--two" aria-hidden />

        <header className="home-header">
          <img src="/ally-invest/ally-invest-logo.svg" alt="Ally Invest" className="home-header__logo" />
          <div className="home-header__actions">
            <Link to="/transactions" className="home-round-button" aria-label="Notifications"><Bell /></Link>
            <Link to="/account" className="home-avatar">{initials}</Link>
            <Link to="/account" className="home-round-button" aria-label="Account"><LogOut /></Link>
          </div>
        </header>

        <main className="home-content">
          <p className="home-greeting">{greeting()}, {firstName} <span>👋</span></p>

          <section className="home-hero-card">
            <div className="home-hero-copy">
              <h1>Grow Your<br />Capital</h1>
              <p>Activate a trading plan and<br />let our bot trade for you 24/7.</p>
            </div>
            <div className="home-hero-art" aria-hidden>
              <img className="home-hero-bot" src="/ally-invest/icon-bot.svg" alt="" />
              <img className="home-hero-chart" src="/ally-invest/chart-bars.svg" alt="" />
            </div>
          </section>

          <div className="home-carousel-dots" aria-hidden>
            <span className="is-active" /><span /><span /><span />
          </div>

          <section className="home-stat-row">
            <div className="home-stat-card">
              <img src="/ally-invest/fire-premium.svg" alt="" />
              <div><strong>{streak} Day Streak</strong><span>Keep it up!</span></div>
            </div>
            <div className="home-stat-card">
              <img src="/ally-invest/trophy-premium.svg" alt="" />
              <div><strong>Today's Earn</strong><span>{money(todayEarn)}</span></div>
            </div>
          </section>

          <section className="home-balance-card">
            <img className="home-balance-wave" src="/ally-invest/glow-wave.svg" alt="" />
            <div className="home-balance-heading">
              <span>Total Balance <b>◉</b></span>
              <strong>{money(totalBalance)}</strong>
            </div>
            <div className="home-balance-split">
              <BalanceItem icon="/ally-invest/icon-layers.svg" label="Trading Balance" value={money(trading)} />
              <BalanceItem icon="/ally-invest/icon-wallet.svg" label="Total Deposited" value={money(deposited)} />
            </div>
          </section>

          <section className="home-actions">
            <HomeAction to="/deposit" icon="/ally-invest/icon-deposit.svg" label="Deposit" />
            <HomeAction to="/withdrawal" icon="/ally-invest/icon-withdraw.svg" label="Withdraw" />
            <HomeAction to="/auto-trade" icon="/ally-invest/icon-trade.svg" label="Trade" />
          </section>

          <section className="home-active-card">
            <div className="home-active-heading">
              <h2>Your Active Trade</h2>
              <span className={cycle?.status === "active" ? "is-live" : "is-idle"}>
                {cycle?.status === "active" ? "LIVE" : "IDLE"}
              </span>
            </div>

            {cycle?.status === "active" && activeLevel ? (
              <>
                <div className="home-trade-summary">
                  <img src="/ally-invest/icon-bot.svg" alt="" />
                  <div className="home-trade-info">
                    <strong>{activeLevel.tier || activeLevel.name}</strong>
                    <div>
                      <b>{money(cycle.amountCents)}</b>
                      <em>+</em>
                      <b>{rateLabel(cycle.rateBps)}</b>
                      <em>•</em>
                      <b>Day {completedDays}/{activeLevel.durationDays}</b>
                    </div>
                  </div>
                </div>
                <div className="home-trade-progress"><span style={{ width: `${tradeProgress}%` }} /></div>
                <div className="home-trade-earnings">Earnings: <b>{money(accrual)}</b> <span>({tradeProgress}%)</span><span className="home-chevron">›</span></div>
              </>
            ) : (
              <Link to="/auto-trade" className="home-empty-trade">
                <img src="/ally-invest/icon-bot.svg" alt="" />
                <span>Choose a trading plan to start</span><b>›</b>
              </Link>
            )}
          </section>
        </main>
      </div>
    </Shell>
  );
}

function BalanceItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="home-balance-item">
      <img src={icon} alt="" />
      <div><span>{label}</span><strong>{value}</strong></div>
    </div>
  );
}

function HomeAction({ to, icon, label }: { to: string; icon: string; label: string }) {
  return (
    <Link to={to} className="home-action">
      <img src={icon} alt="" />
      <strong>{label}</strong>
    </Link>
  );
}

function deriveStreak(ledger: { kind: string; status: string; createdAt: string }[]) {
  const dates = new Set(
    ledger
      .filter((entry) => entry.status === "completed" && (entry.kind === "income" || entry.kind === "deposit"))
      .map((entry) => entry.createdAt.slice(0, 10)),
  );
  let count = 0;
  const cursor = new Date();
  while (count < 30) {
    const key = cursor.toISOString().slice(0, 10);
    if (!dates.has(key)) break;
    count += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return count;
}
