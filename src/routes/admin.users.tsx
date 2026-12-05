import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { deleteTradebotUserFn } from "@/lib/tradebot/admin-delete.server";
import { AdminBrief, money, Pill } from "@/components/admin/bits";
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
  const hydrateFromServer = useAdmin((s) => s.hydrateFromServer);
  const [deletingId, setDeletingId] = useState("");
  const { q } = Route.useSearch();
  const [query, setQuery] = useState(q);
  const [status, setStatus] = useState<"all" | UserStatus>("all");
  const levels = useAdmin((s) => s.levels);
  const [vip, setVip] = useState<"all" | Vip>("all");
  const [task, setTask] = useState<"all" | TaskState>("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    return users.filter((user) => {
      const hay = `${user.name} ${user.id} ${user.publicId || ""} ${user.email}`.toLowerCase();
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

  async function deleteUser(user: (typeof users)[number]) {
    const confirmation = window.prompt(`Permanently delete ${user.name}? Type their email address to confirm: ${user.email}`);
    if (confirmation === null) return;
    if (confirmation.trim().toLowerCase() !== user.email.toLowerCase()) {
      toast.error("The email confirmation did not match.");
      return;
    }
    const adminDeletePassword = window.prompt("Enter the secure account-deletion password configured in Vercel:");
    if (!adminDeletePassword) return;
    setDeletingId(user.id);
    try {
      const result = await deleteTradebotUserFn({ data: { email: user.email, confirmation: confirmation.trim().toLowerCase(), adminDeletePassword } });
      if (!result.ok) {
        toast.error(result.error || "Could not delete this user.");
        return;
      }
      await hydrateFromServer();
      toast.success(`${user.name}'s account and associated records were deleted.`);
      setSelectedUser("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this user.");
    } finally {
      setDeletingId("");
    }
  }

  function reset() {
    setQuery("");
    setStatus("all");
    setVip("all");
    setTask("all");
    setPage(0);
  }

  function exportUsers() {
    const body = ["name,id,public_id,email,status,vip,withdrawable,trading,task", ...filtered.map((user) => `${user.name},${user.id},${user.publicId || ""},${user.email},${user.status},${user.vip},${user.withdrawableCents / 100},${user.tradingCents / 100},${user.taskState}`)].join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "tradebot-preview-users.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <AdminBrief example="Filtering by Active + a specific level narrows the list to members currently matching both conditions; opening View shows the member's balances and controls." >Use filters to find the right member, then open their detail page before making account-level changes.</AdminBrief>
      <p className="text-xs text-slate sm:text-sm">Users Management</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Users</h1>
      <p className="mt-1 text-sm text-slate">Registered member accounts synced from the database.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        <Mini label="Total Users" value={String(users.length)} note="Database" />
        <Mini label="Active Users" value={String(active)} note={users.length ? `${Math.round((active / users.length) * 1000) / 10}%` : "0%"} />
        <Mini label="Inactive Users" value={String(inactive)} note={users.length ? `${Math.round((inactive / users.length) * 1000) / 10}%` : "0%"} />
        <Mini label="Blocked Users" value={String(blocked)} note={users.length ? `${Math.round((blocked / users.length) * 1000) / 10}%` : "0%"} />
        <Mini label="Total Withdrawable" value={money(withdrawable)} />
        <Mini label="Total Trading" value={money(trading)} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:flex lg:flex-wrap">
        <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search name, user ID, Telegram ID, or email" className="col-span-2 h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm" />
        <select value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm">
          <option value="all">All statuses</option>
          <option>Active</option>
          <option>Inactive</option>
          <option>Blocked</option>
        </select>
        <select value={vip} onChange={(event) => { setVip(event.target.value as typeof vip); setPage(0); }} className="h-11 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm">
          <option value="all">All levels</option>
          {levels.map((level) => <option key={level.id} value={level.tier || level.name}>{level.tier || level.name}</option>)}
        </select>
        <select value={task} onChange={(event) => { setTask(event.target.value as typeof task); setPage(0); }} className="col-span-2 h-11 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm lg:col-span-1">
          <option value="all">All tasks</option>
          <option>Completed</option>
          <option>In Progress</option>
          <option>Not Started</option>
          <option>Suspended</option>
        </select>
        <button type="button" onClick={reset} className="h-11 whitespace-nowrap rounded-xl border border-line bg-surface px-4 text-sm font-semibold">Reset</button>
        <button type="button" onClick={exportUsers} className="h-11 whitespace-nowrap rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Export Users</button>
      </div>
      {slice.length === 0 ? (
        <article className="mt-4 rounded-3xl border border-line bg-surface p-8 text-center">
          <h2 className="font-semibold">No Users Found</h2>
          <p className="mt-2 text-sm text-slate">Nothing matches these filters.</p>
          <button type="button" onClick={reset} className="mt-4 h-11 rounded-full border border-brand px-4 text-sm font-semibold text-brand">Clear Filters</button>
        </article>
      ) : (
        <div className="mt-4 space-y-3">
          {slice.map((user) => (
            <article key={user.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{user.name}</p>
                  <p className="break-all text-xs text-slate">{user.id} · {user.authProvider === "telegram" ? `Telegram ID: ${user.publicId}` : user.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link to="/admin/user/$id" params={{ id: user.id }} onClick={() => setSelectedUser(user.id)} className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-brand px-3.5 py-1 text-sm font-semibold text-brand">View</Link>
                  <button type="button" disabled={deletingId === user.id} onClick={() => void deleteUser(user)} className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-danger/30 px-3.5 py-1 text-sm font-semibold text-danger disabled:opacity-50">{deletingId === user.id ? "Deleting…" : "Delete"}</button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <Pill tone={user.status === "Active" ? "green" : user.status === "Blocked" ? "red" : "slate"}>{user.status}</Pill>
                <Pill tone="brand">{user.vip}</Pill>
                <span className="text-slate tabular-nums">Withdrawable {money(user.withdrawableCents)}</span>
                <span className="text-slate tabular-nums">Trading {money(user.tradingCents)}</span>
                <span className="hidden text-slate sm:inline">{user.taskState}</span>
                <span className="hidden text-slate sm:inline">{user.cycleId ?? "No cycle"} {user.cycleStatus ?? ""}</span>
                <span className="text-slate">{user.lastActivity}</span>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center justify-between text-sm text-slate">
        <p className="tabular-nums">Showing {filtered.length === 0 ? 0 : safe * PAGE + 1}–{Math.min(filtered.length, safe * PAGE + PAGE)} of {filtered.length}</p>
        <div className="flex gap-2">
          <button type="button" disabled={safe === 0} onClick={() => setPage(safe - 1)} className="size-11 rounded-full border border-line disabled:opacity-40">‹</button>
          <span className="flex size-11 items-center justify-center rounded-full bg-brand font-semibold text-surface tabular-nums">{safe + 1}</span>
          <button type="button" disabled={safe >= pages - 1} onClick={() => setPage(safe + 1)} className="size-11 rounded-full border border-line disabled:opacity-40">›</button>
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-3.5 sm:p-4">
      <p className="text-xs text-slate">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums sm:text-xl">{value}</p>
      {note ? <p className="text-xs text-success tabular-nums">{note}</p> : null}
    </article>
  );
}
