import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { inputClass, money, Pill, Stat, when } from "@/components/admin/bits";
import { useAdmin, userById, type DepositRow } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/deposits")({
  component: DepositsAdmin,
});

function DepositsAdmin() {
  const rows = useAdmin((s) => s.deposits);
  const users = useAdmin((s) => s.users);
  const setStatus = useAdmin((s) => s.setDepositStatus);
  const [query, setQuery] = useState("");
  const [status, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(rows[0]?.id ?? "");
  const visible = rows.filter((row) => {
    const user = userById(users, row.userId);
    if (query && !`${row.id} ${user?.name ?? ""} ${user?.email ?? ""}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (status !== "all" && row.status !== status) return false;
    return true;
  });
  const current = rows.find((row) => row.id === selected) ?? visible[0];
  const person = current ? userById(users, current.userId) : undefined;

  function act(next: DepositRow["status"]) {
    if (!current) return;
    setStatus(current.id, next);
    toast.success(next === "Verified" ? `${money(current.amountCents)} verified` : `${current.id} marked ${next}`);
  }

  return (
    <div>
      <AdminBrief example="A deposit marked Pending stays in the review queue until an admin records the appropriate outcome; the page keeps the ledger state visible." >This page is for inspecting deposit records and their current status. Use the detail view to understand exactly what the stored record represents.</AdminBrief>
      <p className="text-xs text-slate sm:text-sm">Transactions / Deposits</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Deposits</h1>
      <p className="mt-1 text-sm text-slate">Review member deposit records stored in the database.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
        <Stat label="Pending" value={String(rows.filter((row) => row.status === "Pending").length)} />
        <Stat label="Verified" value={String(rows.filter((row) => row.status === "Verified").length)} />
        <Stat label="Rejected" value={String(rows.filter((row) => row.status === "Rejected").length)} />
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by user or reference" />
        <select className={inputClass} value={status} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option>Pending</option>
          <option>Verified</option>
          <option>Rejected</option>
        </select>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-2">
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">No deposits recorded yet.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("flex w-full flex-col gap-2 rounded-2xl border bg-surface p-3.5 text-left sm:grid sm:grid-cols-4 sm:items-center sm:p-4", current?.id === row.id ? "border-brand" : "border-line")}>
                <div className="flex items-start justify-between gap-2 sm:contents">
                  <span className="min-w-0 font-semibold">{row.id}<span className="block truncate text-xs font-normal text-slate">{user?.name ?? row.userEmail}</span></span>
                  <span className="font-semibold tabular-nums sm:font-normal">{money(row.amountCents)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <Pill tone={row.status === "Verified" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                  <span className="text-xs text-slate">{when(row.submittedAt)} · {row.source ?? "Deposit"}</span>
                </div>
              </button>
            );
          })}
        </div>
        {current && person ? (
          <aside className="order-first rounded-3xl border border-line bg-surface p-4 xl:order-last">
            <h2 className="font-semibold">Deposit detail</h2>
            <p className="text-sm text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person.name}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Amount</dt><dd className="font-semibold tabular-nums">{money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Source</dt><dd>{current.source ?? "Direct Deposit"}</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd>{current.status}</dd></div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-1">
              <button type="button" onClick={() => act("Verified")} className="h-11 rounded-xl bg-brand px-3 text-sm font-semibold text-surface whitespace-nowrap">Verify & credit</button>
              <button type="button" onClick={() => act("Rejected")} className="h-11 rounded-xl border border-danger px-3 text-sm font-semibold text-danger whitespace-nowrap">Reject</button>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
