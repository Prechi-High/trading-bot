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
    if (query && !`${row.id} ${user?.name}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (status !== "all" && row.status !== status) return false;
    return true;
  });
  const current = rows.find((row) => row.id === selected) ?? visible[0];
  const person = current ? userById(users, current.userId) : undefined;

  function act(next: DepositRow["status"]) {
    if (!current) return;
    setStatus(current.id, next);
    toast.success(next === "Verified" ? `${money(current.amountCents)} credited in the preview` : `${current.id} rejected`);
  }

  return (
    <div>
      <p className="text-sm text-slate">Transactions / Deposits</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Deposits</h1>
      <p className="mt-1 text-sm text-slate">Verify play-fund requests. No provider payment is checked, because none was sent.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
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
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">No deposits for these filters.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("grid w-full gap-2 rounded-2xl border bg-surface p-4 text-left sm:grid-cols-4", current?.id === row.id ? "border-brand" : "border-line")}>
                <span className="font-semibold">{row.id}<span className="block text-xs font-normal text-slate">{user?.name}</span></span>
                <span>{money(row.amountCents)}</span>
                <Pill tone={row.status === "Verified" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                <span className="text-xs text-slate">{when(row.submittedAt)} · Play balance</span>
              </button>
            );
          })}
        </div>
        {current && person ? (
          <aside className="rounded-3xl border border-line bg-surface p-4">
            <h2 className="font-semibold">Deposit detail</h2>
            <p className="text-sm text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person.name}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Amount</dt><dd className="font-semibold">{money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Source</dt><dd>Play balance</dd></div>
              <div className="flex justify-between"><dt>Address</dt><dd>None</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd>{current.status}</dd></div>
            </dl>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" onClick={() => act("Verified")} className="h-11 rounded-xl bg-brand font-semibold text-surface">Verify and credit</button>
              <button type="button" onClick={() => act("Rejected")} className="h-11 rounded-xl border border-danger font-semibold text-danger">Reject</button>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
