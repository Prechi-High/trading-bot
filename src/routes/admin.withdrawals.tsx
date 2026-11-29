import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { inputClass, money, Pill, Stat, when } from "@/components/admin/bits";
import { useAdmin, userById, type WithdrawalRow } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/withdrawals")({
  component: WithdrawalsAdmin,
});

function WithdrawalsAdmin() {
  const rows = useAdmin((s) => s.withdrawals);
  const users = useAdmin((s) => s.users);
  const setStatus = useAdmin((s) => s.setWithdrawalStatus);
  const [query, setQuery] = useState("");
  const [status, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(rows[0]?.id ?? "");
  const visible = rows.filter((row) => {
    const user = userById(users, row.userId);
    const hay = `${row.id} ${user?.name}`.toLowerCase();
    if (query && !hay.includes(query.toLowerCase())) return false;
    if (status !== "all" && row.status !== status) return false;
    return true;
  });
  const current = rows.find((row) => row.id === selected) ?? visible[0];
  const person = current ? userById(users, current.userId) : undefined;
  const waiting = rows.filter((row) => row.status === "Pending review" || row.status === "Recorded");

  function act(next: WithdrawalRow["status"]) {
    if (!current) return;
    setStatus(current.id, next);
    toast.success(`${current.id} marked ${next}`);
  }

  return (
    <div>
      <p className="text-sm text-slate">Transactions / Withdrawals</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Withdrawals</h1>
      <p className="mt-1 text-sm text-slate">Review simulated requests. Fee is $0. There is no network and no destination address.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Waiting" value={String(waiting.length)} note={money(waiting.reduce((sum, row) => sum + row.amountCents, 0))} />
        <Stat label="Fee" value="$0.00" note="No fee is charged" />
        <Stat label="Completed" value={String(rows.filter((row) => row.status === "Completed").length)} />
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by user or reference" />
        <select className={inputClass} value={status} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option>Pending review</option>
          <option>Recorded</option>
          <option>Completed</option>
          <option>Rejected</option>
        </select>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-2">
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">No withdrawals for these filters.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("grid w-full gap-2 rounded-2xl border bg-surface p-4 text-left sm:grid-cols-5", current?.id === row.id ? "border-brand" : "border-line")}>
                <span className="font-semibold">{row.id}<span className="block text-xs font-normal text-slate">{user?.name}</span></span>
                <span>{money(row.amountCents)}</span>
                <span>Fee $0.00</span>
                <Pill tone={row.status === "Completed" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                <span className="text-xs text-slate">{when(row.submittedAt)}</span>
              </button>
            );
          })}
        </div>
        {current && person ? (
          <aside className="rounded-3xl border border-line bg-surface p-4">
            <h2 className="font-semibold">Withdrawal detail</h2>
            <p className="text-sm text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person.name}</p>
            <p className="text-sm text-slate">{person.id} · {person.vip}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Amount</dt><dd className="font-semibold">{money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Fee</dt><dd>$0.00</dd></div>
              <div className="flex justify-between"><dt>Network</dt><dd>Not used</dd></div>
              <div className="flex justify-between"><dt>Destination</dt><dd>None</dd></div>
            </dl>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" onClick={() => act("Completed")} className="h-11 rounded-xl bg-brand font-semibold text-surface">Approve</button>
              <button type="button" onClick={() => act("Rejected")} className="h-11 rounded-xl border border-danger font-semibold text-danger">Reject</button>
              <button type="button" onClick={() => act("Recorded")} className="h-11 rounded-xl border border-line font-semibold">Mark recorded</button>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
