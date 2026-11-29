import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Bot, CalendarCheck, Gift, Layers, Plus, Star, Users, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { greeting, levelById, money, utcCountdown } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";

export const Route = createFileRoute("/home")({
  component: HomePage,
});

function HomePage() {
  const profile = useDesk((s) => s.profile);
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const trading = useDesk((s) => s.tradingCents);
  const cycle = useDesk((s) => s.cycle);
  const first = profile.name.split(" ")[0] ?? profile.name;
  const plan = cycle ? levelById(cycle.level).name : "No plan";
  const active = cycle?.status === "active";

  return (
    <Shell>
      <p className="text-sm text-slate" suppressHydrationWarning>
        {greeting()}, {first}
      </p>
      <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">Your Trading Dashboard</h1>
      <p className="mt-1 text-sm text-slate">
        {active ? "Your automated trading cycle is active. Here’s your account overview." : "No trading cycle is running."}
      </p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.6fr_0.7fr]">
        <article className="grid gap-4 rounded-3xl bg-gradient-to-br from-[#5b46f0] to-[#2d1bb8] p-5 text-surface lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <Bot className="size-3.5" /> AI Trading Automation
            </span>
            <h2 className="mt-4 text-3xl font-semibold">{active ? "Automated Trading Active" : "Automated Trading Paused"}</h2>
            <p className="mt-2 max-w-xs text-sm text-white/80">The simulation is running on your current plan. Nothing is sent to a market or a wallet.</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-black/20 px-3 py-1 text-sm">
              <span className="size-2 rounded-full bg-emerald-300" /> {active ? "Running" : "Idle"}
            </span>
          </div>
          <div className="rounded-2xl bg-white/95 p-4 text-ink">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Trading Performance</p>
                <p className="text-xs text-slate">Last 24 hours</p>
              </div>
              <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">+2.48%</span>
            </div>
            <svg viewBox="0 0 240 70" className="mt-2 h-16 w-full text-brand" aria-hidden="true">
              <path d="M4 50 C 30 48, 40 30, 70 34 S 120 52, 150 36 200 16, 232 14" fill="none" stroke="currentColor" strokeWidth="3" />
            </svg>
            <div className="mt-2 grid grid-cols-3 text-sm">
              <p><span className="block text-xs text-slate">24h Income</span><span className="font-semibold">$31.52</span></p>
              <p><span className="block text-xs text-slate">7d Income</span><span className="font-semibold">$219.64</span></p>
              <p><span className="block text-xs text-slate">Total Income</span><span className="font-semibold">$1,284.90</span></p>
            </div>
          </div>
        </article>

        <Link to="/referral" className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><Users className="size-4 text-brand" /> Referral Milestone</h2>
            <span className="text-slate">›</span>
          </div>
          <p className="text-sm text-slate">Invite friends and grow your earnings.</p>
          <p className="mt-4 text-2xl font-semibold">7 of 10 <span className="text-base font-medium text-slate">referrals</span></p>
          <div className="mt-2 h-2 rounded-full bg-brand-soft"><div className="h-full w-[70%] rounded-full bg-brand" /></div>
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-brand-mist px-3 py-2 text-sm"><Star className="size-4 text-brand" /> Next Reward <span className="font-semibold">$50 Bonus</span></p>
        </Link>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Balance to="/withdrawal" icon={Wallet} label="Withdrawable Balance" value={money(withdrawable)} />
        <Balance to="/deposit" icon={Layers} label="Trading Balance" value={money(trading)} />
        <Balance to="/auto-trade" icon={Layers} label="Active Trading Level" value={plan} badge={active ? "Active" : "Off"} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr_0.9fr]">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Next Income / Reset</h2>
          <p className="text-sm text-slate">Your next simulated reset is in</p>
          <Clock />
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Quick Actions</h2>
          <p className="text-sm text-slate">Common actions to manage your trading account.</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Link to="/deposit" className="flex h-20 flex-col items-center justify-center gap-1 rounded-2xl bg-brand text-sm font-semibold text-surface">
              <ArrowDownToLine className="size-5" /> Deposit
            </Link>
            <Link to="/withdrawal" className="flex h-20 flex-col items-center justify-center gap-1 rounded-2xl border border-line text-sm font-semibold">
              <ArrowUpFromLine className="size-5" /> Withdraw
            </Link>
            <Link to="/auto-trade" className="flex h-20 flex-col items-center justify-center gap-1 rounded-2xl border border-line text-sm font-semibold">
              <Layers className="size-5" /> Auto Trade
            </Link>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent Activity</h2>
            <Link to="/transactions" className="text-sm font-semibold text-brand">View All →</Link>
          </div>
          <ul className="mt-3 space-y-3 text-sm">
            <Activity icon={ArrowUpFromLine} title="Daily Income" text="Trading profit shown on the income desk" value="+$31.52" good />
            <Activity icon={Layers} title="Auto Trade" text="Trading cycle executed" value="Success" pill />
            <Activity icon={ArrowDownToLine} title="Withdrawal" text="Sample history, not a live payout" value="$200.00" />
            <Activity icon={Plus} title="Deposit" text="Sample history, Nov 27" value="+$500.00" good />
          </ul>
        </article>
      </div>

      <div className="mt-4 grid gap-3 rounded-3xl bg-brand-mist p-4 md:grid-cols-3">
        <FooterLink icon={CalendarCheck} title="Daily Check-In" text="Mark today’s visit. It does not pay out." onClick={() => toast.success("Checked in. No balance was added.")} />
        <FooterLink icon={Users} title="Join Our Community" text="Community channels are not connected in this preview." to="/support" />
        <FooterLink icon={Gift} title="Official Channel" text="Updates stay inside the desk." to="/support" />
      </div>
    </Shell>
  );
}

function Balance({ to, icon: Icon, label, value, badge }: { to: "/withdrawal" | "/deposit" | "/auto-trade"; icon: typeof Wallet; label: string; value: string; badge?: string }) {
  return (
    <Link to={to} className="flex items-center justify-between rounded-3xl border border-line bg-surface p-4">
      <div>
        <p className="flex items-center gap-2 text-sm text-slate"><Icon className="size-4 text-success" /> {label}</p>
        <p className="mt-1 flex items-center gap-2 text-xl font-semibold">
          {value}
          {badge ? <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">{badge}</span> : null}
        </p>
      </div>
      <span className="text-slate">›</span>
    </Link>
  );
}

function Activity({ icon: Icon, title, text, value, good, pill }: { icon: typeof Plus; title: string; text: string; value: string; good?: boolean; pill?: boolean }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block truncate text-xs text-slate">{text}</span>
      </span>
      {pill ? <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">{value}</span> : <span className={good ? "font-semibold text-success" : "font-semibold"}>{value}</span>}
    </li>
  );
}

function FooterLink({ icon: Icon, title, text, to, onClick }: { icon: typeof Users; title: string; text: string; to?: "/support"; onClick?: () => void }) {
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
