import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminBrief, inputClass, money, Pill, Stat, when } from "@/components/admin/bits";
import { useAdmin, userById } from "@/lib/admin/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/audit")({
  component: AuditAdmin,
});

function AuditAdmin() {
  const rows = useAdmin((s) => s.audit);
  const users = useAdmin((s) => s.users);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [selected, setSelected] = useState(rows[0]?.id ?? "");
  const visible = rows.filter((row) => {
    const user = userById(users, row.userId);
    if (query && !`${row.id} ${user?.name} ${row.note}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (type !== "all" && row.type !== type) return false;
    return true;
  });
  const current = rows.find((row) => row.id === selected) ?? visible[0];
  const person = current ? userById(users, current.userId) : undefined;

  function download() {
    const header = "reference,user,type,amount,status,note";
    const body = visible.map((row) => {
      const user = userById(users, row.userId);
      return `${row.id},${user?.name},${row.type},${row.amountCents ?? ""},${row.status},"${row.note}"`;
    }).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tradebot-audit.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <AdminBrief example="A transaction row shows the event, amount, user, timestamp, and resulting state so an admin can trace what happened." >This page is the audit trail. It explains recorded activity rather than changing platform rules.</AdminBrief>
      <p className="text-xs text-slate sm:text-sm">Transactions / Audit</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Transactions & Audit</h1>
      <p className="mt-1 text-sm text-slate">Database ledger across all member deposits, withdrawals, bonuses, and admin actions.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 xl:grid-cols-4">
        <Stat label="Records" value={String(rows.length)} />
        <Stat label="Deposits" value={String(rows.filter((row) => row.type === "Deposit").length)} />
        <Stat label="Withdrawals" value={String(rows.filter((row) => row.type === "Withdrawal").length)} />
        <Stat label="Admin actions" value={String(rows.filter((row) => row.type === "Admin action").length)} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
        <input className={cn(inputClass, "col-span-2")} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by reference, user, or note" />
        <select className={inputClass} value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">All types</option>
          <option>Deposit</option>
          <option>Withdrawal</option>
          <option>Bonus</option>
          <option>Admin action</option>
        </select>
        <button type="button" onClick={download} className="h-11 shrink-0 whitespace-nowrap rounded-xl border border-brand px-4 text-sm font-semibold text-brand">Export</button>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-2">
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-slate">No audit records found yet.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("flex w-full flex-col gap-2 rounded-2xl border bg-surface p-3.5 text-left sm:grid sm:grid-cols-5 sm:items-center sm:gap-1 sm:p-4", current?.id === row.id ? "border-brand" : "border-line")}>
                <div className="flex items-start justify-between gap-2 sm:contents">
                  <span className="min-w-0 font-semibold">{row.id}<span className="block truncate text-xs font-normal text-slate">{user?.name ?? row.userId}</span></span>
                  <span className="text-xs font-medium text-slate sm:text-sm sm:text-ink">{row.type}</span>
                </div>
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <span className="font-semibold tabular-nums sm:font-normal">{row.amountCents == null ? "—" : money(row.amountCents)}</span>
                  <Pill tone={row.status === "Completed" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                  <span className="text-xs text-slate">{when(row.at)}</span>
                </div>
              </button>
            );
          })}
        </div>
        {current ? (
          <aside className="order-first rounded-3xl border border-line bg-surface p-4 text-sm xl:order-last">
            <h2 className="font-semibold">Transaction detail</h2>
            <p className="text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person?.name ?? current.userId}</p>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between"><dt>Type</dt><dd>{current.type}</dd></div>
              <div className="flex justify-between"><dt>Amount</dt><dd className="tabular-nums">{current.amountCents == null ? "—" : money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Source</dt><dd>Database</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd>{current.status}</dd></div>
            </dl>
            <p className="mt-3 text-slate">{current.note}</p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
