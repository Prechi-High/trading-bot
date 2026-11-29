import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { inputClass, money, Pill, Stat, when } from "@/components/admin/bits";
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
    link.download = "tradebot-admin-preview.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <p className="text-sm text-slate">Transactions / Audit</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Transactions & Audit</h1>
      <p className="mt-1 text-sm text-slate">Preview ledger only. It is not a bank or chain record.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Records" value={String(rows.length)} />
        <Stat label="Deposits" value={String(rows.filter((row) => row.type === "Deposit").length)} />
        <Stat label="Withdrawals" value={String(rows.filter((row) => row.type === "Withdrawal").length)} />
        <Stat label="Admin actions" value={String(rows.filter((row) => row.type === "Admin action").length)} />
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by reference, user, or note" />
        <select className={inputClass} value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">All types</option>
          <option>Deposit</option>
          <option>Withdrawal</option>
          <option>Bonus</option>
          <option>Admin action</option>
        </select>
        <button type="button" onClick={download} className="h-11 shrink-0 rounded-xl border border-brand px-4 text-sm font-semibold text-brand">Export</button>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-2">
          {visible.length === 0 ? <p className="rounded-3xl border border-line bg-surface p-6 text-sm">No records found. Try another filter.</p> : null}
          {visible.map((row) => {
            const user = userById(users, row.userId);
            return (
              <button key={row.id} type="button" onClick={() => setSelected(row.id)} className={cn("grid w-full gap-1 rounded-2xl border bg-surface p-4 text-left sm:grid-cols-5", current?.id === row.id ? "border-brand" : "border-line")}>
                <span className="font-semibold">{row.id}<span className="block text-xs font-normal text-slate">{user?.name}</span></span>
                <span className="text-sm">{row.type}</span>
                <span>{row.amountCents == null ? "—" : money(row.amountCents)}</span>
                <Pill tone={row.status === "Completed" ? "green" : row.status === "Rejected" ? "red" : "amber"}>{row.status}</Pill>
                <span className="text-xs text-slate">{when(row.at)}</span>
              </button>
            );
          })}
        </div>
        {current && person ? (
          <aside className="rounded-3xl border border-line bg-surface p-4 text-sm">
            <h2 className="font-semibold">Transaction detail</h2>
            <p className="text-slate">{current.id}</p>
            <p className="mt-3 font-semibold">{person.name}</p>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between"><dt>Type</dt><dd>{current.type}</dd></div>
              <div className="flex justify-between"><dt>Amount</dt><dd>{current.amountCents == null ? "—" : money(current.amountCents)}</dd></div>
              <div className="flex justify-between"><dt>Source</dt><dd>Preview</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd>{current.status}</dd></div>
            </dl>
            <p className="mt-3 text-slate">{current.note}</p>
            <p className="mt-3 text-xs text-slate">No transaction hash. Nothing was written to a network.</p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
