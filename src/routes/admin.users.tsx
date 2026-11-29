import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { money, Pill } from "@/components/admin/bits";
import { useAdmin, type TaskState, type UserStatus, type Vip } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/users")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: UsersAdmin,
});

const PAGE = 10;

function UsersAdmin() {
  const users = useAdmin((s) => s.users);
  const setSelectedUser = useAdmin((s) => s.setSelectedUser);
  const { q } = Route.useSearch();
  const [query, setQuery] = useState(q);
  const [status, setStatus] = useState<"all" | UserStatus>("all");
  const [vip, setVip] = useState<"all" | Vip>("all");
  const [task, setTask] = useState<"all" | TaskState>("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    return users.filter((user) => {
      const hay = `${user.name} ${user.id} ${user.email}`.toLowerCase();
      if (query && !hay.includes(query.toLowerCase())) return false;
      if (status !== "all" && user.status !== status) return false;
      if (vip !== "all" && user.vip !== vip) return false;
      if (task !== "all" && user.taskState !== task) return false;
      return true;
    });
  }, [users, query, status, vip, task]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const safe = Math.min(page, pages - 1);
  const slice = filtered.slice(safe * PAGE, safe * PAGE + PAGE);
  const active = users.filter((user) => user.status === "Active").length;
  const blocked = users.filter((user) => user.status === "Blocked").length;
  const inactive = users.filter((user) => user.status === "Inactive").length;
  const withdrawable = users.reduce((sum, user) => sum + user.withdrawableCents, 0);
  const trading = users.reduce((sum, user) => sum + user.tradingCents, 0);

  function reset() {
    setQuery("");
    setStatus("all");
    setVip("all");
    setTask("all");
    setPage(0);
  }

  function exportUsers() {
    const body = ["name,id,email,status,vip,withdrawable,trading,task", ...filtered.map((user) => `${user.name},${user.id},${user.email},${user.status},${user.vip},${user.withdrawableCents / 100},${user.tradingCents / 100},${user.taskState}`)].join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "tradebot-preview-users.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <p className="text-sm text-slate">Users Management</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Users</h1>
      <p className="mt-1 text-sm text-slate">Sample accounts in this preview. Balances are play money.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Mini label="Total Users" value={String(users.length)} note="This preview" />
        <Mini label="Active Users" value={String(active)} note={users.length ? `${Math.round((active / users.length) * 1000) / 10}%` : "0%"} />
        <Mini label="Inactive Users" value={String(inactive)} note={users.length ? `${Math.round((inactive / users.length) * 1000) / 10}%` : "0%"} />
        <Mini label="Blocked Users" value={String(blocked)} note={users.length ? `${Math.round((blocked / users.length) * 1000) / 10}%` : "0%"} />
        <Mini label="Total Withdrawable" value={money(withdrawable)} />
        <Mini label="Total Trading Balance" value={money(trading)} />
      </div>
      <div className="mt-4 flex flex-col gap-2 lg:flex-row lg:flex-wrap">
        <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search by name, user ID, or email" className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm" />
        <select value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
          <option value="all">All statuses</option>
          <option>Active</option>
          <option>Inactive</option>
          <option>Blocked</option>
        </select>
        <select value={vip} onChange={(event) => { setVip(event.target.value as typeof vip); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
          <option value="all">All levels</option>
          {["Starter", "Silver", "Gold", "VIP", "Elite", "Platinum"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={task} onChange={(event) => { setTask(event.target.value as typeof task); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
          <option value="all">All tasks</option>
          <option>Completed</option>
          <option>In Progress</option>
          <option>Not Started</option>
          <option>Suspended</option>
        </select>
        <button type="button" onClick={reset} className="h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold">Reset</button>
        <button type="button" onClick={exportUsers} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Export Users</button>
      </div>
      {slice.length === 0 ? (
        <article className="mt-4 rounded-3xl border border-line bg-surface p-8 text-center">
          <h2 className="font-semibold">No Users Found</h2>
          <p className="mt-2 text-sm text-slate">Nothing matches these filters.</p>
          <button type="button" onClick={reset} className="mt-4 h-10 rounded-full border border-brand px-4 text-sm font-semibold text-brand">Clear Filters</button>
        </article>
      ) : (
        <div className="mt-4 space-y-3">
          {slice.map((user) => (
            <article key={user.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{user.name}</p>
                  <p className="text-xs text-slate">{user.id} · {user.email}</p>
                </div>
                <Link to="/admin/user/$id" params={{ id: user.id }} onClick={() => setSelectedUser(user.id)} className="rounded-full border border-brand px-3 py-1 text-sm font-semibold text-brand">View</Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <Pill tone={user.status === "Active" ? "green" : user.status === "Blocked" ? "red" : "slate"}>{user.status}</Pill>
                <Pill tone="brand">{user.vip}</Pill>
                <span className="text-slate">Withdrawable {money(user.withdrawableCents)}</span>
                <span className="text-slate">Trading {money(user.tradingCents)}</span>
                <span className="text-slate">{user.taskState}</span>
                <span className="text-slate">{user.cycleId ?? "No cycle"} {user.cycleStatus ?? ""}</span>
                <span className="text-slate">{user.lastActivity}</span>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center justify-between text-sm text-slate">
        <p>Showing {filtered.length === 0 ? 0 : safe * PAGE + 1}–{Math.min(filtered.length, safe * PAGE + PAGE)} of {filtered.length}</p>
        <div className="flex gap-2">
          <button type="button" disabled={safe === 0} onClick={() => setPage(safe - 1)} className="size-9 rounded-full border border-line disabled:opacity-40">‹</button>
          <span className="flex size-9 items-center justify-center rounded-full bg-brand font-semibold text-surface">{safe + 1}</span>
          <button type="button" disabled={safe >= pages - 1} onClick={() => setPage(safe + 1)} className="size-9 rounded-full border border-line disabled:opacity-40">›</button>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-slate">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {note ? <p className="text-xs text-success">{note}</p> : null}
    </article>
  );
}
