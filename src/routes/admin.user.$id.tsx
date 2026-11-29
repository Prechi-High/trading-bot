import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { money, Pill, when } from "@/components/admin/bits";
import { useAdmin, userById, type Vip } from "@/lib/admin/store";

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
  const user = userById(users, id);
  const [amount, setAmount] = useState("100");
  const [open, setOpen] = useState(false);
  const cents = Math.round(Number(amount || 0) * 100);
  const userDeposits = deposits.filter((row) => row.userId === user.id);
  const userWithdrawals = withdrawals.filter((row) => row.userId === user.id);

  function move(field: "withdrawableCents" | "tradingCents", sign: 1 | -1) {
    if (!Number.isFinite(cents) || cents <= 0) {
      toast.error("Enter an amount.");
      return;
    }
    adjustBalance(user.id, field, sign * cents);
    toast.success("Play balance updated");
  }

  if (!users.some((item) => item.id === id)) {
    return <p className="text-sm text-slate">That sample user is not in this preview. <Link to="/admin/users" search={{ q: "" }} className="font-semibold text-brand">Back to users</Link></p>;
  }

  return (
    <div>
      <p className="text-sm text-slate">Users / User Detail</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">User Detail</h1>
      <p className="mt-1 text-sm text-slate">Manage this sample account. Balance changes stay in the preview.</p>
      <article className="mt-5 flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xl font-semibold">{user.name}</p>
          <p className="text-sm text-slate">{user.id} · {user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>Status <Pill tone={user.status === "Active" ? "green" : user.status === "Blocked" ? "red" : "slate"}>{user.status}</Pill></span>
          <span>VIP <Pill tone="amber">{user.vip}</Pill></span>
          <span className="text-slate">Joined {user.joined}</span>
          <div className="relative">
            <button type="button" onClick={() => setOpen((value) => !value)} className="h-10 rounded-xl bg-brand px-4 font-semibold text-surface">Actions</button>
            {open ? (
              <div className="absolute right-0 z-10 mt-2 w-44 rounded-2xl border border-line bg-surface p-2 text-sm shadow">
                {(["Active", "Inactive", "Blocked"] as const).map((status) => (
                  <button key={status} type="button" className="block w-full rounded-lg px-2 py-2 text-left hover:bg-brand-mist" onClick={() => { setUserStatus(user.id, status); setOpen(false); }}>Mark {status}</button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </article>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <p className="text-sm text-slate">Withdrawable Balance</p>
          <p className="text-3xl font-semibold">{money(user.withdrawableCents)}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" className="h-11 flex-1 rounded-xl border border-line px-3" />
            <button type="button" onClick={() => move("withdrawableCents", -1)} className="h-11 rounded-xl border border-line px-4 text-sm font-semibold">Remove play funds</button>
          </div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <p className="text-sm text-slate">Trading / Deposit Balance</p>
          <p className="text-3xl font-semibold">{money(user.tradingCents)}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select value={user.vip} onChange={(event) => setUserVip(user.id, event.target.value as Vip)} className="h-11 rounded-xl border border-line px-3 text-sm">
              {["Starter", "Silver", "Gold", "VIP", "Elite", "Platinum"].map((item) => <option key={item}>{item}</option>)}
            </select>
            <button type="button" onClick={() => move("tradingCents", 1)} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Add play deposit</button>
          </div>
        </article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Active Trading Cycle</h2>
            <Pill tone={user.cycleStatus === "Live" ? "green" : "amber"}>{user.cycleStatus ?? "None"}</Pill>
          </div>
          <p className="mt-3 text-sm text-slate">Cycle {user.cycleId ?? "—"} · {user.vip} · Last activity {user.lastActivity}</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Tasks</h2>
          <p className="mt-2 text-sm">Task state <Pill tone="brand">{user.taskState}</Pill></p>
          <Link to="/admin/assign" className="mt-3 inline-flex text-sm font-semibold text-brand">Assign tasks</Link>
        </article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <List title={`Deposits (${userDeposits.length})`} rows={userDeposits.map((row) => ({ id: row.id, amount: money(row.amountCents), when: when(row.submittedAt), status: row.status }))} />
        <List title={`Withdrawals (${userWithdrawals.length})`} rows={userWithdrawals.map((row) => ({ id: row.id, amount: money(row.amountCents), when: when(row.submittedAt), status: row.status }))} />
      </div>
      <p className="mt-4 text-sm text-slate">Last admin-visible activity is the sample timestamp on the account. No IP address is stored.</p>
    </div>
  );
}

function List({ title, rows }: { title: string; rows: Array<{ id: string; amount: string; when: string; status: string }> }) {
  return (
    <article className="rounded-3xl border border-line bg-surface p-5">
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {rows.length === 0 ? <li className="text-slate">None in this preview.</li> : rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
            <span>{row.id}<span className="block text-xs text-slate">{row.when} · Simulation</span></span>
            <span className="font-semibold">{row.amount}</span>
            <Pill tone={row.status === "Rejected" ? "red" : row.status.includes("Pending") ? "amber" : "green"}>{row.status}</Pill>
          </li>
        ))}
      </ul>
    </article>
  );
}
