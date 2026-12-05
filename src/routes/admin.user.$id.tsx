import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminBrief, money, Pill, when } from "@/components/admin/bits";
import { useAdmin, type Vip } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/user/$id")({
  component: UserDetail,
});

function UserDetail() {
  const { id } = Route.useParams();
  const users = useAdmin((s) => s.users);
  const deposits = useAdmin((s) => s.deposits);
  const withdrawals = useAdmin((s) => s.withdrawals);
  const adjustBalance = useAdmin((s) => s.adjustBalance);
  const setUserStatus = useAdmin((s) => s.setUserStatus);
  const setUserVip = useAdmin((s) => s.setUserVip);
  const setUserEarningDebug = useAdmin((s) => s.setUserEarningDebug);
  const levels = useAdmin((s) => s.levels);
  const user = users.find((item) => item.id === id);
  const [amount, setAmount] = useState("100");
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">
        <p>User account not found in the database.</p>
        <Link to="/admin/users" search={{ q: "" }} className="mt-2 inline-block font-semibold text-brand">
          Back to users →
        </Link>
      </div>
    );
  }

  const targetUser = user;
  const cents = Math.round(Number(amount || 0) * 100);
  const userDeposits = deposits.filter((row) => row.userId === targetUser.id);
  const userWithdrawals = withdrawals.filter((row) => row.userId === targetUser.id);

  function move(field: "withdrawableCents" | "tradingCents", sign: 1 | -1) {
    if (!Number.isFinite(cents) || cents <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }
    adjustBalance(targetUser.id, field, sign * cents);
    toast.success("Account balance updated in database");
  }

  return (
    <div>
      <AdminBrief example="If you credit $50 to Withdrawable Balance, the member's withdrawable balance increases by exactly $50; changing their level changes which plan rules apply to that member.">Account actions here affect one member only. Review the preview before changing balances, status, level, or debug behavior.</AdminBrief>
      <p className="text-xs text-slate sm:text-sm">Users / User Detail</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">User Detail</h1>
      <p className="mt-1 text-sm text-slate">Manage this registered member’s balances, status, and plan access.</p>
      <article className="mt-4 flex flex-col gap-4 rounded-3xl border border-line bg-surface p-4 sm:mt-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-lg font-semibold sm:text-xl">{targetUser.name}</p>
          <p className="break-all text-xs text-slate sm:text-sm">{targetUser.id} · {targetUser.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-sm sm:gap-3">
          <span className="inline-flex items-center gap-1.5">Status <Pill tone={targetUser.status === "Active" ? "green" : targetUser.status === "Blocked" ? "red" : "slate"}>{targetUser.status}</Pill></span>
          <span className="inline-flex items-center gap-1.5">Level <Pill tone="amber">{targetUser.vip}</Pill></span>
          <span className="text-xs text-slate sm:text-sm">Joined {targetUser.joined}</span>
          <div className="relative ml-auto sm:ml-0">
            <button type="button" onClick={() => setOpen((value) => !value)} className="h-11 rounded-xl bg-brand px-4 font-semibold text-surface whitespace-nowrap">Actions</button>
            {open ? (
              <div className="absolute right-0 z-10 mt-2 w-44 rounded-2xl border border-line bg-surface p-2 text-sm shadow">
                {(["Active", "Inactive", "Blocked"] as const).map((status) => (
                  <button key={status} type="button" className="block min-h-10 w-full rounded-lg px-3 py-2 text-left hover:bg-brand-mist" onClick={() => { setUserStatus(targetUser.id, status); setOpen(false); }}>Mark {status}</button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </article>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Earning Debug Mode</h2>
              <p className="mt-1 text-sm text-slate">Testing override for this user only. The cycle still advances one day per successful collection.</p>
            </div>
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-brand"
              checked={targetUser.debugEarningEnabled}
              onChange={(event) => {
                setUserEarningDebug(
                  targetUser.id,
                  event.target.checked,
                  targetUser.debugEarningIntervalSeconds || 3,
                );
                toast.success(event.target.checked ? "Debug earning mode enabled" : "Debug earning mode disabled");
              }}
            />
          </div>
          <div className="mt-4">
            <label className="text-sm font-medium">Next collection interval (seconds)</label>
            <div className="mt-1 flex gap-2">
              <input
                inputMode="numeric"
                min={1}
                type="number"
                value={targetUser.debugEarningIntervalSeconds}
                disabled={!targetUser.debugEarningEnabled}
                onChange={(event) => {
                  const value = Math.max(1, Math.floor(Number(event.target.value) || 1));
                  setUserEarningDebug(targetUser.id, targetUser.debugEarningEnabled, value);
                }}
                className="h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm disabled:opacity-50"
              />
              <span className="flex h-11 items-center rounded-xl border border-line px-3 text-sm text-slate">sec</span>
            </div>
            <p className="mt-2 text-xs text-slate">
              Example: set <span className="font-semibold">3</span> to make each next daily earning available 3 seconds after the previous collection.
            </p>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Cycle Progress Rule</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate">
            Debug mode only shortens the waiting time. It does not skip cycle days. A 30-day cycle remains 30 collections; each successful collection reduces the remaining days by exactly 1.
          </p>
        </article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <p className="text-sm text-slate">Withdrawable Balance</p>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums sm:text-3xl">{money(targetUser.withdrawableCents)}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" className="h-11 flex-1 rounded-xl border border-line px-3 text-base sm:text-sm" />
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button type="button" onClick={() => move("withdrawableCents", 1)} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface whitespace-nowrap">Credit</button>
              <button type="button" onClick={() => move("withdrawableCents", -1)} className="h-11 rounded-xl border border-line px-4 text-sm font-semibold whitespace-nowrap">Deduct</button>
            </div>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <p className="text-sm text-slate">Trading / Deposit Balance</p>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums sm:text-3xl">{money(targetUser.tradingCents)}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select value={targetUser.vip} onChange={(event) => setUserVip(targetUser.id, event.target.value as Vip)} className="h-11 rounded-xl border border-line px-3 text-base sm:text-sm">
              {levels.map((level) => <option key={level.id} value={level.tier || level.name}>{level.tier || level.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button type="button" onClick={() => move("tradingCents", 1)} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface whitespace-nowrap">Add deposit</button>
              <button type="button" onClick={() => move("tradingCents", -1)} className="h-11 rounded-xl border border-line px-4 text-sm font-semibold whitespace-nowrap">Deduct</button>
            </div>
          </div>
        </article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Active Trading Cycle</h2>
            <Pill tone={targetUser.cycleStatus === "Live" ? "green" : "amber"}>{targetUser.cycleStatus ?? "None"}</Pill>
          </div>
          <p className="mt-3 text-sm text-slate">Cycle {targetUser.cycleId ?? "—"} · {targetUser.vip} · Last activity {targetUser.lastActivity}</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Tasks</h2>
          <p className="mt-2 text-sm">Task state <Pill tone="brand">{targetUser.taskState}</Pill></p>
          <Link to="/admin/assign" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-brand">Assign tasks</Link>
        </article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <List title={`Deposits (${userDeposits.length})`} rows={userDeposits.map((row) => ({ id: row.id, amount: money(row.amountCents), when: when(row.submittedAt), status: row.status }))} />
        <List title={`Withdrawals (${userWithdrawals.length})`} rows={userWithdrawals.map((row) => ({ id: row.id, amount: money(row.amountCents), when: when(row.submittedAt), status: row.status }))} />
      </div>
    </div>
  );
}

function List({ title, rows }: { title: string; rows: Array<{ id: string; amount: string; when: string; status: string }> }) {
  return (
    <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {rows.length === 0 ? <li className="text-slate">None recorded yet.</li> : rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
            <span>{row.id}<span className="block text-xs text-slate">{row.when}</span></span>
            <span className="font-semibold tabular-nums">{row.amount}</span>
            <Pill tone={row.status === "Rejected" ? "red" : row.status.includes("Pending") ? "amber" : "green"}>{row.status}</Pill>
          </li>
        ))}
      </ul>
    </article>
  );
}
