import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Bell,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Eye,
  Gift,
  X,
  Layers3,
  LogOut,
  Trophy,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/desk/shell";
import { dailyIncome, greeting, money, rateLabel } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/home")({ component: HomePage });


const ACTIVE_TRADE_STYLES = \`
.home-active-card{position:relative;overflow:hidden}
.home-active-card:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 8% 15%,rgba(75,255,225,.12),transparent 32%),radial-gradient(circle at 95% 88%,rgba(41,151,255,.08),transparent 30%)}
.home-live-trade-visual{position:relative;display:flex;align-items:center;gap:14px;min-height:108px;margin-top:14px;padding:16px;overflow:hidden;border:1px solid rgba(91,255,229,.24);border-radius:20px;background:linear-gradient(135deg,#062f2d 0%,#064b47 48%,#073a52 100%);box-shadow:inset 0 1px rgba(255,255,255,.10),inset 0 -20px 40px rgba(0,0,0,.16),0 12px 32px rgba(0,0,0,.20)}
.home-live-trade-visual:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(115,255,233,.14) 50%,transparent 65%);transform:translateX(-120%);animation:trade-live-scan 3.2s ease-in-out infinite}
.home-live-trade-grid{position:absolute;inset:-30%;opacity:.22;background-image:linear-gradient(rgba(111,255,233,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(111,255,233,.12) 1px,transparent 1px);background-size:24px 24px;transform:perspective(160px) rotateX(62deg) translateY(18px);transform-origin:center bottom}
.home-live-trade-core{position:relative;z-index:3;display:grid;place-items:center;width:68px;height:68px;flex:0 0 68px}
.home-live-trade-core-ring{position:absolute;width:64px;height:64px;border:1px solid rgba(92,255,229,.34);border-radius:50%;box-shadow:0 0 28px rgba(41,255,221,.18);animation:trade-core-pulse 2.4s ease-in-out infinite}
.home-live-trade-core:before,.home-live-trade-core:after{content:"";position:absolute;border-radius:50%;border:1px solid rgba(92,255,229,.12)}
.home-live-trade-core:before{inset:5px;animation:trade-core-spin 7s linear infinite}
.home-live-trade-core:after{inset:-5px;border-style:dashed;animation:trade-core-spin 10s linear infinite reverse}
.home-live-trade-bot{position:relative;z-index:4;width:42px;height:42px;padding:6px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#8affef,#12a89a 58%,#075f5b);filter:drop-shadow(0 0 16px rgba(53,255,229,.55));animation:trade-bot-float 2.8s ease-in-out infinite}
.home-live-trade-orbit{position:absolute;z-index:2;left:17px;top:20px;width:66px;height:66px;border:1px solid rgba(95,255,235,.16);border-radius:50%;animation:trade-orbit 6s linear infinite}
.home-live-trade-orbit span{position:absolute;width:5px;height:5px;border-radius:50%;background:#76ffe9;box-shadow:0 0 10px rgba(95,255,235,.95)}
.home-live-trade-orbit span:nth-child(1){top:-3px;left:29px}.home-live-trade-orbit span:nth-child(2){right:-2px;top:29px}.home-live-trade-orbit span:nth-child(3){bottom:2px;left:10px}
.home-live-trade-signal{position:relative;z-index:4;display:flex;min-width:0;flex:1;flex-direction:column}
.home-live-trade-status{display:flex;align-items:center;gap:6px;font-size:8px;font-weight:900;letter-spacing:.10em;color:#a7fff2}
.home-live-trade-signal strong{margin-top:5px;font-size:15px;line-height:1.15;font-weight:900;color:#fff}
.home-live-trade-signal small{max-width:190px;margin-top:5px;font-size:9px;line-height:1.35;color:rgba(234,255,251,.62)}
.home-live-trade-dot{width:6px;height:6px;border-radius:50%;background:#c5ff55;box-shadow:0 0 0 0 rgba(197,255,85,.6);animation:trade-live-pulse 1.6s infinite}
.home-live-trade-wave{position:absolute;right:13px;bottom:12px;z-index:3;display:flex;align-items:end;gap:3px;height:28px;opacity:.7}
.home-live-trade-wave i{display:block;width:3px;border-radius:5px;background:#55f8df;animation:trade-wave 1.1s ease-in-out infinite}
.home-live-trade-wave i:nth-child(1){height:8px}.home-live-trade-wave i:nth-child(2){height:18px;animation-delay:.12s}.home-live-trade-wave i:nth-child(3){height:12px;animation-delay:.22s}.home-live-trade-wave i:nth-child(4){height:24px;animation-delay:.32s}.home-live-trade-wave i:nth-child(5){height:15px;animation-delay:.42s}.home-live-trade-wave i:nth-child(6){height:22px;animation-delay:.52s}.home-live-trade-wave i:nth-child(7){height:10px;animation-delay:.62s}
.home-trade-level-head{position:relative;z-index:2;display:flex;align-items:end;justify-content:space-between;gap:12px;margin-top:16px}
.home-trade-level-head>div{display:flex;min-width:0;flex-direction:column}
.home-trade-label{font-size:8px!important;letter-spacing:.16em;font-weight:900;color:#55f8df!important}
.home-trade-level-head strong{margin-top:3px;font-size:19px;line-height:1;font-weight:950;color:#fff}
.home-trade-day-badge{display:flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid rgba(95,255,235,.18);border-radius:999px;background:rgba(95,255,235,.08);font-size:9px!important;font-weight:900;color:#d7fff9!important;white-space:nowrap}
.home-trade-day-badge:before{content:"";width:5px;height:5px;border-radius:50%;background:#bfff4f;box-shadow:0 0 8px #bfff4f}
.home-trade-day-badge span{font-size:7px;letter-spacing:.08em;color:#63f6df}
.home-trade-metrics{position:relative;z-index:2;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}
.home-trade-metric{position:relative;min-width:0;padding:11px 12px;border:1px solid rgba(255,255,255,.07);border-radius:15px;background:linear-gradient(145deg,rgba(255,255,255,.055),rgba(0,22,25,.30));box-shadow:inset 0 1px rgba(255,255,255,.035)}
.home-trade-metric--primary{border-color:rgba(69,255,220,.16);background:linear-gradient(145deg,rgba(44,219,192,.12),rgba(0,22,25,.34))}
.home-trade-metric span{display:block;font-size:7px!important;letter-spacing:.10em;font-weight:900;color:rgba(231,255,251,.48)!important}
.home-trade-metric strong{display:block;margin-top:5px;font-size:14px;line-height:1;font-weight:950;color:#fff}
.home-trade-metric small{display:block;margin-top:5px;font-size:7px;color:rgba(231,255,251,.40)}
.home-trade-metric em{font-size:9px;font-style:normal;color:rgba(231,255,251,.42)}
.home-trade-progress-wrap{position:relative;z-index:2;margin-top:13px;padding:11px 12px;border:1px solid rgba(255,255,255,.06);border-radius:14px;background:rgba(0,19,22,.28)}
.home-trade-progress-label{display:flex;justify-content:space-between;align-items:center}
.home-trade-progress-label span{font-size:8px!important;color:rgba(232,255,251,.52)!important}
.home-trade-progress-label strong{font-size:9px;font-weight:900;color:#62f9e2}
.home-trade-progress{height:7px;margin-top:7px;border-radius:999px;background:rgba(255,255,255,.07);overflow:hidden}
.home-trade-progress span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#11bfa7,#73ffe4);box-shadow:0 0 16px rgba(76,250,225,.50);transition:width .6s ease}
.home-trade-projection{position:relative;z-index:2;display:grid;grid-template-columns:1.25fr 1fr;gap:8px;margin-top:9px}
.home-trade-projection>div{padding:12px;border:1px solid rgba(95,255,235,.11);border-radius:15px;background:linear-gradient(145deg,rgba(95,255,235,.09),rgba(255,255,255,.025))}
.home-trade-projection span{display:block;font-size:7px!important;letter-spacing:.08em;font-weight:900;color:rgba(232,255,251,.46)!important}
.home-trade-projection strong{display:block;margin-top:6px;font-size:16px;line-height:1;font-weight:950;color:#fff!important}
.home-trade-projection>div:last-child strong{color:#61f8df!important}
.home-trade-projection small{display:block;margin-top:5px;font-size:7px;color:rgba(232,255,251,.40)}
@keyframes trade-live-scan{0%{transform:translateX(-120%)}55%,100%{transform:translateX(120%)}}
@keyframes trade-bot-float{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.04)}}
@keyframes trade-orbit{to{transform:rotate(360deg)}}
@keyframes trade-core-spin{to{transform:rotate(360deg)}}
@keyframes trade-core-pulse{0%,100%{transform:scale(.94);opacity:.55}50%{transform:scale(1.06);opacity:1}}
@keyframes trade-live-pulse{0%{box-shadow:0 0 0 0 rgba(197,255,85,.6)}70%{box-shadow:0 0 0 7px rgba(197,255,85,0)}100%{box-shadow:0 0 0 0 rgba(197,255,85,0)}}
@keyframes trade-wave{0%,100%{transform:scaleY(.55);opacity:.55}50%{transform:scaleY(1);opacity:1}}
@media(max-width:420px){.home-live-trade-visual{min-height:104px;padding:14px}.home-live-trade-signal strong{font-size:13px}.home-trade-projection{grid-template-columns:1fr}.home-trade-metric{padding:10px}}
@media(prefers-reduced-motion:reduce){.home-live-trade-visual:after,.home-live-trade-bot,.home-live-trade-orbit,.home-live-trade-core-ring,.home-live-trade-core:before,.home-live-trade-core:after,.home-live-trade-dot,.home-live-trade-wave i{animation:none!important}}
\`;
const CAROUSEL_SLIDES = [
  {
    title: <>Grow Your<br />Capital</>,
    body: <>Activate a trading plan and<br />let our bot trade for you 24/7.</>,
    image: "/ally-invest/slider-robot.svg",
    imageClass: "home-carousel-image--robot",
    position: "home-carousel-slide--grow",
  },
  {
    title: <>Refer &amp; Earn</>,
    body: <>Invite friends and<br />earn bonus rewards<br />instantly.</>,
    image: "/ally-invest/slider-gift.svg",
    imageClass: "home-carousel-image--gift",
    position: "home-carousel-slide--refer",
  },
  {
    title: <>Earn Daily<br />Returns</>,
    body: <>Get consistent<br />earnings with<br />flexible trading plans.</>,
    image: "/ally-invest/slider-coins.svg",
    imageClass: "home-carousel-image--coins",
    position: "home-carousel-slide--returns",
  },
  {
    title: <>Track Your<br />Progress</>,
    body: <>See your growth,<br />earnings, and<br />next level in real time.</>,
    image: "/ally-invest/slider-growth.svg",
    imageClass: "home-carousel-image--growth",
    position: "home-carousel-slide--progress",
  },
] as const;

function HomePage() {
  const hydrated = useDesk((s) => s.hydrated);
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const levels = useDesk((s) => s.levels);
  const unlockedThrough = useDesk((s) => s.unlockedThrough);
  const bonusTradeClaimed = useDesk((s) => Boolean(s.bonusTradeClaimed));
  const checkedInDate = useDesk((s) => s.checkedInDate);
  const checkInDay = useDesk((s) => s.checkInDay);
  const dailyCheckIn = useDesk((s) => s.dailyCheckIn);
  const checkIn = useDesk((s) => s.checkIn);
  const claimBonusTrade = useDesk((s) => s.claimBonusTrade);
  const loadLevels = useDesk((s) => s.loadLevels);
  const hydrateFromServer = useDesk((s) => s.hydrateFromServer);
  const [slide, setSlide] = useState(0);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [checkInSuccessAmount, setCheckInSuccessAmount] = useState<number | null>(null);
  const [bonusClaimOpen, setBonusClaimOpen] = useState(false);
  const [bonusClaimBusy, setBonusClaimBusy] = useState(false);
  const [bonusClaimSuccessAmount, setBonusClaimSuccessAmount] = useState<number | null>(null);
  const [bonusClaimError, setBonusClaimError] = useState<string | null>(null);
  const [bonusClaimedUi, setBonusClaimedUi] = useState(false);

  useEffect(() => { void loadLevels(); }, [loadLevels]);
  useEffect(() => { if (profile.email) void hydrateFromServer(profile.email); }, [hydrateFromServer, profile.email]);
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

  const deposited = ledger
    .filter((entry) => entry.kind === "deposit" && entry.status === "completed")
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayEarn = ledger
    .filter((entry) => entry.kind === "income" && entry.status === "completed" && entry.createdAt.slice(0, 10) === todayKey)
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);

  const streak = deriveStreak(ledger);
  const tradeDays = cycle && activeLevel
    ? Math.min(activeLevel.durationDays, Math.max(0, activeLevel.durationDays - cycle.daysLeft))
    : 0;
  const tradeProgress = cycle && activeLevel
    ? Math.min(100, Math.round((tradeDays / Math.max(1, activeLevel.durationDays)) * 100))
    : 0;

  const totalEarnings = ledger
    .filter((entry) => entry.kind === "income" && entry.status === "completed")
    .reduce((sum, entry) => sum + Math.max(0, entry.amountCents), 0);
  const dailyTradeEarning = cycle
    ? dailyIncome(cycle.amountCents, cycle.rateBps)
    : 0;
  const projectedTradeProfit = cycle && activeLevel
    ? dailyTradeEarning * activeLevel.durationDays
    : 0;
  const projectedTradePayout = cycle && activeLevel
    ? cycle.amountCents + projectedTradeProfit
    : 0;
  const returnRate = cycle ? rateLabel(cycle.rateBps) : "—";
  const checkedIn = cycle?.status === "active";
  const referredSomeone = ledger.some((entry) => entry.kind === "referral" && entry.status === "completed");
  const missionDoneCount = [Boolean(checkedInDate === todayKey), checkedIn, referredSomeone].filter(Boolean).length;
  const checkInRewards = [...(dailyCheckIn?.days ?? [])].sort((x, y) => x.day - y.day);
  const nextCheckInDay = getNextCheckInDay(checkInDay, checkedInDate, checkInRewards);
  const nextCheckInReward = checkInRewards.find((item) => item.day === nextCheckInDay)?.amountCents ?? 0;
  const welcomeBonusCents = activeLevels.find((level) => level.id === 0)?.bonusGiftCents ?? 0;
  const firstName = profile.name?.trim().split(/\s+/)[0] || "Trader";
  const initials = profile.name?.trim()
    ? profile.name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()
    : "TR";

  if (!hydrated) {
    return (
      <Shell>
        <HomeDashboardSkeleton />
      </Shell>
    );
  }

  return (
    <Shell>
      <style>{ACTIVE_TRADE_STYLES}</style>
      <div className="home-screen">
        <div className="home-screen__glow home-screen__glow--one" aria-hidden />
        <div className="home-screen__glow home-screen__glow--two" aria-hidden />

        <header className="home-header">
          <img src="/ally-invest/ally-invest-logo-new-upload.webp" alt="Ally Invest" className="home-header__logo" />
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
                    <img className={`home-carousel-image ${item.imageClass}`} src={item.image} alt="" onError={(event) => { event.currentTarget.src = "/ally-invest/icon-bot.svg"; }} />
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
              <span className="home-stat-icon home-stat-icon--fire" aria-hidden="true"><i className="fa-solid fa-fire-flame-curved" /></span>
              <div><strong>{streak} Day Streak</strong><span>Keep it up!</span></div>
            </div>
            <div className="home-stat-card">
              <span className="home-stat-icon home-stat-icon--gold" aria-hidden="true"><i className="fa-solid fa-trophy" /></span>
              <div><strong>Today's Earn</strong><span>{money(todayEarn)}</span></div>
            </div>
          </section>

          <section className="home-balance-card">
            <div className="home-balance-heading">
              <span>Total Earnings <Eye /></span>
              <strong>{money(totalEarnings)}</strong>
            </div>
            <div className="home-balance-split">
              <BalanceItem icon={<i className="fa-solid fa-chart-line" />} label="Trading Balance" value={money(trading)} />
              <BalanceItem icon={<i className="fa-solid fa-wallet" />} label="Total Deposited" value={money(deposited)} />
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
                <div className="home-live-trade-visual">
                  <div className="home-live-trade-grid" aria-hidden="true" />
                  <div className="home-live-trade-orbit" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="home-live-trade-core">
                    <span className="home-live-trade-core-ring" />
                    <img src="/ally-invest/icon-bot.svg" alt="" className="home-live-trade-bot" />
                  </div>
                  <div className="home-live-trade-signal">
                    <div className="home-live-trade-status"><span className="home-live-trade-dot" /> LIVE MARKET CONNECTION</div>
                    <strong>Trade engine is running</strong>
                    <small>Monitoring markets &amp; executing trades automatically</small>
                  </div>
                  <div className="home-live-trade-wave" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div>
                </div>

                <div className="home-trade-level-head">
                  <div>
                    <span className="home-trade-label">ACTIVE TRADE LEVEL</span>
                    <strong>Level {activeLevel.id}</strong>
                  </div>
                  <span className="home-trade-day-badge"><span>RUNNING</span> Day {tradeDays}/{activeLevel.durationDays}</span>
                </div>

                <div className="home-trade-metrics">
                  <div className="home-trade-metric home-trade-metric--primary">
                    <span>TRADING</span>
                    <strong>{money(cycle.amountCents)}</strong>
                    <small>Capital in trade</small>
                  </div>
                  <div className="home-trade-metric">
                    <span>PER DAY</span>
                    <strong>{money(dailyTradeEarning)}</strong>
                    <small>Expected earnings</small>
                  </div>
                  <div className="home-trade-metric">
                    <span>RATE</span>
                    <strong>{rateLabel(cycle.rateBps)}</strong>
                    <small>Daily return</small>
                  </div>
                  <div className="home-trade-metric">
                    <span>ELAPSED</span>
                    <strong>{tradeDays} <em>/ {activeLevel.durationDays}</em></strong>
                    <small>Days completed</small>
                  </div>
                </div>

                <div className="home-trade-progress-wrap">
                  <div className="home-trade-progress-label">
                    <span>Trade cycle progress</span>
                    <strong>{tradeProgress}%</strong>
                  </div>
                  <div className="home-trade-progress" aria-label={"Trade progress " + tradeProgress + "%"}>
                    <span style={{ width: `${tradeProgress}%` }} />
                  </div>
                </div>

                <div className="home-trade-projection">
                  <div>
                    <span>ESTIMATED PAYOUT AT COMPLETION</span>
                    <strong>{money(projectedTradePayout)}</strong>
                    <small>Principal + projected earnings</small>
                  </div>
                  <div>
                    <span>PROJECTED PROFIT</span>
                    <strong>+{money(projectedTradeProfit)}</strong>
                    <small>Across {activeLevel.durationDays} days</small>
                  </div>
                </div>
              </>
            ) : (
              <Link to="/auto-trade" className="home-empty-trade">
                <Bot />
                <span>No active trade yet — choose a trading plan to get started.</span>
                <ChevronRight />
              </Link>
            )}
          </section>

          <section className="home-flow-section">
            <div className="home-flow-heading">
              <div><h2>Trading Levels</h2><p>Choose a plan and grow your earnings.</p></div>
              <Link to="/auto-trade">View All <ChevronRight /></Link>
            </div>
            <div className="home-level-list">
              {activeLevels.slice(0, 3).map((level, index) => {
                const isRunning = cycle?.status === "active" && cycle.level === level.id;
                const isEligible = level.id === 0 || level.id <= unlockedThrough || trading >= level.minCents;
                const icons = [Trophy, TrendingUp, Layers3];
                const LevelIcon = icons[index] ?? Layers3;
                return (
                  <article key={level.id} className={`home-level-card ${isRunning ? "is-active" : ""}`}>
                    <div className="home-level-top">
                      <div className="home-level-icon"><LevelIcon /></div>
                      <div className="home-level-title">
                        <strong>Level {level.id}</strong>
                        <span>Trading level</span>
                      </div>
                      {isRunning ? <span className="home-level-status">Active</span> : !isEligible ? <span className="home-level-status home-level-status--locked">Locked</span> : null}
                    </div>
                    <div className="home-level-stats">
                      <div><strong>{rateLabel(level.rateBps)}</strong><span>Daily Rate</span></div>
                      <div><strong>{level.durationDays} Days</strong><span>Duration</span></div>
                      <div><strong>{rangeLabel(level)}</strong><span>Deposit Range</span></div>
                    </div>
                    <Link to="/activate" search={{ level: level.id }} className={`home-level-button ${isRunning ? "is-disabled" : ""}`}>
                      {isRunning ? "Active Plan" : "Activate Plan"} <ChevronRight />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>

          {!bonusTradeClaimed && !bonusClaimedUi ? (
            <section className="home-flow-section home-bonus-card">
              <div className="home-bonus-art"><img src="/ally-invest/slider-gift.svg" alt="" /></div>
              <div className="home-bonus-copy">
                <p className="home-eyebrow">STARTER BONUS</p>
                <h2>Get a bonus when you start your first trade.</h2>
                <p>Claim your configured welcome reward and start trading with it. The amount shown here always comes from your active Level 0 configuration.</p>
                <div className="home-bonus-amount" aria-label={`Welcome bonus ${money(welcomeBonusCents)}`}>
                  <span>WELCOME BONUS</span>
                  <strong>{money(welcomeBonusCents)}</strong>
                </div>
                <button
                  type="button"
                  className="home-bonus-button"
                  disabled={bonusClaimBusy || welcomeBonusCents <= 0}
                  onClick={async () => {
                    if (bonusClaimBusy || welcomeBonusCents <= 0) return;
                    setBonusClaimBusy(true);
                    setBonusClaimError(null);
                    try {
                      const result = await claimBonusTrade();
                      if (result.ok) {
                        setBonusClaimedUi(true);
                        setBonusClaimSuccessAmount(result.amountCents);
                        setBonusClaimOpen(true);
                        if (profile.email) void hydrateFromServer(profile.email);
                      } else {
                        setBonusClaimError(result.error);
                        setBonusClaimOpen(true);
                      }
                    } catch (error) {
                      setBonusClaimError(error instanceof Error ? error.message : "Unable to claim the welcome bonus.");
                      setBonusClaimOpen(true);
                    } finally {
                      setBonusClaimBusy(false);
                    }
                  }}
                >
                  {bonusClaimBusy ? "Claiming..." : "Claim & Trade Now"} <ChevronRight />
                </button>
              </div>
            </section>
          ) : null}

          <section className="home-flow-section home-performance-card">
            <div className="home-flow-heading">
              <div><h2>Performance Summary</h2><p>Track your live earnings and plan progress.</p></div>
              <span className="home-live-pill">{cycle?.status === "active" ? "Active Trade" : "No Active Trade"}</span>
            </div>
            <div className="home-performance-chart" aria-hidden="true">
              {[22, 30, 26, 42, 50, 64, 78, 92].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}
            </div>
            <div className="home-performance-stats">
              <div><strong>{money(totalEarnings)}</strong><span>Total Earnings</span></div>
              <div><strong>{returnRate}</strong><span>Return Rate</span></div>
              <div><strong>{cycle && activeLevel ? `Day ${tradeDays}/${activeLevel.durationDays}` : "—"}</strong><span>Trade Duration</span></div>
            </div>
          </section>

          <section className="home-flow-section home-missions-card">
            <div className="home-flow-heading">
              <div><h2>Today’s Missions</h2><p>Keep your account active and moving forward.</p></div>
              <span className="home-mission-count">{missionDoneCount}/3 Complete</span>
            </div>
            <div className="home-mission-list">
              <button type="button" className={"home-mission-row home-mission-row--button " + (checkedInDate === todayKey ? "is-complete" : "")} onClick={() => setCheckInOpen(true)}>
                <span className="home-mission-icon"><CalendarCheck /></span>
                <div><strong>Daily Check-In</strong><span>{checkedInDate === todayKey ? "Checked in today." : "Open your daily reward."}</span></div>
                <b>{checkedInDate === todayKey ? "Claimed" : "+ " + money(nextCheckInReward)}</b>
              </button>
              <div className={`home-mission-row ${checkedIn ? "is-complete" : ""}`}><span className="home-mission-icon"><CheckCircle2 /></span><div><strong>Keep an Active Trade</strong><span>Maintain at least one active plan.</span></div><b>+ 20 pts</b></div>
              <div className={`home-mission-row ${referredSomeone ? "is-complete" : ""}`}><span className="home-mission-icon"><UserPlus /></span><div><strong>Refer a Friend</strong><span>Invite a friend to earn a bonus.</span></div><b>+ 50 pts</b></div>
            </div>
          </section>

        </main>

        {bonusClaimOpen ? (
          <div
            className="home-checkin-backdrop home-bonus-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !bonusClaimBusy) {
                setBonusClaimOpen(false);
                setBonusClaimError(null);
              }
            }}
          >
            <section
              className={"home-checkin-modal home-bonus-success-modal " + (bonusClaimSuccessAmount != null ? "is-success" : "")}
              role="dialog"
              aria-modal="true"
              aria-labelledby="welcome-bonus-title"
            >
              <div className="home-checkin-header">
                <div className="home-checkin-title">
                  <div className="home-checkin-gift"><img src="/ally-invest/slider-gift.svg" alt="" /></div>
                  <div><p>STARTER REWARD</p><h2 id="welcome-bonus-title">Welcome Bonus</h2></div>
                </div>
                <button
                  type="button"
                  className="home-checkin-close"
                  aria-label="Close"
                  onClick={() => { if (!bonusClaimBusy) { setBonusClaimOpen(false); setBonusClaimError(null); } }}
                ><X /></button>
              </div>

              {bonusClaimSuccessAmount != null ? (
                <div className="home-checkin-success home-bonus-success" role="status" aria-live="polite">
                  <div className="home-bonus-success-burst" aria-hidden="true">
                    <span>✦</span><span>✦</span><span>✦</span><span>✦</span><span>✦</span>
                  </div>
                  <div className="home-checkin-success-ring"><CheckCircle2 /></div>
                  <p className="home-checkin-success-eyebrow">BONUS CLAIMED SUCCESSFULLY</p>
                  <h2>Welcome bonus received!</h2>
                  <strong>+{money(bonusClaimSuccessAmount)}</strong>
                  <span>The amount has been added to your <b>Trading Balance</b> and is ready to use.</span>
                  <Link
                    to="/activate"
                    search={{ level: 0 }}
                    className="home-bonus-activate-button"
                    onClick={() => setBonusClaimOpen(false)}
                  >
                    <Bot /> Activate Level 0 &amp; Start Earning <ChevronRight />
                  </Link>
                  <button type="button" className="home-bonus-later-button" onClick={() => setBonusClaimOpen(false)}>
                    I'll do it later
                  </button>
                </div>
              ) : (
                <div className="home-checkin-success home-bonus-error-state">
                  <div className="home-bonus-error-icon">!</div>
                  <p className="home-checkin-success-eyebrow">CLAIM NOT COMPLETED</p>
                  <h2>We couldn't add your bonus</h2>
                  <span>{bonusClaimError || "Please try again."}</span>
                  <button type="button" className="home-bonus-activate-button" onClick={() => setBonusClaimOpen(false)}>
                    Try Again <ChevronRight />
                  </button>
                </div>
              )}
            </section>
          </div>
        ) : null}

        {checkInOpen ? (
          <div className="home-checkin-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !checkInBusy && checkInSuccessAmount == null) setCheckInOpen(false); }}>
            <section className={"home-checkin-modal " + (checkInSuccessAmount != null ? "is-success" : "")} role="dialog" aria-modal="true" aria-labelledby="daily-checkin-title">
              <div className="home-checkin-header">
                <div className="home-checkin-title">
                  <div className="home-checkin-gift"><img src="/ally-invest/slider-gift.svg" alt="" /></div>
                  <div><p>DAILY REWARD</p><h2 id="daily-checkin-title">Daily Check-In</h2></div>
                </div>
                <button type="button" className="home-checkin-close" aria-label="Close" onClick={() => { if (!checkInBusy && checkInSuccessAmount == null) setCheckInOpen(false); }}><X /></button>
              </div>
              {checkInSuccessAmount != null ? (
                <div className="home-checkin-success" role="status" aria-live="polite">
                  <div className="home-checkin-success-ring"><CheckCircle2 /></div>
                  <p className="home-checkin-success-eyebrow">CHECK-IN SUCCESSFUL</p>
                  <h2>Reward received!</h2>
                  <strong>+{money(checkInSuccessAmount)}</strong>
                  <span>Your configured daily reward has been added to your balance.</span>
                  <div className="home-checkin-success-sparkles" aria-hidden="true">✦ &nbsp; ✦ &nbsp; ✦</div>
                </div>
              ) : (
                <>
                  <p className="home-checkin-subtitle">Check in each day to unlock the configured reward for that day.</p>
                  <div className="home-checkin-days">
                    {checkInRewards.map((reward) => {
                      const claimed = nextCheckInDay != null && reward.day < nextCheckInDay;
                      const active = reward.day === nextCheckInDay && checkedInDate !== todayKey;
                      return (
                        <button
                          key={reward.day}
                          type="button"
                          className={"home-checkin-day " + (active ? "is-active" : "") + (claimed ? " is-claimed" : "")}
                          disabled={!active || checkInBusy || dailyCheckIn?.enabled === false}
                          onClick={async () => {
                            if (!active || checkInBusy) return;
                            setCheckInBusy(true);
                            try {
                              const result = await checkIn();
                              if (result.ok) {
                                setCheckInSuccessAmount(result.amountCents);
                                window.setTimeout(() => {
                                  setCheckInSuccessAmount(null);
                                  setCheckInOpen(false);
                                }, 1900);
                              }
                            } finally {
                              setCheckInBusy(false);
                            }
                          }}
                        >
                          <span>Day {reward.day}</span>
                          <strong>{money(reward.amountCents)}</strong>
                          {claimed ? <CheckCircle2 /> : active ? <Gift /> : null}
                        </button>
                      );
                    })}
                  </div>
                  {checkedInDate === todayKey ? (
                    <p className="home-checkin-note">You have already claimed today’s reward. Come back tomorrow for the next configured day.</p>
                  ) : nextCheckInDay == null ? (
                    <p className="home-checkin-note">Daily check-in is currently unavailable.</p>
                  ) : (
                    <p className="home-checkin-note">Today’s available reward: <strong>{money(nextCheckInReward)}</strong></p>
                  )}
                </>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </Shell>
  );
}

function getNextCheckInDay(currentDay: number, checkedInDate: string | null, rewards: { day: number; amountCents: number }[]) {
  if (!rewards.length) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (checkedInDate === today) return currentDay || rewards[0].day;
  const yesterdayDate = new Date();
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);
  const maxDay = rewards[rewards.length - 1].day;
  if (checkedInDate === yesterday && currentDay > 0 && currentDay < maxDay) return currentDay + 1;
  return rewards[0].day;
}

function rangeLabel(level: { id: number; minCents: number; maxCents: number | null }) {
  if (level.id === 0) return `$0 – ${Math.round((level.maxCents ?? 1000) / 100).toLocaleString("en-US")}`;
  if (level.maxCents == null) return `${Math.round(level.minCents / 100).toLocaleString("en-US")}+ (Unlimited)`;
  return `${Math.round(level.minCents / 100).toLocaleString("en-US")} – ${Math.round(level.maxCents / 100).toLocaleString("en-US")}`;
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

function HomeDashboardSkeleton() {
  return (
    <div className="home-screen home-dashboard-skeleton" aria-label="Loading dashboard">
      <div className="home-content">
        <div className="home-skeleton-header">
          <div className="home-skeleton-logo" />
          <div className="home-skeleton-actions"><span /><span /><span /></div>
        </div>
        <div className="home-skeleton-greeting" />
        <div className="home-skeleton-hero" />
        <div className="home-skeleton-row"><span /><span /></div>
        <div className="home-skeleton-balance" />
        <div className="home-skeleton-row home-skeleton-actions-row"><span /><span /><span /></div>
      </div>
    </div>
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
