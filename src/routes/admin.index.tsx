import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminBrief, money, Pill, when } from "@/components/admin/bits";
import { greeting } from "@/lib/desk/model";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/")({
  component: AdminHome,
});

function AdminHome() {
  const tasks = useAdmin((s) => s.tasks);
  const withdrawals = useAdmin((s) => s.withdrawals);
  const deposits = useAdmin((s) => s.deposits);
  const users = useAdmin((s) => s.users);
  const setSelectedUser = useAdmin((s) => s.setSelectedUser);
  const pending = withdrawals.filter((row) => row.status === "Pending review");
  const pendingTotal = pending.reduce((sum, row) => sum + row.amountCents, 0);
  const activeUsers = users.filter((user) => user.status === "Active").length;
  const balances = users.reduce((sum, user) => sum + user.tradingCents + user.withdrawableCents, 0);
  const cycles = users.filter((user) => user.cycleId);
  const levels = useAdmin((s) => s.levels);
  const firstUser = users[0];

  return (
    <div>
      <AdminBrief example="Pending Withdrawals shows the number and total value currently waiting for review, while Active Tasks shows how many task definitions are active.">This dashboard is a read-first operational summary. The cards explain what each number represents and link to the page where the underlying action lives.</AdminBrief>
      <p className="text-xs text-slate sm:text-sm" suppressHydrationWarning>{greeting()}, Admin</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Admin Dashboard</h1>
      <p className="mt-1 text-sm text-slate">Live operational view across registered Ally Invest accounts and database records.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        <Stat label="Total Users" value={String(users.length)} />
        <Stat label="Active Users" value={String(activeUsers)} />
        <Stat label="Total Balances" value={money(balances)} />
        <Stat label="Active Cycles" value={String(cycles.length)} />
        <Stat label="Pending Withdrawals" value={String(pending.length)} note={money(pendingTotal)} />
        <Stat label="Active Tasks" value={String(tasks.filter((task) => task.status === "active").length)} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Trading Level Distribution</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {levels.map((level) => {
              const count = users.filter((user) => user.vip === level).length;
              return <li key={level} className="flex justify-between"><span>{level.name}</span><span className="tabular-nums">{count} · {users.length ? Math.round((count / users.length) * 100) : 0}%</span></li>;
            })}
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Active Trading Cycles</h2>
            <Link to="/admin/users" search={{ q: "" }} className="whitespace-nowrap text-sm font-semibold text-brand">View All</Link>
          </div>
          {cycles.length === 0 ? (
            <p className="mt-3 text-sm text-slate">No active user trading cycles right now.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {cycles.slice(0, 4).map((user) => (
                <li key={user.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{user.cycleId} · {user.name}</span>
                  <Pill tone={user.cycleStatus === "Live" ? "green" : "amber"}>{user.cycleStatus}</Pill>
                  <span className="tabular-nums">{money(user.tradingCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Database Overview</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate tabular-nums">
            <li>Registered accounts · {users.length}</li>
            <li>Recorded deposits · {deposits.length}</li>
            <li>Recorded withdrawals · {withdrawals.length}</li>
            <li>Configured tasks · {tasks.length}</li>
          </ul>
        </article>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <article className="min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Pending Withdrawals ({pending.length})</h2>
            <p className="text-sm text-slate tabular-nums">Total {money(pendingTotal)}</p>
            <Link to="/admin/withdrawals" className="whitespace-nowrap text-sm font-semibold text-brand">View All</Link>
          </div>
          {pending.length === 0 ? (
            <p className="mt-3 text-sm text-slate">No withdrawals waiting for review.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {pending.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
                  <span className="min-w-0">{row.id}<span className="block text-xs text-slate">{row.userId} · {when(row.submittedAt)}</span></span>
                  <span className="font-semibold tabular-nums">{money(row.amountCents)}</span>
                  <Pill tone="amber">{row.status}</Pill>
                  <Link to="/admin/withdrawals" className="inline-flex min-h-9 items-center rounded-full bg-brand px-3 py-1 text-xs font-semibold text-surface whitespace-nowrap">Review</Link>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Active Tasks Queue</h2>
            <Link to="/admin/tasks" className="whitespace-nowrap text-sm font-semibold text-brand">View All</Link>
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
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
        <Jump to="/admin/withdrawals" title="Review Withdrawals" text={`${pending.length} waiting for review`} />
        <Jump to="/admin/users" title="Manage Users" text="Search, filter, and inspect registered accounts" />
        <Jump to="/admin/tasks" title="Manage Tasks" text="Configure member bonus task definitions" />
        <Jump to="/admin/trading" title="Adjust Trading Levels" text="Edit ranges and daily rates" />
        <Jump to="/admin/settings" title="Platform Settings" text="Configure platform rules and minimums" />
        {firstUser ? (
          <Link
            to="/admin/user/$id"
            params={{ id: firstUser.id }}
            onClick={() => setSelectedUser(firstUser.id)}
            className="rounded-3xl border border-line bg-surface p-4 text-left sm:p-5"
          >
            <p className="font-semibold">Inspect latest user</p>
            <span className="mt-1 block truncate text-xs text-brand sm:text-sm">{firstUser.name}</span>
          </Link>
        ) : (
          <div className="rounded-3xl border border-line bg-surface p-4 text-left sm:p-5">
            <p className="font-semibold">Registered users</p>
            <p className="mt-1 text-xs text-slate sm:text-sm">No accounts registered yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-3.5 sm:p-4">
      <p className="text-xs text-slate">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums sm:text-xl">{value}</p>
      {note ? <p className="text-xs text-danger tabular-nums">{note}</p> : null}
    </article>
  );
}

function Jump({ to, title, text }: { to: "/admin/withdrawals" | "/admin/users" | "/admin/tasks" | "/admin/trading" | "/admin/settings"; title: string; text: string }) {
  const className = "rounded-3xl border border-line bg-surface p-5";
  const body = (<><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-slate">{text}</p></>);
  if (to === "/admin/users") return <Link to={to} search={{ q: "" }} className={className}>{body}</Link>;
  return <Link to={to} className={className}>{body}</Link>;
}
