import { createFileRoute, Link } from "@tanstack/react-router";
import { money, Pill, when } from "@/components/admin/bits";
import { greeting } from "@/lib/desk/model";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/")({
  component: AdminHome,
});

function AdminHome() {
  const tasks = useAdmin((s) => s.tasks);
  const withdrawals = useAdmin((s) => s.withdrawals);
  const users = useAdmin((s) => s.users);
  const setSelectedUser = useAdmin((s) => s.setSelectedUser);
  const pending = withdrawals.filter((row) => row.status === "Pending review");
  const pendingTotal = pending.reduce((sum, row) => sum + row.amountCents, 0);
  const activeUsers = users.filter((user) => user.status === "Active").length;
  const balances = users.reduce((sum, user) => sum + user.tradingCents + user.withdrawableCents, 0);
  const cycles = users.filter((user) => user.cycleId);
  const levels = ["Starter", "Silver", "Gold", "VIP", "Elite", "Platinum"] as const;

  return (
    <div>
      <p className="text-sm text-slate" suppressHydrationWarning>{greeting()}, Admin</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Admin Dashboard</h1>
      <p className="mt-1 text-sm text-slate">Operational view of this preview. Counts come from the sample accounts, not a live platform.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Total Users" value={String(users.length)} />
        <Stat label="Active Users" value={String(activeUsers)} />
        <Stat label="Total Balances" value={money(balances)} />
        <Stat label="Active Cycles" value={String(cycles.length)} />
        <Stat label="Pending Withdrawals" value={String(pending.length)} note={money(pendingTotal)} />
        <Stat label="Active Tasks" value={String(tasks.filter((task) => task.status === "active").length)} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Trading Level Distribution</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {levels.map((level) => {
              const count = users.filter((user) => user.vip === level).length;
              return <li key={level} className="flex justify-between"><span>{level}</span><span>{count} · {users.length ? Math.round((count / users.length) * 100) : 0}%</span></li>;
            })}
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Active Trading Cycles</h2>
            <Link to="/admin/users" search={{ q: "" }} className="text-sm font-semibold text-brand">View All</Link>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {cycles.slice(0, 4).map((user) => (
              <li key={user.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>{user.cycleId} · {user.name}</span>
                <Pill tone={user.cycleStatus === "Live" ? "green" : "amber"}>{user.cycleStatus}</Pill>
                <span>{money(user.tradingCents)}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Platform Health</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate">
            <li>Preview desk · Local</li>
            <li>Payouts · Not connected</li>
            <li>Task list · {tasks.length} definitions</li>
            <li>Sample users · {users.length}</li>
          </ul>
        </article>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <article className="min-w-0 rounded-3xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Pending Withdrawals ({pending.length})</h2>
            <p className="text-sm text-slate">Total {money(pendingTotal)}</p>
            <Link to="/admin/withdrawals" className="text-sm font-semibold text-brand">View All</Link>
          </div>
          <p className="mt-1 text-xs text-slate">Review records a simulated decision. It does not send funds to a network.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {pending.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
                <span>{row.id}<span className="block text-xs text-slate">{row.userId} · {when(row.submittedAt)} · Simulation</span></span>
                <span className="font-semibold">{money(row.amountCents)}</span>
                <Pill tone="amber">{row.status}</Pill>
                <Link to="/admin/withdrawals" className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-surface">Review</Link>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Active Tasks Queue</h2>
            <Link to="/admin/tasks" className="text-sm font-semibold text-brand">View All</Link>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {tasks.filter((task) => task.status === "active").map((task) => (
              <li key={task.id} className="flex items-center justify-between gap-2">
                <span>{task.name}</span>
                <Pill tone="green">Active</Pill>
              </li>
            ))}
          </ul>
        </article>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Jump to="/admin/withdrawals" title="Approve Withdrawals" text={`${pending.length} waiting in this preview`} />
        <Jump to="/admin/users" title="Manage Users" text="Search, filter, and open a sample account" />
        <Jump to="/admin/tasks" title="Create Task" text="Add a play-money task definition" />
        <Jump to="/admin/trading" title="Adjust Trading Levels" text="Edit ranges and daily rates" />
        <Jump to="/admin/settings" title="Platform Settings" text="Minimums for this preview" />
        <button type="button" onClick={() => setSelectedUser(users[0]?.id ?? "")} className="rounded-3xl border border-line bg-surface p-5 text-left">
          <p className="font-semibold">Open first user</p>
          <Link to="/admin/user/$id" params={{ id: users[0]?.id ?? "USR-7842" }} className="mt-1 block text-sm text-brand">{users[0]?.name}</Link>
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-slate">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {note ? <p className="text-xs text-danger">{note}</p> : null}
    </article>
  );
}

function Jump({ to, title, text }: { to: "/admin/withdrawals" | "/admin/users" | "/admin/tasks" | "/admin/trading" | "/admin/settings"; title: string; text: string }) {
  const className = "rounded-3xl border border-line bg-surface p-5";
  const body = (<><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-slate">{text}</p></>);
  if (to === "/admin/users") return <Link to={to} search={{ q: "" }} className={className}>{body}</Link>;
  return <Link to={to} className={className}>{body}</Link>;
}
