import { createFileRoute, Link } from "@tanstack/react-router";
import { money, Pill } from "@/components/admin/bits";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/users")({
  component: UsersAdmin,
});

function UsersAdmin() {
  const users = useAdmin((s) => s.users);
  const assignments = useAdmin((s) => s.assignments);
  const setSelectedUser = useAdmin((s) => s.setSelectedUser);

  return (
    <div>
      <p className="text-sm text-slate">Admin Portal / Users</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Users</h1>
      <p className="mt-1 text-sm text-slate">Sample accounts in this preview. Balances are play money.</p>
      <div className="mt-5 space-y-2">
        {users.map((user) => (
          <article key={user.id} className="grid gap-2 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1.4fr_0.6fr_0.8fr_auto] sm:items-center">
            <div>
              <p className="font-semibold">{user.name}</p>
              <p className="text-xs text-slate">{user.id}</p>
            </div>
            <Pill tone={user.status === "Active" ? "green" : "amber"}>{user.status}</Pill>
            <p className="text-sm">{user.vip} · {money(user.tradingCents)}<span className="block text-xs text-slate">{assignments[user.id]?.length ?? 0} assigned tasks</span></p>
            <Link to="/admin/assign" onClick={() => setSelectedUser(user.id)} className="text-sm font-semibold text-brand">Assign tasks</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
