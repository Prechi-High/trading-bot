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
      <p className="text-xs text-slate sm:text-sm">Transactions / Withdrawals</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Withdrawals</h1>
      <p className="mt-1 text-sm text-slate">Review member withdrawal requests recorded in the database. Fee is $0.00.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
        <Stat label="Waiting" value={String(waiting.length)} note={money(waiting.reduce((sum, row) => sum + row.amountCents, 0))} />
        <Stat label="Fee" value="$0.00" note="No fee" />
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
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">No withdrawals recorded yet.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("flex w-full flex-col gap-2 rounded-2xl border bg-surface p-3.5 text-left sm:grid sm:grid-cols-5 sm:items-center sm:p-4", current?.id === row.id ? "border-brand" : "border-line")}>
                <div className="flex items-start justify-between gap-2 sm:contents">
                  <span className="min-w-0 font-semibold">{row.id}<span className="block truncate text-xs font-normal text-slate">{user?.name ?? row.userEmail}</span></span>
                  <span className="font-semibold tabular-nums sm:font-normal">{money(row.amountCents)}</span>
                </div>
                <span className="hidden text-sm tabular-nums sm:inline">Fee $0.00</span>
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <Pill tone={row.status === "Completed" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                  <span className="text-xs text-slate">{when(row.submittedAt)}</span>
                </div>
              </button>
            );
          })}
        </div>
        {current && person ? (
          <aside className="order-first rounded-3xl border border-line bg-surface p-4 xl:order-last">
            <h2 className="font-semibold">Withdrawal detail</h2>
            <p className="text-sm text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person.name}</p>
            <p className="text-sm text-slate">{person.id} · {person.vip}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Amount</dt><dd className="font-semibold tabular-nums">{money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Fee</dt><dd className="tabular-nums">$0.00</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd>{current.status}</dd></div>
              <div className="mt-3 rounded-2xl bg-brand-mist p-3">
                <p className="text-xs text-slate">Network</p>
                <p className="font-semibold">{current.withdrawalNetwork ?? "Not supplied"}</p>
                <p className="mt-2 text-xs text-slate">Destination address</p>
                <p className="mt-1 break-all font-mono text-xs">{current.withdrawalAddress ?? "Not supplied"}</p>
              </div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-1">
              <button type="button" onClick={() => act("Completed")} className="h-11 rounded-xl bg-brand px-3 text-sm font-semibold text-surface whitespace-nowrap">Approve</button>
              <button type="button" onClick={() => act("Rejected")} className="h-11 rounded-xl border border-danger px-3 text-sm font-semibold text-danger whitespace-nowrap">Reject</button>
              <button type="button" onClick={() => act("Recorded")} className="col-span-2 h-11 rounded-xl border border-line px-3 text-sm font-semibold whitespace-nowrap xl:col-span-1">Mark recorded</button>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
