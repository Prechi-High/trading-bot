import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Bell,
  Eye,
  Flame,
  Layers3,
  LogOut,
  Trophy,
  WalletCards,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/desk/shell";
import { greeting, money, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/home")({ component: HomePage });

const CAROUSEL_SLIDES = [
  {
    title: <>Grow Your<br />Capital</>,
    body: <>Activate a trading plan and<br />let our bot trade for you 24/7.</>,
    image: "/ally-invest/icon-bot.svg",
    imageClass: "home-carousel-image--robot",
    position: "home-carousel-slide--grow",
  },
  {
    title: <>Refer &amp; Earn</>,
    body: <>Invite friends and<br />earn bonus rewards<br />instantly.</>,
    image: "https://images.rawpixel.com/image_png_social_square/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIzLTA4L2hpcHBvdW5pY29ybl9ibGVuZGVyXzNkX21vZGVsX29mX2dpZnRfYm94X3NpbXBsZV9jb2xvcl9hZXN0aGV0aV9lMTdhNzFmNy1mOGI0LTQzYTItYTIyMS03ODlkNzNkZmFlZjYucG5n.png",
    imageClass: "home-carousel-image--gift",
    position: "home-carousel-slide--refer",
  },
  {
    title: <>Earn Daily<br />Returns</>,
    body: <>Get consistent<br />earnings with<br />flexible trading plans.</>,
    image: "https://images.rawpixel.com/dark_image_png_800/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDI2LTAzL3NyLWltYWdlLTI0MDMyMDI2LWFtMTItcy0wNjctbW5jbXgwOHkucG5n.png",
    imageClass: "home-carousel-image--coins",
    position: "home-carousel-slide--returns",
  },
  {
    title: <>Track Your<br />Progress</>,
    body: <>See your growth,<br />earnings, and<br />next level in real time.</>,
    image: "https://images.rawpixel.com/dark_image_png_social_square/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDI1LTA2L3NyLWltYWdlLTAyMDYyNS1wYWEwNy1zLTI1NF8xLnBuZw.png",
    imageClass: "home-carousel-image--growth",
    position: "home-carousel-slide--progress",
  },
] as const;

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
  const [slide, setSlide] = useState(0);

  useEffect(() => { void loadLevels(); }, [loadLevels]);
  useEffect(() => { if (profile.email) void hydrateFromServer(profile.email); }, [hydrateFromServer, profile.email]);
  useEffect(() => {
    const id = window.setInterval(tickAccrual, 2000);
    return () => window.clearInterval(id);
  }, [tickAccrual]);

  useEffect(() => {
    const id = window.setInterval(() => setSlide((current) => (current + 1) % CAROUSEL_SLIDES.length), 5000);
    return () => window.clearInterval(id);
  }, []);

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

          <section
            className="home-hero-card"
            aria-label="Ally Invest highlights"
            onMouseEnter={() => undefined}
          >
            <div className="home-carousel-track" style={{ transform: `translate3d(-${slide * 100}%, 0, 0)` }}>
              {CAROUSEL_SLIDES.map((item, index) => (
                <article
                  key={item.position}
                  className={`home-carousel-slide ${item.position} ${index === slide ? "is-active" : ""}`}
                  aria-hidden={index !== slide}
                >
                  <div className="home-hero-copy">
                    <h1>{item.title}</h1>
                    <p>{item.body}</p>
                  </div>
                  <div className="home-hero-art" aria-hidden>
                    <img className={`home-carousel-image ${item.imageClass}`} src={item.image} alt="" />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="home-carousel-dots" aria-label="Hero slides">
            {CAROUSEL_SLIDES.map((item, index) => (
              <button
                key={item.position}
                type="button"
                className={index === slide ? "is-active" : ""}
                aria-label={`Show slide ${index + 1}`}
                aria-current={index === slide ? "true" : undefined}
                onClick={() => setSlide(index)}
              />
            ))}
          </div>

          <section className="home-stat-row">
            <div className="home-stat-card">
              <span className="home-stat-icon home-stat-icon--fire"><Flame /></span>
              <div><strong>{streak} Day Streak</strong><span>Keep it up!</span></div>
            </div>
            <div className="home-stat-card">
              <span className="home-stat-icon home-stat-icon--gold"><Trophy /></span>
              <div><strong>Today's Earn</strong><span>{money(todayEarn)}</span></div>
            </div>
          </section>

          <section className="home-balance-card">
            <img className="home-balance-wave" src="/ally-invest/glow-wave.svg" alt="" />
            <div className="home-balance-heading">
              <span>Total Balance <Eye /></span>
              <strong>{money(totalBalance)}</strong>
            </div>
            <div className="home-balance-split">
              <BalanceItem icon={<Layers3 />} label="Trading Balance" value={money(trading)} />
              <BalanceItem icon={<WalletCards />} label="Total Deposited" value={money(deposited)} />
            </div>
          </section>

          <section className="home-actions">
            <HomeAction to="/deposit" icon={<ArrowDownToLine />} label="Deposit" />
            <HomeAction to="/withdrawal" icon={<ArrowUpToLine />} label="Withdraw" />
            <HomeAction to="/auto-trade" icon={<Layers3 />} label="Trade" />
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

function BalanceItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className={`home-balance-item ${label === "Total Deposited" ? "home-balance-item--deposited" : ""}`}>
      <span className="home-balance-icon" aria-hidden="true">{icon}</span>
      <div><span>{label}</span><strong>{value}</strong></div>
    </div>
  );
}

function HomeAction({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="home-action">
      <span className="home-action__icon">{icon}</span>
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
